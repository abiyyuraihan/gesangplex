'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { AlertCircle, ShoppingCart, Minus, Plus } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';
import { toast } from 'sonner';

// Constants
const MAX_LENGTH = 200;
const MAX_WIDTH = 100;
const MIN_DIMENSION = 1;
const PRICE_PER_CM2 = 0.05; // Example price: $0.05 per cm^2

const formSchema = z.object({
  length: z.coerce
    .number()
    .min(MIN_DIMENSION, `Min ${MIN_DIMENSION}cm`)
    .max(MAX_LENGTH, `Max ${MAX_LENGTH}cm`),
  width: z.coerce
    .number()
    .min(MIN_DIMENSION, `Min ${MIN_DIMENSION}cm`)
    .max(MAX_WIDTH, `Max ${MAX_WIDTH}cm`),
  quantity: z.coerce.number().min(1).max(100),
});

type FormValues = z.infer<typeof formSchema>;

export function PlywoodCalculator({ productId, basePrice }: { productId: string; basePrice: number }) {
  const addItem = useCartStore((state) => state.addItem);
  const { language } = useLanguageStore();
  const t = translations[language];
  const pd = t.products.productDetails;
  
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    register,
    watch,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      length: 1,
      width: 1,
      quantity: 1,
    },
  });

  const [len, wid, qty] = watch(['length', 'width', 'quantity']);

  // Calculate visuals and price
  const previewStyle = useMemo(() => {
    // Scale down dimensions to fit in a 300x200 box (aspect ratio preserved)
    const scale = Math.min(280 / MAX_LENGTH, 180 / MAX_WIDTH);
    return {
      width: (Number(len) || 0) * scale,
      height: (Number(wid) || 0) * scale,
    };
  }, [len, wid]);

  const totalPrice = useMemo(() => {
    const area = (Number(len) || 0) * (Number(wid) || 0);
    // Base price is per cm2 as per user request
    const itemPrice = area * basePrice;
    return Math.max(itemPrice, 0) * (Number(qty) || 1);
  }, [len, wid, qty, basePrice]);

  const onSubmit = (data: FormValues) => {
    addItem({
      id: crypto.randomUUID(),
      productId,
      name: `Custom Cut Plywood (${data.length}x${data.width}cm)`,
      price: totalPrice / data.quantity, // Price per unit
      quantity: data.quantity,
      dimensions: { length: data.length, width: data.width },
    });
    // Trigger toast or feedback here
    toast.success(t.common.addToCart, {
      description: `Custom Cut Plywood (${data.length}x${data.width}cm) - Qty: ${data.quantity}`,
    });
  };

  // Prevent hydration mismatch for form elements
  if (!mounted) {
    return (
      <div className="flex flex-col lg:flex-row gap-8 bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex-1 flex flex-col items-center justify-center min-h-[250px] bg-white dark:bg-black rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-inner">
          <p className="text-sm text-muted-foreground">{pd.loadingOptions || 'Loading...'}</p>
        </div>
        <div className="flex-1 space-y-6">
          <div>
            <h3 className="text-lg font-bold font-sans">{pd.customCalculator}</h3>
            <p className="text-sm text-muted-foreground">{pd.loadingOptions || 'Loading...'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
      {/* Visual Preview */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-[250px] bg-white dark:bg-black rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-inner relative overflow-hidden">
        <div className="absolute inset-0 grid grid-cols-[repeat(20,1fr)] grid-rows-[repeat(20,1fr)] opacity-[0.03]">
          {/* Grid pattern */}
          {Array.from({ length: 400 }).map((_, i) => (
            <div key={i} className="border-r border-b border-black dark:border-white" />
          ))}
        </div>
        
        <AnimatePresence mode="wait">
          <motion.div
            key={`${len}-${wid}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-gold/20 border-2 border-gold relative flex items-center justify-center"
            style={{
              width: `${Math.max(previewStyle.width, 20)}px`,
              height: `${Math.max(previewStyle.height, 20)}px`,
            }}
          >
             <span className="text-xs font-mono font-medium text-gold bg-black/80 px-1 rounded">
               {len}x{wid}
             </span>
          </motion.div>
        </AnimatePresence>
        
        <p className="absolute bottom-4 text-xs text-muted-foreground">
          {pd.scalePreview}
        </p>
      </div>

      {/* Calculator Form */}
      <div className="flex-1 space-y-6">
        <div>
          <h3 className="text-lg font-bold font-sans">{pd.customCalculator}</h3>
          <p className="text-sm text-muted-foreground">
            {pd.enterDimensions}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="length">{pd.length} (cm)</Label>
            <Input
              id="length"
              type="number"
              max={MAX_LENGTH}
              {...register('length', {
                onChange: (e) => {
                  const val = Number(e.target.value);
                  if (val > MAX_LENGTH) setValue('length', MAX_LENGTH);
                }
              })}
              className={cn('h-11', errors.length && 'border-red-500 focus-visible:ring-red-500')}
            />
            {errors.length && (
              <span className="text-xs text-red-500 flex items-center">
                <AlertCircle className="w-3 h-3 mr-1" />
                {errors.length.message}
              </span>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="width">{pd.width} (cm)</Label>
            <Input
              id="width"
              type="number"
              max={MAX_WIDTH}
              {...register('width', {
                onChange: (e) => {
                  const val = Number(e.target.value);
                  if (val > MAX_WIDTH) setValue('width', MAX_WIDTH);
                }
              })}
              className={cn('h-11', errors.width && 'border-red-500 focus-visible:ring-red-500')}
            />
            {errors.width && (
              <span className="text-xs text-red-500 flex items-center">
                <AlertCircle className="w-3 h-3 mr-1" />
                {errors.width.message}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="quantity">{pd.quantity}</Label>
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                const current = Number(getValues('quantity')) || 1;
                setValue('quantity', Math.max(1, current - 1));
              }}
              className="h-11 w-11"
            >
              <Minus className="w-4 h-4" />
            </Button>
            <Input
              id="quantity"
              type="number"
              {...register('quantity', { valueAsNumber: true })}
              className="h-11 text-center font-bold"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                const current = Number(getValues('quantity')) || 1;
                setValue('quantity', Math.min(100, current + 1));
              }}
              className="h-11 w-11"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="pt-4 border-t border-dashed border-zinc-200 dark:border-zinc-700">
           <div className="flex items-center justify-between mb-4">
             <span className="text-muted-foreground">{pd.estimatedPrice}</span>
             <span className="text-2xl font-bold text-gold">
               {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(totalPrice)}
             </span>
           </div>
           
           <Button 
             onClick={handleSubmit(onSubmit)}
             className="w-full h-12 bg-gold hover:bg-gold/90 text-white font-bold text-lg shadow-lg shadow-gold/20"
           >
             <ShoppingCart className="mr-2 w-5 h-5" />
             {t.common.addToCart}
           </Button>
        </div>
      </div>
    </div>
  );
}
