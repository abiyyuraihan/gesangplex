
import { NextRequest, NextResponse } from "next/server";
import { r2 } from "@/lib/r2";
import { GetObjectCommand } from "@aws-sdk/client-s3";

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ filename: string }> }
) {
  try {
    const params = await props.params;
    const filename = params.filename;

    if (!filename) {
      return new NextResponse("Filename is required", { status: 400 });
    }

    try {
      const file = await r2.send(
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: filename,
        })
      );

      if (!file.Body) {
        return new NextResponse("File not found", { status: 404 });
      }

      // Convert the Body to a format NextResponse accepts (Web Stream)
      const stream = file.Body.transformToWebStream();

      return new NextResponse(stream, {
        headers: {
          "Content-Type": file.ContentType || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch (r2Error) {
        console.error("R2 fetch error:", r2Error);
        return new NextResponse("File not found", { status: 404 });
    }

  } catch (error) {
    console.error("Error serving media:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
