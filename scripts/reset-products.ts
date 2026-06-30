
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

async function main() {
  console.log("Deleting all products...");
  await db.delete(products);
  console.log("All products deleted.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
