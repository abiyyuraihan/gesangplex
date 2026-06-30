'use client';

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

export function ProductBreadcrumb() {
  const { language } = useLanguageStore();
  const t = translations[language];

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800">
      <div className="container mx-auto px-4 py-4">
        <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-gold">
          <Link href="/products">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t.products.productDetails.backToProducts}
          </Link>
        </Button>
      </div>
    </div>
  );
}
