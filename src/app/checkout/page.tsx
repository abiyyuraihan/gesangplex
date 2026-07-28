'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCartStore } from '@/store/useCartStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { MapPin, Truck, CreditCard, CheckCircle, Loader2, AlertCircle, Timer, QrCode } from 'lucide-react';
import AsyncSelect from 'react-select/async';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import { AuthModal } from '@/components/auth/AuthModal';
import { QRCodeSVG } from 'qrcode.react';

// Types
interface Area {
  value: string;
  label: string;
}

interface CourierRate {
  courier_name: string;
  courier_service_name: string;
  courier_code: string;
  courier_service_code: string;
  price: number;
  duration: string;
}

// Steps
const STEPS = [
  { id: 1, label: 'Address', icon: MapPin },
  { id: 2, label: 'Shipping', icon: Truck },
  { id: 3, label: 'Payment', icon: CreditCard },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { items, subtotal, clearCart } = useCartStore();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  
  // Form State
  const [address, setAddress] = useState({
    name: '',
    phone: '',
    street: '',
    areaId: '', // Biteship area ID
    postalCode: '', // Postal code for rates
  });
  const [selectedRate, setSelectedRate] = useState<CourierRate | null>(null);
  
  // Data State
  const [rates, setRates] = useState<CourierRate[]>([]);
  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // QRIS Payment State
  const [qrContent, setQrContent] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [paymentOrderId, setPaymentOrderId] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'waiting' | 'success' | 'expired'>('idle');
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  // Auth Check
  useEffect(() => {
    if (status === 'unauthenticated') {
      setIsAuthModalOpen(true);
    }
  }, [status]);

  // Cleanup polling and countdown on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!expiresAt || paymentStatus !== 'waiting') return;

    const updateCountdown = () => {
      const remaining = Math.max(0, new Date(expiresAt).getTime() - Date.now());
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        setPaymentStatus('expired');
        if (pollingRef.current) clearInterval(pollingRef.current);
        if (countdownRef.current) clearInterval(countdownRef.current);
      }
    };

    updateCountdown();
    countdownRef.current = setInterval(updateCountdown, 1000);

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [expiresAt, paymentStatus]);

  // Poll payment status
  const startPolling = useCallback((orderId: string) => {
    if (pollingRef.current) clearInterval(pollingRef.current);

    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/payment/status?orderId=${encodeURIComponent(orderId)}`);
        if (!res.ok) return;

        const data = await res.json();

        if (data.status === 'paid') {
          setPaymentStatus('success');
          if (pollingRef.current) clearInterval(pollingRef.current);
          if (countdownRef.current) clearInterval(countdownRef.current);
          toast.success('Payment Successful!', { description: `Order confirmed` });
          clearCart();
          setTimeout(() => router.push('/orders'), 2000);
        }
      } catch {
        // Silently retry on next poll
      }
    }, 5000); // Poll every 5 seconds
  }, [clearCart, router]);

  // Handlers
  const loadAreas = async (inputValue: string) => {
    if (inputValue.length < 3) return [];
    try {
      const res = await fetch(`/api/shipping/areas?input=${encodeURIComponent(inputValue)}`);
      const data = await res.json();
      if (!res.ok || !data.areas) return [];
      return data.areas.map((area: any) => {
        // Extract postal code from name (e.g. "Cipayung, Depok, Jawa Barat. 16436")
        const postalMatch = area.name?.match(/(\d{5})$/);
        return {
          value: area.id,
          label: area.name,
          postalCode: area.postal_code || (postalMatch ? postalMatch[1] : ''),
        };
      });
    } catch (error) {
      console.error('Failed to load areas', error);
      return [];
    }
  };

  const fetchRates = async () => {
    setIsLoadingRates(true);
    try {
      const res = await fetch('/api/shipping/rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin_postal_code: process.env.NEXT_PUBLIC_STORE_POSTAL_CODE || '16436',
          destination_postal_code: address.postalCode,
          items: items.map(item => ({
            name: item.name,
            value: item.price,
            quantity: item.quantity,
            weight: 1000,
            length: item.dimensions?.length || 10,
            width: item.dimensions?.width || 10,
            height: 2,
          })),
        }),
      });
      
      if (!res.ok) throw new Error('Failed to fetch rates');
      
      const data = await res.json();
      setRates(data.pricing);
      setCurrentStep(2);
    } catch (error) {
      toast.error('Failed to calculate shipping rates');
    } finally {
      setIsLoadingRates(false);
    }
  };

  const handlePayment = async () => {
    setIsProcessingPayment(true);
    try {
      const orderId = `GS-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const grossAmount = subtotal() + (selectedRate?.price || 0);

      // 1. Save order to database first
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientName: address.name,
          shippingAddress: address.street,
          shippingAreaId: address.postalCode || address.areaId,
          courierService: selectedRate ? `${selectedRate.courier_code}:${selectedRate.courier_service_code}:${selectedRate.courier_name} - ${selectedRate.courier_service_name}` : null,
          shippingCost: selectedRate?.price || 0,
          insuranceCost: 0,
          totalAmount: grossAmount,
          status: 'pending',
          paymentToken: orderId, // Store orderId as paymentToken for webhook matching
          items: items.map(item => ({
            productId: item.productId || item.id,
            quantity: item.quantity,
            customConfiguration: item.dimensions ? { dimensions: item.dimensions } : null,
          })),
        }),
      });

      if (!orderRes.ok) {
        const errData = await orderRes.json();
        throw new Error(errData.error || 'Failed to create order');
      }

      // 2. Generate QRIS payment code
      const res = await fetch('/api/payment/tokenizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          gross_amount: grossAmount,
        }),
      });

      if (!res.ok) throw new Error('QRIS generation failed');
      
      const qrisData = await res.json();

      // 3. Show QR code and start polling
      setQrContent(qrisData.qrContent);
      setQrUrl(qrisData.qrUrl || null);
      setPaymentOrderId(orderId);
      setExpiresAt(qrisData.expiresAt);
      setPaymentStatus('waiting');
      startPolling(orderId);

    } catch (error) {
      toast.error('Payment error. Please try again.');
      console.error('Payment error:', error);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen pt-24 pb-12 flex flex-col items-center justify-center container mx-auto px-4">
        <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
        <Button onClick={() => router.push('/products')}>Start Shopping</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <h1 className="text-3xl font-bold font-heading mb-8">Checkout</h1>

        {/* Stepper */}
        <div className="flex items-center justify-center mb-12">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div 
                className={`
                  flex items-center justify-center w-10 h-10 rounded-full border-2 
                  ${currentStep >= step.id 
                    ? 'bg-gold border-gold text-white' 
                    : 'bg-transparent border-zinc-300 text-zinc-300'
                  }
                  transition-all duration-300
                `}
              >
                <step.icon className="w-5 h-5" />
              </div>
              <span className={`ml-2 text-sm font-medium ${currentStep >= step.id ? 'text-black dark:text-white' : 'text-zinc-400'}`}>
                {step.label}
              </span>
              {index < STEPS.length - 1 && (
                <div className={`w-12 h-0.5 mx-4 ${currentStep > step.id ? 'bg-gold' : 'bg-zinc-200 dark:bg-zinc-800'}`} />
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Step 1: Address */}
            {currentStep === 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <Label>Full Name</Label>
                       <Input 
                         value={address.name} 
                         onChange={(e) => setAddress({...address, name: e.target.value})}
                         placeholder="John Doe" 
                       />
                    </div>
                    <div className="space-y-2">
                       <Label>Phone Number</Label>
                       <Input 
                         value={address.phone} 
                         onChange={(e) => setAddress({...address, phone: e.target.value})}
                         placeholder="+62..." 
                       />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Street Address</Label>
                    <Input 
                      value={address.street} 
                      onChange={(e) => setAddress({...address, street: e.target.value})}
                      placeholder="Jl. Example No. 123" 
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Area / District (Search)</Label>
                    <AsyncSelect
                      cacheOptions
                      loadOptions={loadAreas}
                      onChange={(opt: any) => setAddress({...address, areaId: opt.value, postalCode: opt.postalCode})}
                      defaultOptions={false}
                      placeholder="Type to search area (min 3 chars)..."
                      className="my-react-select-container"
                      classNamePrefix="my-react-select"
                    />
                  </div>

                  <Button 
                    className="w-full bg-gold hover:bg-gold/90 text-white mt-4"
                    disabled={!address.areaId || !address.name || !address.phone || !address.street || isLoadingRates}
                    onClick={fetchRates}
                  >
                    {isLoadingRates ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Continue to Shipping
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Shipping */}
            {currentStep === 2 && (
              <Card>
                <CardHeader>
                  <CardTitle>Select Shipping Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {rates.map((rate, idx) => (
                    <div 
                      key={idx}
                      onClick={() => setSelectedRate(rate)}
                      className={`
                        p-4 rounded-lg border-2 cursor-pointer transition-all flex justify-between items-center
                        ${selectedRate === rate 
                          ? 'border-gold bg-gold/5' 
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-gold/50'
                        }
                      `}
                    >
                      <div>
                        <p className="font-bold">{rate.courier_name} - {rate.courier_service_name}</p>
                        <p className="text-sm text-muted-foreground">{rate.duration}</p>
                      </div>
                      <span className="font-bold text-lg">
                        {formatCurrency(rate.price)}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center gap-2 p-3 bg-zinc-100 dark:bg-zinc-900 rounded-md text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Insurance Applied (0.5% of Item Value) - Safety Guarantee
                  </div>

                  <div className="flex gap-4 mt-6">
                    <Button variant="outline" onClick={() => setCurrentStep(1)}>Back</Button>
                    <Button 
                      className="flex-1 bg-gold hover:bg-gold/90 text-white"
                      disabled={!selectedRate}
                      onClick={() => setCurrentStep(3)}
                    >
                       Continue to Payment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Payment */}
            {currentStep === 3 && (
              <Card>
                 <CardHeader>
                  <CardTitle>Payment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Payment Summary */}
                  <div className="bg-zinc-50 dark:bg-zinc-900 p-6 rounded-lg space-y-4">
                     <div className="flex justify-between">
                       <span>Subtotal</span>
                       <span>{formatCurrency(subtotal())}</span>
                     </div>
                     <div className="flex justify-between">
                       <span>Shipping ({selectedRate?.courier_name})</span>
                       <span>{formatCurrency(selectedRate?.price || 0)}</span>
                     </div>
                      <div className="flex justify-between">
                       <span>Insurance</span>
                       <span className="text-green-600 font-medium">Included</span>
                     </div>
                     <Separator />
                     <div className="flex justify-between text-xl font-bold">
                       <span>Total</span>
                       <span className="text-gold">
                         {formatCurrency(subtotal() + (selectedRate?.price || 0))}
                       </span>
                     </div>
                  </div>

                  {/* QRIS Payment Display */}
                  {paymentStatus === 'idle' && (
                    <div className="flex gap-4">
                      <Button variant="outline" onClick={() => setCurrentStep(2)}>Back</Button>
                      <Button 
                        className="flex-1 bg-gold hover:bg-gold/90 text-white h-12 text-lg font-bold shadow-lg shadow-gold/20"
                        onClick={handlePayment}
                        disabled={isProcessingPayment}
                      >
                         {isProcessingPayment ? (
                           <>
                             <Loader2 className="w-5 h-5 animate-spin mr-2" />
                             Generating QR Code...
                           </>
                         ) : (
                           <>
                             <QrCode className="w-5 h-5 mr-2" />
                             Pay with QRIS
                           </>
                         )}
                      </Button>
                    </div>
                  )}

                  {paymentStatus === 'waiting' && qrContent && (
                    <div className="flex flex-col items-center space-y-6">
                      {/* QR Code */}
                      <div className="bg-white p-6 rounded-2xl shadow-lg border border-zinc-200">
                        {qrUrl ? (
                          <img 
                            src={qrUrl} 
                            alt="QRIS Payment Code"
                            className="w-64 h-64 object-contain"
                          />
                        ) : (
                          <QRCodeSVG
                            value={qrContent}
                            size={256}
                            bgColor="#ffffff"
                            fgColor="#000000"
                            level="M"
                            includeMargin={false}
                          />
                        )}
                      </div>

                      {/* QRIS Label */}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <QrCode className="w-4 h-4" />
                        <span>Scan with any e-wallet app (GoPay, OVO, DANA, ShopeePay, etc.)</span>
                      </div>

                      {/* Countdown Timer */}
                      <div className="flex items-center gap-2 text-sm">
                        <Timer className="w-4 h-4 text-orange-500" />
                        <span className={`font-mono font-bold text-lg ${timeRemaining < 300000 ? 'text-red-500' : 'text-orange-500'}`}>
                          {formatTime(timeRemaining)}
                        </span>
                        <span className="text-muted-foreground">remaining</span>
                      </div>

                      {/* Waiting indicator */}
                      <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950 rounded-full">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                        <span className="text-sm text-blue-700 dark:text-blue-300">Waiting for payment...</span>
                      </div>
                    </div>
                  )}

                  {paymentStatus === 'success' && (
                    <div className="flex flex-col items-center space-y-4 py-8">
                      <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-10 h-10 text-green-600" />
                      </div>
                      <h3 className="text-xl font-bold text-green-600">Payment Successful!</h3>
                      <p className="text-muted-foreground">Redirecting to your orders...</p>
                      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                  )}

                  {paymentStatus === 'expired' && (
                    <div className="flex flex-col items-center space-y-4 py-8">
                      <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                        <AlertCircle className="w-10 h-10 text-red-600" />
                      </div>
                      <h3 className="text-xl font-bold text-red-600">QR Code Expired</h3>
                      <p className="text-muted-foreground">The payment window has expired. Please try again.</p>
                      <Button 
                        className="bg-gold hover:bg-gold/90 text-white"
                        onClick={() => {
                          setPaymentStatus('idle');
                          setQrContent(null);
                          setQrUrl(null);
                          setPaymentOrderId(null);
                          setExpiresAt(null);
                        }}
                      >
                        Generate New QR Code
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

          </div>

          {/* Sidebar Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <div>
                        <p className="font-medium line-clamp-1">{item.name}</p>
                        <p className="text-muted-foreground">x{item.quantity}</p>
                      </div>
                      <p>{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex justify-between font-bold">
                    <span>Total Items</span>
                    <span>{formatCurrency(subtotal())}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onOpenChange={(open) => {
          if (!open && status === 'unauthenticated') {
             // Force open if still unauthenticated? Or redirect?
             // router.push('/');
             // Let's allow closing but block checkout?
             // Since checkout page logic depends on auth, might redirect.
             router.push('/');
          } else {
             setIsAuthModalOpen(open);
          }
        }} 
      />
    </div>
  );
}
