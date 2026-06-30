'use client';

import Link from "next/link";
import Image from "next/image";
import { formatCurrency, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { translations } from "@/lib/i18n";
import { useLanguageStore } from "@/store/useLanguageStore";

interface Product {
  id: string;
  name: string;
  category: string;
  description: string | null;
  basePrice: any;
  images: string[] | null;
}

interface ProductCardProps {
  product: Product;
  isCompact?: boolean;
  variant?: 'default' | 'dark';
}

export function ProductCard({ product, isCompact = false, variant = 'default' }: ProductCardProps) {
  const { language } = useLanguageStore();
  const t = translations[language];

  const isDark = variant === 'dark';

  return (
    <Link href={`/products/${product.id}`} className="group h-full block">
      <div className={cn(
        "rounded-2xl overflow-hidden border shadow-sm transition-all duration-300 h-full flex flex-col group-hover:-translate-y-1",
        isDark 
          ? "bg-zinc-900 border-zinc-800 group-hover:border-gold/30 group-hover:shadow-[0_8px_30px_-12px_rgba(212,175,55,0.15)]" 
          : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 group-hover:border-gold/30 group-hover:shadow-xl"
      )}>
        <div className={cn(
          "relative w-full overflow-hidden",
          isDark ? "bg-zinc-800" : "bg-zinc-200",
          isCompact ? "aspect-square" : "h-[250px]"
        )}>
            {product.images && product.images[0] ? (
              <div className="relative w-full h-full">
                <Image 
                  src={product.images[0]} 
                  alt={product.name} 
                  fill 
                  className="object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-300" />
              </div>
            ) : (
              <div className={cn(
                "absolute inset-0 group-hover:scale-105 transition-transform duration-500",
                isDark 
                  ? "bg-gradient-to-br from-zinc-800 to-zinc-700" 
                  : "bg-gradient-to-br from-zinc-200 to-zinc-300"
              )} />
            )}
            <div className="absolute top-2 right-2">
              <Badge variant="secondary" className="bg-white/90 backdrop-blur-sm shadow-sm capitalize text-xs">
                {product.category}
              </Badge>
            </div>
        </div>
        
        <div className={cn("flex-1 flex flex-col", isCompact ? "p-3 gap-1" : "p-6")}>
          <div className="flex justify-between items-start mb-1">
            <h3 className={cn(
              "font-medium transition-colors line-clamp-2 leading-tight group-hover:text-gold",
              isCompact ? "text-sm" : "text-xl font-bold font-heading",
              isDark ? "text-white" : "text-foreground"
            )}>
              {product.name}
            </h3>
          </div>
          
          {!isCompact && (
            <p className={cn("text-sm line-clamp-3 mb-6 flex-1", isDark ? "text-zinc-400" : "text-muted-foreground")}>
              {product.description || t.products.defaultDesc}
            </p>
          )}
          
          <div className={cn("flex items-end justify-between mt-auto pt-2", !isCompact && (isDark ? "pt-4 border-t border-zinc-800" : "pt-4 border-t border-zinc-100 dark:border-zinc-800"))}>
            <div className="flex flex-col">
              {!isCompact && <span className={cn("text-xs", isDark ? "text-zinc-500" : "text-muted-foreground")}>{t.common.pricePerUnit}</span>}
              <span className={cn("font-bold", isCompact ? "text-base" : "text-lg", isDark ? "text-white" : "text-foreground")}>
                {formatCurrency(Number(product.basePrice))}
              </span>
            </div>
            {!isCompact && (
              <Button variant="outline" size="sm" className={cn("rounded-full group-hover:bg-gold group-hover:text-white group-hover:border-gold transition-all", isDark ? "border-zinc-700 text-zinc-300 hover:text-white" : "")}>
                {t.common.viewDetails}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
