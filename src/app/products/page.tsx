import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { ProductsContent } from "@/components/products/ProductsContent";

export const revalidate = 3600;

export default async function ProductsPage() {
  const allProducts = await db.select().from(products);

  return <ProductsContent products={allProducts} />;
}
