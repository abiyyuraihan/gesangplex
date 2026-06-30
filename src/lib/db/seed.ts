
import { config } from "dotenv";
config({ path: ".env.local" });
import { db } from "./index";
import { products, productVariants, roleEnum, categoryEnum } from "./schema";

const SEED_PRODUCTS = [
  {
    name: "Golden Teak Plywood",
    category: "plywood" as const,
    basePrice: "450000.00",
    description: "Premium A-grade Teak plywood with rich golden hues. Perfect for high-end furniture and visible interior paneling. Moisture resistant and sustainably sourced.",
    thickness: "18mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1543445831-29177a1926f2?q=80&w=1000&auto=format&fit=crop"],
  },
  {
    name: "Matte Black HPL",
    category: "interior" as const,
    basePrice: "285000.00",
    description: "Ultra-matte fingerprint-resistant High Pressure Laminate. Ideal for modern kitchen cabinetry and sophisticated office desks.",
    thickness: "1mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1618219944342-824e40a13285?q=80&w=1000&auto=format&fit=crop"],
  },
  {
    name: "Industrial Concrete Sheet",
    category: "interior" as const,
    basePrice: "320000.00",
    description: "Flexible textured sheet mimicking raw concrete. detailed industrial aesthetic without the weight.",
    thickness: "3mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1518640165980-d3e0e2aa6c1e?q=80&w=1000&auto=format&fit=crop"],
  },
  {
    name: "Russian Birch Plywood",
    category: "plywood" as const,
    basePrice: "650000.00",
    description: "Multi-ply birch with void-free core. Exceptional strength and pale, uniform grain. The gold standard for structural furniture.",
    thickness: "18mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=1000&auto=format&fit=crop"],
  },
  {
    name: "Walnut Veneer MDF",
    category: "plywood" as const,
    basePrice: "380000.00",
    description: "Real walnut wood veneer bonded to high-density fiberboard. Luxurious dark tones with consistent stability.",
    thickness: "15mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1588014627052-16e507b94997?q=80&w=1000&auto=format&fit=crop"],
  },
  {
    name: "Brushed Brass Laminate",
    category: "interior" as const,
    basePrice: "550000.00",
    description: "Metallic laminate with a subtle brushed texture. Adds a touch of industrial luxury to any surface.",
    thickness: "0.8mm",
    isActive: true,
    images: ["https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1000&auto=format&fit=crop"],
  }
];

async function main() {
  console.log("🌱 Seeding database...");

  try {
    for (const product of SEED_PRODUCTS) {
      await db.insert(products).values(product);
    }
    console.log("✅ Database seeded successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

main();
