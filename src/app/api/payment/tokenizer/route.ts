import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateQRIS } from "@/lib/doku";

interface QRISRequestBody {
  order_id: string;
  gross_amount: number;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: QRISRequestBody = await request.json();
    const { order_id, gross_amount } = body;

    if (!order_id || !gross_amount) {
      return NextResponse.json(
        { error: "Missing required fields: order_id, gross_amount" },
        { status: 400 }
      );
    }

    const amount = Math.round(gross_amount);

    // Generate QRIS via DOKU
    const qrisResult = await generateQRIS({
      partnerReferenceNo: order_id,
      amount,
      validityPeriod: 30, // 30 minutes
    });

    // Calculate expiry time
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    return NextResponse.json({
      success: true,
      qrContent: qrisResult.qrContent,
      qrUrl: qrisResult.qrUrl || null,
      referenceNo: qrisResult.referenceNo,
      partnerReferenceNo: qrisResult.partnerReferenceNo,
      expiresAt,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error generating QRIS:", errorMessage, error);
    return NextResponse.json(
      { error: "Failed to generate QRIS payment code", details: errorMessage },
      { status: 500 }
    );
  }
}
