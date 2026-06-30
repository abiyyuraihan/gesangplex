'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCartStore } from '@/store/useCartStore';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatCurrency } from '@/lib/utils';
import { Trash2, Plus, Minus, ArrowLeft, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal } = useCartStore();
  const { language } = useLanguageStore();
  const t = translations[language];
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  const total = subtotal();

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-gold">
            <Link href="/products">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t.cart.continueShopping}
            </Link>
          </Button>
          <h1 className="text-3xl font-bold font-heading">{t.cart.title}</h1>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-bold">{t.cart.empty.title}</h2>
            <p className="text-muted-foreground max-w-md">
              {t.cart.empty.desc}
            </p>
            <Button asChild className="bg-gold hover:bg-gold/90 text-white mt-4">
              <Link href="/products">{t.cart.empty.button}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-6">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex gap-4 p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800"
                  >
                    <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-white shrink-0">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center">
                          <ShoppingBag className="w-8 h-8 text-zinc-400" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-lg leading-tight">{item.name}</h3>
                          {item.variantId && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {t.cart.item.variant}: <span className="text-foreground font-medium">Standard</span>
                            </p>
                          )}
                          {item.dimensions && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {t.cart.item.dimensions}: {item.dimensions.length} x {item.dimensions.width} cm
                            </p>
                          )}
                        </div>
                        <p className="font-bold text-lg">{formatCurrency(item.price * item.quantity)}</p>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-3 bg-white dark:bg-zinc-950 rounded-full border border-zinc-200 dark:border-zinc-800 p-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {t.cart.item.remove}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Order Summary */}
            <div className="lg:sticky lg:top-24 h-fit">
              <div className="bg-zinc-50 dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 p-6 space-y-6">
                <h2 className="text-xl font-bold font-heading">{t.cart.summary}</h2>
                
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.cart.subtotal}</span>
                    <span className="font-medium">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.cart.shippingEstimate}</span>
                    <span className="text-muted-foreground italic">{t.cart.shippingCalculated}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.cart.tax}</span>
                    <span className="text-muted-foreground italic">{t.cart.taxCalculated}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between items-end">
                  <span className="font-bold text-lg">{t.cart.total}</span>
                  <div className="text-right">
                    <span className="block text-2xl font-bold text-gold">{formatCurrency(total)}</span>
                    <span className="text-xs text-muted-foreground">{t.cart.includingVat}</span>
                  </div>
                </div>

                <Button className="w-full bg-gold hover:bg-gold/90 text-white font-bold h-12 text-lg rounded-xl shadow-lg shadow-gold/20" asChild>
                   <Link href="/checkout">{t.cart.proceedToCheckout}</Link>
                </Button>

                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground bg-zinc-100 dark:bg-zinc-800 p-3 rounded-lg">
                  <ShieldCheckIcon className="w-4 h-4" />
                  {t.cart.secureCheckout}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ShieldCheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
