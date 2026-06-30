
import { config } from "dotenv";
config({ path: ".env.local" });

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { products } from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

async function seedPagination() {
  console.log("🌱 Seeding for pagination testing...");

  const interiorProducts = Array.from({ length: 15 }).map((_, i) => ({
    name: `Test Interior Product ${i + 1}`,
    category: "interior" as const,
    basePrice: (100000 + i * 10000).toString(),
    description: `Description for interior product ${i + 1}`,
    thickness: `${(i % 5) + 1}mm`,
    isActive: true,
    images: ["https://images.unsplash.com/photo-1618219944342-824e40a13285?q=80&w=1000&auto=format&fit=crop"],
  }));

  const plywoodProducts = Array.from({ length: 15 }).map((_, i) => ({
    name: `Test Plywood Product ${i + 1}`,
    category: "plywood" as const,
    basePrice: (200000 + i * 20000).toString(),
    description: `Description for plywood product ${i + 1}`,
    thickness: `${(i % 10) + 3}mm`,
    isActive: true,
    images: ["https://images.unsplash.com/photo-1543445831-29177a1926f2?q=80&w=1000&auto=format&fit=crop"],
  }));

  try {
    console.log("Adding 15 interior products...");
    for (const p of interiorProducts) {
      await db.insert(products).values(p);
    }

    console.log("Adding 15 plywood products...");
    for (const p of plywoodProducts) {
      await db.insert(products).values(p);
    }

    console.log("✅ Database seeded with pagination test data!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

seedPagination();
