'use client';

import { Star, ShieldCheck, Ruler, Palette } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { PlywoodCalculator } from "@/components/product/PlywoodCalculator";
import { InteriorProductSelector } from "@/components/product/InteriorProductSelector";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

interface ProductInfoProps {
  product: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    basePrice: string; // db schema says decimal/numeric string usually
    sizeVariants?: unknown;
    modelVariants?: unknown;
  };
}

export function ProductInfo({ product }: ProductInfoProps) {
  const { language } = useLanguageStore();
  const t = translations[language];
  const pd = t.products.productDetails;

  return (
    <div className="space-y-8 animate-in slide-in-from-right-10 duration-700">
      <div>
        <h1 className="text-4xl md:text-5xl font-bold font-heading tracking-tight mb-4">
          {product.name}
        </h1>
        <div className="flex items-center gap-4 mb-6">
          <div className="flex items-center text-amber-500 gap-1">
             <Star className="w-5 h-5 fill-current" />
             <span className="font-bold">4.9</span>
             <span className="text-muted-foreground text-sm">(128 {pd.reviews})</span>
          </div>
           <div className="w-1 h-1 rounded-full bg-zinc-300" />
           <span className={`font-medium text-sm flex items-center gap-1 ${product.category === 'plywood' ? 'text-gold' : 'text-blue-600'}`}>
             <ShieldCheck className="w-4 h-4" /> 
             {product.category === 'plywood' ? pd.customCut : pd.preOrder}
           </span>
        </div>
        <p className="text-lg text-muted-foreground leading-relaxed">
          {product.description}
        </p>
      </div>

      <Separator />
      
      {/* Only show max dimensions for plywood products */}
      {product.category === 'plywood' && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
          <Ruler className="w-6 h-6 text-gold" />
          <div>
            <p className="text-xs text-muted-foreground">{pd.maxDimensions}</p>
            <p className="font-bold">200 x 100 cm</p>
          </div>
        </div>
      )}

      <Separator />

      {/* Product Options - Conditional based on category */}
      {product.category === 'plywood' ? (
        <div>
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Ruler className="w-5 h-5 text-gold" />
            {pd.customCalculator}
          </h3>
          <PlywoodCalculator 
            productId={product.id} 
            basePrice={Number(product.basePrice)} 
          />
          <div className="mt-4 bg-zinc-50 dark:bg-zinc-900 p-4 rounded-xl text-xs text-muted-foreground space-y-2">
            <p>
              <strong>{pd.note}:</strong> {pd.plywoodNote}
            </p>
          </div>
        </div>
      ) : (
        <div>
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Palette className="w-5 h-5 text-gold" />
            {pd.selectVariant}
          </h3>
          <InteriorProductSelector 
            productId={product.id}
            productName={product.name}
            basePrice={Number(product.basePrice)}
            sizeVariants={product.sizeVariants as any}
            modelVariants={product.modelVariants as any}
          />
        </div>
      )}
    </div>
  );
}
