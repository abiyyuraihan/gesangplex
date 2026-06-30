'use client';

import { useState, useEffect } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  Eye, Package, Truck, CheckCircle, XCircle, Clock, 
  Loader2, ChevronDown, ChevronUp, X 
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  quantity: number;
  customConfiguration: Record<string, unknown> | null;
  product: {
    id: string;
    name: string;
    images: string[];
    basePrice: string;
  };
}

interface Order {
  id: string;
  createdAt: string;
  recipientName: string;
  shippingAddress: string;
  shippingAreaId: string;
  courierService: string | null;
  shippingCost: string;
  insuranceCost: string;
  totalAmount: string;
  paymentToken: string | null;
  status: string;
  waybill: string | null;
  user?: {
    name: string | null;
    email: string | null;
  };
  items: OrderItem[];
}

const STATUS_FLOW = ['pending', 'paid', 'processing', 'shipped', 'delivered'];
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  pending: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  paid: { icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  processing: { icon: Package, color: 'text-orange-600', bg: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
  shipped: { icon: Truck, color: 'text-purple-600', bg: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
  delivered: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  cancelled: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

export function AdminOrdersContent() {
  const { language } = useLanguageStore();
  const t = translations[language].admin;

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [waybillInput, setWaybillInput] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [useManualWaybill, setUseManualWaybill] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, [filterStatus]);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const url = filterStatus 
        ? `/api/admin/orders?status=${filterStatus}` 
        : '/api/admin/orders';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      setOrders(data.orders);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string, waybill?: string) => {
    setIsUpdating(true);
    try {
      const body: Record<string, string> = { orderId, status: newStatus };
      if (waybill) body.waybill = waybill;

      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update');
      }

      const { order: updatedOrder } = await res.json();
      
      // Update local state
      setOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
      setSelectedOrder(updatedOrder);
      setWaybillInput('');
      toast.success(`Order status updated to "${newStatus}"`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update order');
    } finally {
      setIsUpdating(false);
    }
  };

  const shipViaBiteship = async (orderId: string) => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/admin/orders/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create shipment');
      }

      const { order: updatedOrder, waybill } = await res.json();

      setOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
      setSelectedOrder(updatedOrder);
      setWaybillInput('');
      toast.success(`Shipment created! Waybill: ${waybill}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create shipment');
    } finally {
      setIsUpdating(false);
    }
  };

  const getNextStatus = (currentStatus: string): string | null => {
    const idx = STATUS_FLOW.indexOf(currentStatus);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[idx + 1];
  };

  const getNextStatusLabel = (currentStatus: string): string => {
    const next = getNextStatus(currentStatus);
    if (!next) return '';
    const labels: Record<string, string> = {
      paid: 'Accept Payment',
      processing: 'Start Processing',
      shipped: 'Mark as Shipped',
      delivered: 'Mark as Delivered',
    };
    return labels[next] || `Move to ${next}`;
  };

  const filterTabs = [
    { key: null, label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'paid', label: 'Paid' },
    { key: 'processing', label: 'Processing' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold font-heading">{t.orders}</h1>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {filterTabs.map(tab => (
          <Button
            key={tab.key || 'all'}
            variant={filterStatus === tab.key ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterStatus(tab.key)}
            className={filterStatus === tab.key ? 'bg-gold hover:bg-gold/90 text-white' : ''}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Orders Table */}
        <div className={`${selectedOrder ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div className="rounded-md border bg-white dark:bg-zinc-900 overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gold" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.table.orderId}</TableHead>
                    <TableHead>{t.table.date}</TableHead>
                    <TableHead>{t.table.recipient}</TableHead>
                    <TableHead>{t.table.total}</TableHead>
                    <TableHead>{t.table.status}</TableHead>
                    <TableHead className="text-right">{t.table.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const config = statusConfig[order.status] || statusConfig.pending;
                    return (
                      <TableRow 
                        key={order.id}
                        className={`cursor-pointer transition-colors ${selectedOrder?.id === order.id ? 'bg-gold/5' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
                        onClick={() => {
                          setSelectedOrder(order);
                          setWaybillInput(order.waybill || '');
                        }}
                      >
                        <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                        <TableCell>{format(new Date(order.createdAt), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>{order.recipientName}</TableCell>
                        <TableCell>{formatCurrency(Number(order.totalAmount))}</TableCell>
                        <TableCell>
                          <Badge className={`border-none ${config.bg}`}>
                            {STATUS_LABELS[order.status] || order.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4 mr-1" />
                            {t.table.details}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {orders.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        {t.noOrders}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        </div>

        {/* Order Detail Panel */}
        {selectedOrder && (
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Order Details</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8"
                    onClick={() => setSelectedOrder(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Status */}
                {(() => {
                  const config = statusConfig[selectedOrder.status] || statusConfig.pending;
                  const StatusIcon = config.icon;
                  return (
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`w-5 h-5 ${config.color}`} />
                      <Badge className={`border-none ${config.bg}`}>
                        {STATUS_LABELS[selectedOrder.status] || selectedOrder.status}
                      </Badge>
                    </div>
                  );
                })()}

                <Separator />

                {/* Customer Info */}
                <div className="space-y-2 text-sm">
                  <h4 className="font-semibold text-xs uppercase text-muted-foreground tracking-wider">Customer</h4>
                  <p className="font-medium">{selectedOrder.recipientName}</p>
                  {selectedOrder.user && (
                    <p className="text-muted-foreground">{selectedOrder.user.email}</p>
                  )}
                </div>

                <Separator />

                {/* Shipping Info */}
                <div className="space-y-2 text-sm">
                  <h4 className="font-semibold text-xs uppercase text-muted-foreground tracking-wider">Shipping</h4>
                  <p>{selectedOrder.shippingAddress}</p>
                  {selectedOrder.courierService && (
                    <p className="text-muted-foreground">Courier: {selectedOrder.courierService}</p>
                  )}
                  {selectedOrder.waybill && (
                    <p className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
                      Waybill: {selectedOrder.waybill}
                    </p>
                  )}
                </div>

                <Separator />

                {/* Order Items */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-xs uppercase text-muted-foreground tracking-wider">Items</h4>
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-sm bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                      </div>
                      <span className="text-xs font-medium ml-2">
                        {formatCurrency(Number(item.product.basePrice) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Totals */}
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>{formatCurrency(Number(selectedOrder.shippingCost || 0))}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span className="text-gold">{formatCurrency(Number(selectedOrder.totalAmount))}</span>
                  </div>
                </div>

                <Separator />

                {/* Ship Order Section */}
                {(selectedOrder.status === 'processing' || selectedOrder.status === 'paid') && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-xs uppercase text-muted-foreground tracking-wider">Ship Order</h4>
                    
                    {/* Option 1: Auto via Biteship */}
                    <Button
                      className="w-full bg-gold hover:bg-gold/90 text-white"
                      disabled={isUpdating}
                      onClick={() => shipViaBiteship(selectedOrder.id)}
                    >
                      {isUpdating ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Truck className="w-4 h-4 mr-2" />
                      )}
                      Ship via Biteship (Auto Resi)
                    </Button>

                    {/* Divider */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-700" />
                      <span className="text-xs text-muted-foreground">or</span>
                      <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-700" />
                    </div>

                    {/* Option 2: Manual waybill */}
                    {!useManualWaybill ? (
                      <Button
                        variant="outline"
                        className="w-full text-xs"
                        onClick={() => setUseManualWaybill(true)}
                      >
                        Enter Resi Manually
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <Input
                          placeholder="Enter waybill / resi number"
                          value={waybillInput}
                          onChange={(e) => setWaybillInput(e.target.value)}
                        />
                        <Button
                          variant="outline"
                          className="w-full"
                          disabled={isUpdating || !waybillInput}
                          onClick={() => {
                            updateOrderStatus(selectedOrder.id, 'shipped', waybillInput);
                            setUseManualWaybill(false);
                          }}
                        >
                          {isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                          Mark as Shipped (Manual)
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Status Actions (for non-shipping transitions) */}
                <div className="space-y-2 pt-2">
                  {getNextStatus(selectedOrder.status) && 
                   getNextStatus(selectedOrder.status) !== 'shipped' && (
                    <Button
                      className="w-full bg-gold hover:bg-gold/90 text-white"
                      disabled={isUpdating}
                      onClick={() => {
                        const nextStatus = getNextStatus(selectedOrder.status)!;
                        updateOrderStatus(selectedOrder.id, nextStatus);
                      }}
                    >
                      {isUpdating ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      {getNextStatusLabel(selectedOrder.status)}
                    </Button>
                  )}

                  {selectedOrder.status === 'shipped' && (
                    <Button
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      disabled={isUpdating}
                      onClick={() => updateOrderStatus(selectedOrder.id, 'delivered')}
                    >
                      {isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                      Mark as Delivered
                    </Button>
                  )}

                  {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'delivered' && (
                    <Button
                      variant="outline"
                      className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200"
                      disabled={isUpdating}
                      onClick={() => updateOrderStatus(selectedOrder.id, 'cancelled')}
                    >
                      Cancel Order
                    </Button>
                  )}
                </div>

                {/* Order ID */}
                <p className="text-[10px] text-muted-foreground font-mono break-all pt-2">
                  ID: {selectedOrder.id}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
