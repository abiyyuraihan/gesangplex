'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCart, Minus, Plus, Check } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';
import { toast } from 'sonner';
import { formatCurrency, cn } from '@/lib/utils';

interface SizeVariant {
  name: string;
  priceAdjustment: number;
  poDays?: number;
}

interface ModelVariant {
  name: string;
  priceAdjustment: number;
  image?: string;
}

interface InteriorProductSelectorProps {
  productId: string;
  productName: string;
  basePrice: number;
  sizeVariants?: SizeVariant[];
  modelVariants?: ModelVariant[];
}

// Default variants removed

export function InteriorProductSelector({ 
  productId, 
  productName, 
  basePrice,
  sizeVariants,
  modelVariants,
}: InteriorProductSelectorProps) {
  const addItem = useCartStore((state) => state.addItem);
  const { language } = useLanguageStore();
  const t = translations[language];
  const pd = t.products.productDetails;
  
  // Use provided variants or empty array
  const sizes = sizeVariants || [];
  const models = modelVariants || [];
  
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [selectedSize, setSelectedSize] = useState(sizes[0]?.name || '');
  const [selectedModel, setSelectedModel] = useState(models[0]?.name || '');
  const [quantity, setQuantity] = useState(1);

  const selectedSizeVariant = sizes.find(v => v.name === selectedSize);
  const selectedModelVariant = models.find(v => v.name === selectedModel);

  const totalPrice = useMemo(() => {
    const sizeAdjustment = selectedSizeVariant?.priceAdjustment || 0;
    const modelAdjustment = selectedModelVariant?.priceAdjustment || 0;
    return (basePrice + sizeAdjustment + modelAdjustment) * quantity;
  }, [basePrice, selectedSizeVariant, selectedModelVariant, quantity]);

  const unitPrice = useMemo(() => {
    const sizeAdjustment = selectedSizeVariant?.priceAdjustment || 0;
    const modelAdjustment = selectedModelVariant?.priceAdjustment || 0;
    return basePrice + sizeAdjustment + modelAdjustment;
  }, [basePrice, selectedSizeVariant, selectedModelVariant]);

  const handleAddToCart = () => {
    addItem({
      id: crypto.randomUUID(),
      productId,
      name: `${productName} (${selectedSizeVariant?.name || 'Default'}, ${selectedModelVariant?.name || 'Default'})`,
      price: unitPrice,
      quantity,
      variantId: `${selectedSize}-${selectedModel}`,
    });
    toast.success(t.common.addToCart, {
      description: `${productName} - ${selectedSizeVariant?.name}, ${selectedModelVariant?.name} x${quantity}`,
    });
  };

  // Prevent hydration mismatch for Select component
  if (!mounted) {
    return (
      <div className="space-y-6 bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
         <div>
          <h3 className="text-lg font-bold font-sans">{pd.selectOptions}</h3>
          <p className="text-sm text-muted-foreground">
            {pd.loadingOptions}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <div>
        <h3 className="text-lg font-bold font-sans">{pd.selectOptions}</h3>
        <p className="text-sm text-muted-foreground">
          {pd.selectOptionsDesc}
        </p>
      </div>

      {/* Size Selector */}
      {sizes.length > 0 && (
        <div className="space-y-2">
          <Label>{pd.size}</Label>
          <Select value={selectedSize} onValueChange={setSelectedSize}>
            <SelectTrigger className="h-12 text-base">
              <SelectValue placeholder={pd.size} />
            </SelectTrigger>
            <SelectContent>
              {sizes.map((variant) => (
                <SelectItem key={variant.name} value={variant.name}>
                  <div className="flex justify-between items-center w-full gap-4">
                    <span>
                      {variant.name} 
                      <span className="text-blue-600 font-medium ml-1">
                        (PO {variant.poDays || 3} hari)
                      </span>
                    </span>
                    {variant.priceAdjustment > 0 && (
                      <span className="text-muted-foreground text-sm">
                        +{formatCurrency(variant.priceAdjustment)}
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Model Selector - Image Cards */}
      {models.length > 0 && (
        <div className="space-y-2">
          <Label>{pd.model}</Label>
          <div className="grid grid-cols-3 gap-3">
            {models.map((variant) => (
              <button
                key={variant.name}
                type="button"
                onClick={() => setSelectedModel(variant.name)}
                className={cn(
                  "relative rounded-xl overflow-hidden border-2 transition-all duration-200 group",
                  selectedModel === variant.name 
                    ? "border-gold ring-2 ring-gold/20 scale-[1.02]" 
                    : "border-zinc-200 dark:border-zinc-700 hover:border-gold/50"
                )}
              >
                {/* Image placeholder with gradient */}
                <div className="aspect-square bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-700 relative overflow-hidden">
                  {variant.image ? (
                    <img src={variant.image} alt={variant.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">
                        {variant.name}
                      </span>
                    </div>
                  )}
                  {selectedModel === variant.name && (
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-2 right-2 w-5 h-5 bg-gold rounded-full flex items-center justify-center"
                    >
                      <Check className="w-3 h-3 text-white" />
                    </motion.div>
                  )}
                </div>
                <div className="p-2 bg-white dark:bg-zinc-900 text-center">
                  <p className="text-sm font-medium">{variant.name}</p>
                  {variant.priceAdjustment > 0 && (
                    <p className="text-xs text-gold">+{formatCurrency(variant.priceAdjustment)}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity */}
      <div className="space-y-2">
        <Label>{pd.quantity}</Label>
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setQuantity(q => Math.max(1, q - 1))}
            className="h-11 w-11"
          >
            <Minus className="w-4 h-4" />
          </Button>
          <motion.span 
            key={quantity}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className="text-xl font-bold w-12 text-center"
          >
            {quantity}
          </motion.span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setQuantity(q => Math.min(100, q + 1))}
            className="h-11 w-11"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Price & Add to Cart */}
      <div className="pt-4 border-t border-dashed border-zinc-200 dark:border-zinc-700">
        <div className="flex items-center justify-between mb-4">
          <span className="text-muted-foreground">{pd.totalPrice}</span>
          <motion.span 
            key={totalPrice}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            className="text-2xl font-bold text-gold"
          >
            {formatCurrency(totalPrice)}
          </motion.span>
        </div>
        
        <Button 
          onClick={handleAddToCart}
          className="w-full h-12 bg-gold hover:bg-gold/90 text-white font-bold text-lg shadow-lg shadow-gold/20"
        >
          <ShoppingCart className="mr-2 w-5 h-5" />
          {t.common.addToCart}
        </Button>
      </div>
    </div>
  );
}
