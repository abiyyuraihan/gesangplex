import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PlywoodCalculator } from "@/components/product/PlywoodCalculator";
import { InteriorProductSelector } from "@/components/product/InteriorProductSelector";
import { Star, Truck, ShieldCheck, Ruler, ArrowLeft, Palette } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductBreadcrumb } from "@/components/product/ProductBreadcrumb";
import { ProductInfo } from "@/components/product/ProductInfo";


// interface ProductPageProps removed since we define props inline now



export default async function ProductPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const product = await db.query.products.findFirst({
    where: eq(products.id, params.id),
  });

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black pb-24 pt-20">
      {/* Breadcrumb / Back */}
      <ProductBreadcrumb />

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          {/* Left: Images */}
          <ProductGallery 
            images={product.images || []}
            video={product.video}
            productName={product.name}
            category={product.category}
          />

          {/* Right: Details & Calculator */}
          <ProductInfo product={product} />
        </div>
      </div>
    </div>
  );
}
