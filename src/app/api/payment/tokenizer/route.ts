import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createCheckout } from "@/lib/doku";

interface CheckoutRequestBody {
  order_id: string;
  gross_amount: number;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: CheckoutRequestBody = await request.json();
    const { order_id, gross_amount } = body;

    if (!order_id || !gross_amount) {
      return NextResponse.json(
        { error: "Missing required fields: order_id, gross_amount" },
        { status: 400 }
      );
    }

    // Get the base URL for callback
    const protocol = request.headers.get("x-forwarded-proto") || "http";
    const host = request.headers.get("host") || "localhost:3000";
    const callbackUrl = `${protocol}://${host}/orders`;

    // Create DOKU Checkout session
    const result = await createCheckout({
      invoiceNumber: order_id,
      amount: gross_amount,
      callbackUrl,
      paymentDueDate: 30,
    });

    return NextResponse.json({
      success: true,
      paymentUrl: result.response.payment.url,
      tokenId: result.response.payment.token_id,
      expiredDate: result.response.payment.expired_date,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating DOKU checkout:", errorMessage, error);
    return NextResponse.json(
      { error: "Failed to create payment", details: errorMessage },
      { status: 500 }
    );
  }
}
