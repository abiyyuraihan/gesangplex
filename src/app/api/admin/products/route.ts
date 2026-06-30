import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    
    const { name, category, description, images, video, basePrice, thickness, isActive, sizeVariants, modelVariants } = body;

    if (!name || !category || !basePrice) {
      return NextResponse.json(
        { error: "Missing required fields: name, category, basePrice" },
        { status: 400 }
      );
    }

    // Note: In production, you would upload images to Cloudflare R2 first
    // and then save the URLs here. For now, we accept image URLs directly.
    
    const [newProduct] = await db.insert(products).values({
      name,
      category,
      description: description || null,
      images: images || [],
      video: video || null,
      basePrice: String(basePrice),
      thickness: thickness || null,
      isActive: isActive ?? true,
      sizeVariants: sizeVariants || [],
      modelVariants: modelVariants || [],
    }).returning();

    return NextResponse.json({ product: newProduct }, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();
    
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const allProducts = await db.query.products.findMany({
      with: {
        variants: true,
      },
      orderBy: (products, { desc }) => [desc(products.createdAt)],
    });

    return NextResponse.json({ products: allProducts });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
