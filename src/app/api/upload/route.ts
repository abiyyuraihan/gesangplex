
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { r2 } from "@/lib/r2";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { filename, contentType } = await request.json();
    console.log("Generating signed URL for:", filename, contentType);

    const uniqueFilename = `${Date.now()}-${filename.replace(/\s+/g, '-')}`;
    
    const signedUrl = await getSignedUrl(
      r2,
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: uniqueFilename,
        ContentType: contentType,
        ACL: 'public-read', // Or handle access via Worker if private
      }),
      { expiresIn: 3600 }
    );

    const publicUrl = `${process.env.NEXT_PUBLIC_R2_DEV_URL}/${uniqueFilename}`; // Using public URL for access

    console.log("Generated Signed URL:", signedUrl);
    console.log("Generated Public URL:", publicUrl);

    return NextResponse.json({ 
      uploadUrl: signedUrl, 
      publicUrl 
    });
  } catch (error) {
    console.error("Error generating signed URL:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const uniqueFilename = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    console.log("Proxy uploading:", uniqueFilename, file.size);

    await r2.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: uniqueFilename,
        Body: buffer,
        ContentType: file.type,
      })
    );

    const publicUrl = `/api/media/${uniqueFilename}`;

    return NextResponse.json({ publicUrl });
  } catch (error) {
    console.error("Proxy upload error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
