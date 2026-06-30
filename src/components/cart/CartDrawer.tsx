'use client';

import { useCartStore } from '@/store/useCartStore';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Trash2, Plus, Minus, X } from 'lucide-react';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils'; // utility needed
import Link from 'next/link';

export function CartDrawer({ children }: { children: React.ReactNode }) {
  const { items, removeItem, updateQuantity, subtotal } = useCartStore();
  const total = subtotal();

  return (
    <Sheet>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md flex flex-col p-0 bg-white dark:bg-zinc-950">
        <SheetHeader className="px-6 py-4 border-b border-border/50">
          <SheetTitle className="flex items-center gap-2 text-xl font-bold font-sans">
            <ShoppingCart className="w-5 h-5 text-gold" />
            Your Cart ({items.length})
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6">
          <div className="flex flex-col gap-6 py-6">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center text-zinc-400">
                  <ShoppingCart className="w-8 h-8 opacity-50" />
                </div>
                <div>
                  <h3 className="text-lg font-medium">Your cart is empty</h3>
                  <p className="text-sm text-muted-foreground">
                    Looks like you haven't added anything yet.
                  </p>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/products">Start Shopping</Link>
                </Button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex gap-4 group">
                  <div className="relative w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-lg overflow-hidden shrink-0 border border-border">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-300">
                         <span className="text-xs">No Img</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                         <h4 className="text-sm font-medium line-clamp-2 leading-tight pr-2">
                           {item.name}
                         </h4>
                         <button 
                           onClick={() => removeItem(item.id)}
                           className="text-muted-foreground hover:text-red-500 transition-colors p-1 -mr-1"
                         >
                           <X className="w-4 h-4" />
                         </button>
                      </div>
                      {item.dimensions && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.dimensions.length} x {item.dimensions.width} cm
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 border rounded-md p-0.5 h-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 rounded-sm text-muted-foreground"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-8 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 rounded-sm text-muted-foreground"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                      <span className="text-sm font-bold text-gold">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        {items.length > 0 && (
          <div className="p-6 border-t border-border bg-zinc-50/50 dark:bg-zinc-900/50 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">
                   {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(total)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-muted-foreground text-xs italic">Calculated at checkout</span>
              </div>
            </div>
            
            <Separator />
            
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(total)}</span>
            </div>

            <Button className="w-full bg-gold hover:bg-gold/90 text-white shadow-lg shadow-gold/20 h-12 text-lg" asChild>
              <Link href="/checkout">Checkout Now</Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
