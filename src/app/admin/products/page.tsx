import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { AdminProductsContent } from "@/components/admin/AdminProductsContent";
import { desc, ilike, count, and, eq } from "drizzle-orm";

interface AdminProductsPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    category?: string;
  }>;
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const params = await searchParams;
  const page = Number(params?.page) || 1;
  const search = params?.search || "";
  const category = params?.category || "all";
  const limit = 15;
  const offset = (page - 1) * limit;

  // Create where clause
  const conditions = [];
  if (search) conditions.push(ilike(products.name, `%${search}%`));
  if (category && category !== 'all') conditions.push(eq(products.category, category as "plywood" | "interior"));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Execute queries in parallel
  const [productsData, countResult] = await Promise.all([
    db.select()
      .from(products)
      .where(whereClause)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(products.createdAt)),
    db.select({ count: count() })
      .from(products)
      .where(whereClause)
  ]);

  const totalProducts = countResult[0]?.count || 0;
  const totalPages = Math.ceil(totalProducts / limit);

  return (
    <AdminProductsContent 
      products={productsData}
      totalPages={totalPages}
      currentPage={page}
      initialSearch={search}
      initialCategory={category}
    />
  );
}
