'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCartStore } from '@/store/useCartStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { MapPin, Truck, CreditCard, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import AsyncSelect from 'react-select/async';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import { AuthModal } from '@/components/auth/AuthModal';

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

  // Auth Check
  useEffect(() => {
    if (status === 'unauthenticated') {
      setIsAuthModalOpen(true);
    }
  }, [status]);

  useEffect(() => {
    // Inject Midtrans Snap Script
    const script = document.createElement('script');
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '');
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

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

      // 2. Generate payment token
      const res = await fetch('/api/payment/tokenizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          gross_amount: grossAmount,
          customer_details: {
            first_name: session?.user?.name?.split(' ')[0] || 'Customer',
            last_name: session?.user?.name?.split(' ').slice(1).join(' ') || '',
            email: session?.user?.email,
            phone: address.phone,
          },
          item_details: [
            ...items.map(item => ({
              id: item.id,
              price: item.price,
              quantity: item.quantity,
              name: item.name,
            })),
            ...(selectedRate ? [{
              id: 'shipping',
              price: selectedRate.price,
              quantity: 1,
              name: `Shipping (${selectedRate.courier_name})`,
            }] : []),
          ],
        }),
      });

      if (!res.ok) throw new Error('Payment token generation failed');
      
      const { token } = await res.json();

      // 3. Trigger Snap payment
      if (window.snap) {
        window.snap.pay(token, {
          onSuccess: (result: any) => {
            toast.success('Payment Successful!', { description: 'Order ID: ' + result.order_id });
            clearCart();
            router.push('/orders');
          },
          onPending: (result: any) => {
            toast.info('Payment Pending', { description: 'Please complete payment.' });
            clearCart();
            router.push('/orders');
          },
          onError: (result: any) => {
            toast.error('Payment Failed');
          },
          onClose: () => {
            toast.warning('Payment popup closed');
          }
        });
      }
    } catch (error) {
      toast.error('Payment error. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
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

                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setCurrentStep(2)}>Back</Button>
                    <Button 
                      className="flex-1 bg-gold hover:bg-gold/90 text-white h-12 text-lg font-bold shadow-lg shadow-gold/20"
                      onClick={handlePayment}
                      disabled={isProcessingPayment}
                    >
                       {isProcessingPayment ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Pay Now'}
                    </Button>
                  </div>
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
