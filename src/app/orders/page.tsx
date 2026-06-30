'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils';
import { 
  Package, ArrowLeft, Clock, CheckCircle, Truck, XCircle, 
  Loader2, ShoppingBag, ChevronDown, ChevronUp, MapPin, X 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface OrderItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    images: string[];
    basePrice: string;
  };
}

interface Order {
  id: string;
  recipientName: string;
  shippingAddress: string;
  courierService: string | null;
  shippingCost: string;
  totalAmount: string;
  status: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  waybill: string | null;
  createdAt: string;
  items: OrderItem[];
}

interface TrackingEvent {
  note: string;
  updated_at: string;
  status: string;
}

interface TrackingData {
  status: string;
  courier: {
    company: string;
    name: string;
    phone: string;
  };
  history: TrackingEvent[];
}

const statusConfig = {
  pending: { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending', labelId: 'Menunggu' },
  paid: { icon: CheckCircle, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Paid', labelId: 'Dibayar' },
  processing: { icon: Package, color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Processing', labelId: 'Diproses' },
  shipped: { icon: Truck, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Shipped', labelId: 'Dikirim' },
  delivered: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Delivered', labelId: 'Terkirim' },
  cancelled: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Cancelled', labelId: 'Dibatalkan' },
};

export default function OrdersPage() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { language } = useLanguageStore();
  const t = translations[language];

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [isLoadingTracking, setIsLoadingTracking] = useState(false);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      router.push('/');
    }
  }, [authStatus, router]);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetchOrders();
    }
  }, [authStatus]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      setOrders(data.orders);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTracking = async (order: Order) => {
    if (!order.waybill || !order.courierService) {
      toast.error(language === 'id' ? 'No. resi belum tersedia' : 'Tracking number not available yet');
      return;
    }

    setTrackingOrder(order.id);
    setIsLoadingTracking(true);
    setTrackingData(null);

    try {
      // Handle new format "jne:reg:JNE - Reguler" or legacy "JNE - Reguler"
      const courierStr = order.courierService || '';
      let courierCode = 'jne';
      if (courierStr.includes(':')) {
        courierCode = courierStr.split(':')[0].toLowerCase();
      } else {
        courierCode = courierStr.toLowerCase().split(' ')[0];
      }
      const res = await fetch(`/api/shipping/tracking?waybill=${order.waybill}&courier=${courierCode}`);
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch tracking');
      }

      const data = await res.json();
      setTrackingData(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load tracking info');
      setTrackingOrder(null);
    } finally {
      setIsLoadingTracking(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTrackingDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (authStatus === 'loading' || isLoading) {
    return (
      <div className="min-h-screen pt-24 pb-12 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-gold">
            <Link href="/products">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t.common.continueShopping}
            </Link>
          </Button>
          <h1 className="text-3xl font-bold font-heading">{t.nav.myOrders}</h1>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-bold">
              {language === 'id' ? 'Belum ada pesanan' : 'No orders yet'}
            </h2>
            <p className="text-muted-foreground max-w-md">
              {language === 'id'
                ? 'Anda belum melakukan pemesanan. Mulai belanja untuk melihat pesanan Anda di sini.'
                : "You haven't placed any orders yet. Start shopping to see your orders here."}
            </p>
            <Button asChild className="bg-gold hover:bg-gold/90 text-white mt-4">
              <Link href="/products">{t.common.shopNow}</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {orders.map((order, index) => {
                const config = statusConfig[order.status];
                const StatusIcon = config.icon;
                const isExpanded = expandedOrder === order.id;
                const isTracking = trackingOrder === order.id;

                return (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="overflow-hidden border-zinc-200 dark:border-zinc-800 hover:border-gold/30 transition-colors">
                      {/* Order Header */}
                      <div
                        className="p-5 cursor-pointer"
                        onClick={() => {
                          setExpandedOrder(isExpanded ? null : order.id);
                          if (isExpanded) {
                            setTrackingOrder(null);
                            setTrackingData(null);
                          }
                        }}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.color} ${config.bg}`}>
                                <StatusIcon className="w-3.5 h-3.5" />
                                {language === 'id' ? config.labelId : config.label}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(order.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground font-mono truncate">
                              {language === 'id' ? 'ID Pesanan' : 'Order ID'}: {order.id.slice(0, 8)}...
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold text-gold">
                              {formatCurrency(parseFloat(order.totalAmount))}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-5 h-5 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expanded Details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <Separator />
                            <CardContent className="p-5 space-y-4">
                              {/* Shipping Info */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div>
                                  <p className="text-muted-foreground mb-1">
                                    {language === 'id' ? 'Penerima' : 'Recipient'}
                                  </p>
                                  <p className="font-medium">{order.recipientName}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground mb-1">
                                    {language === 'id' ? 'Alamat' : 'Address'}
                                  </p>
                                  <p className="font-medium">{order.shippingAddress}</p>
                                </div>
                                {order.courierService && (
                                  <div>
                                    <p className="text-muted-foreground mb-1">
                                      {language === 'id' ? 'Kurir' : 'Courier'}
                                    </p>
                                    <p className="font-medium">
                                      {/* Show human-readable name, strip codes */}
                                      {order.courierService?.includes(':') 
                                        ? order.courierService.split(':').slice(2).join(':') 
                                        : order.courierService}
                                    </p>
                                  </div>
                                )}
                                {order.waybill && (
                                  <div>
                                    <p className="text-muted-foreground mb-1">
                                      {language === 'id' ? 'No. Resi' : 'Tracking No.'}
                                    </p>
                                    <p className="font-medium font-mono">{order.waybill}</p>
                                  </div>
                                )}
                              </div>

                              <Separator />

                              {/* Order Items */}
                              <div>
                                <p className="text-sm text-muted-foreground mb-3">
                                  {language === 'id' ? 'Item Pesanan' : 'Order Items'}
                                </p>
                                <div className="space-y-3">
                                  {order.items.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-4 bg-zinc-50 dark:bg-zinc-900 p-3 rounded-lg">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-10 h-10 rounded-md bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center shrink-0 overflow-hidden">
                                          {item.product.images?.[0] ? (
                                            <img
                                              src={item.product.images[0]}
                                              alt={item.product.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <Package className="w-5 h-5 text-zinc-400" />
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-medium text-sm truncate">{item.product.name}</p>
                                          <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                                        </div>
                                      </div>
                                      <span className="text-sm font-medium shrink-0">
                                        {formatCurrency(parseFloat(item.product.basePrice) * item.quantity)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <Separator />

                              {/* Order Summary */}
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">
                                    {language === 'id' ? 'Ongkos Kirim' : 'Shipping'}
                                  </span>
                                  <span>{formatCurrency(parseFloat(order.shippingCost || '0'))}</span>
                                </div>
                                <div className="flex justify-between font-bold text-base">
                                  <span>{t.common.total}</span>
                                  <span className="text-gold">
                                    {formatCurrency(parseFloat(order.totalAmount))}
                                  </span>
                                </div>
                              </div>

                              {/* Track Package Button */}
                              {order.waybill && (order.status === 'shipped' || order.status === 'delivered') && (
                                <>
                                  <Separator />
                                  <Button
                                    className="w-full bg-gold hover:bg-gold/90 text-white"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isTracking && trackingData) {
                                        setTrackingOrder(null);
                                        setTrackingData(null);
                                      } else {
                                        fetchTracking(order);
                                      }
                                    }}
                                    disabled={isLoadingTracking}
                                  >
                                    {isLoadingTracking ? (
                                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    ) : (
                                      <MapPin className="w-4 h-4 mr-2" />
                                    )}
                                    {isTracking && trackingData
                                      ? (language === 'id' ? 'Sembunyikan Tracking' : 'Hide Tracking')
                                      : (language === 'id' ? 'Lacak Paket' : 'Track Package')}
                                  </Button>
                                </>
                              )}

                              {/* Tracking Timeline */}
                              {isTracking && trackingData && (
                                <motion.div
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="bg-zinc-50 dark:bg-zinc-900 rounded-xl p-4 space-y-4"
                                >
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-sm">
                                      {language === 'id' ? 'Status Pengiriman' : 'Shipping Status'}
                                    </h4>
                                    <Badge className="bg-gold/10 text-gold border-none capitalize">
                                      {trackingData.status}
                                    </Badge>
                                  </div>

                                  {trackingData.courier?.company && (
                                    <p className="text-xs text-muted-foreground">
                                      {language === 'id' ? 'Kurir' : 'Courier'}: {trackingData.courier.company}
                                      {trackingData.courier.name ? ` — ${trackingData.courier.name}` : ''}
                                    </p>
                                  )}

                                  {/* Timeline */}
                                  <div className="relative space-y-0">
                                    {trackingData.history.length > 0 ? (
                                      trackingData.history.map((event, idx) => (
                                        <div key={idx} className="flex gap-3 pb-4 last:pb-0">
                                          <div className="flex flex-col items-center">
                                            <div className={`w-3 h-3 rounded-full shrink-0 ${idx === 0 ? 'bg-gold' : 'bg-zinc-300 dark:bg-zinc-600'}`} />
                                            {idx < trackingData.history.length - 1 && (
                                              <div className="w-px flex-1 bg-zinc-200 dark:bg-zinc-700 mt-1" />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0 -mt-0.5">
                                            <p className={`text-sm ${idx === 0 ? 'font-semibold' : 'text-muted-foreground'}`}>
                                              {event.note}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                              {formatTrackingDate(event.updated_at)}
                                            </p>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-sm text-muted-foreground text-center py-4">
                                        {language === 'id' 
                                          ? 'Belum ada update tracking' 
                                          : 'No tracking updates yet'}
                                      </p>
                                    )}
                                  </div>
                                </motion.div>
                              )}

                              {/* Tracking not available message for non-shipped orders */}
                              {!order.waybill && order.status !== 'cancelled' && order.status !== 'delivered' && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-zinc-50 dark:bg-zinc-900 p-3 rounded-lg">
                                  <Truck className="w-4 h-4 shrink-0" />
                                  <span>
                                    {language === 'id' 
                                      ? 'Tracking akan tersedia setelah pesanan dikirim' 
                                      : 'Tracking will be available once your order is shipped'}
                                  </span>
                                </div>
                              )}
                            </CardContent>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
