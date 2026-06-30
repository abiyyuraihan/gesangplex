import { db } from "@/lib/db";
import { products, orders } from "@/lib/db/schema";
import { count, sum } from "drizzle-orm";
import { DashboardContent } from "@/components/admin/DashboardContent";

export default async function AdminDashboard() {
  const [productCount] = await db.select({ count: count() }).from(products);
  const [orderCount] = await db.select({ count: count() }).from(orders);
  const [revenue] = await db.select({ total: sum(orders.totalAmount) }).from(orders);

  return (
    <DashboardContent 
      productCount={productCount?.count || 0}
      orderCount={orderCount?.count || 0}
      totalRevenue={Number(revenue?.total || 0)}
    />
  );
}
