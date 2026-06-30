'use client';

import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import { ProductSection } from "./ProductSection";

interface Product {
  id: string;
  name: string;
  category: string;
  description: string | null;
  basePrice: any;
  images: string[] | null;
}

interface ProductsContentProps {
  products: Product[];
}

export function ProductsContent({ products }: ProductsContentProps) {
  const { language } = useLanguageStore();
  const t = translations[language];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="space-y-0">
          {/* Plywood Section - Compact Cards - Dark Mode */}
          <div className="bg-zinc-900 pt-32 pb-24 border-b border-zinc-800">
            <div className="container mx-auto">
              <ProductSection 
                title={t.products.plywoodTitle} 
                products={products.filter(p => p.category === 'plywood')}
                isCompact={true}
                variant="dark"
              />
            </div>
          </div>

          {/* Interior Section - Standard Cards */}
          <div className="container mx-auto py-24">
            <ProductSection 
              title={t.products.interiorTitle} 
              products={products.filter(p => p.category === 'interior')}
              isCompact={false}
            />
          </div>
      </div>
    </div>
  );
}
