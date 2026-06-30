import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { galleryImages } from "@/lib/db/schema";
import { desc, sql } from "drizzle-orm";
import { auth } from "@/auth";

// GET /api/gallery
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const offset = (page - 1) * limit;

    const images = await db
      .select()
      .from(galleryImages)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(galleryImages.createdAt));

    // Get total count for pagination
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(galleryImages);
    const total = Number(totalResult[0].count);

    return NextResponse.json({
      data: images,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching gallery images:", error);
    return NextResponse.json(
      { error: "Failed to fetch gallery images" },
      { status: 500 }
    );
  }
}

// POST /api/gallery
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    // Check if user is admin
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { imageUrl, description } = body;

    if (!imageUrl) {
      return NextResponse.json({ error: "Image URL is required" }, { status: 400 });
    }

    const [newImage] = await db
      .insert(galleryImages)
      .values({
        imageUrl,
        description,
      })
      .returning();

    return NextResponse.json(newImage, { status: 201 });
  } catch (error) {
    console.error("Error creating gallery image:", error);
    return NextResponse.json(
      { error: "Failed to create gallery image" },
      { status: 500 }
    );
  }
}
