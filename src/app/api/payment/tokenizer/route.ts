import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import midtransClient from "midtrans-client";

interface TokenizerRequestBody {
  order_id: string;
  gross_amount: number;
  customer_details?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  };
  item_details?: Array<{
    id: string;
    price: number;
    quantity: number;
    name: string;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: TokenizerRequestBody = await request.json();
    const { order_id, gross_amount, customer_details, item_details } = body;

    if (!order_id || !gross_amount) {
      return NextResponse.json(
        { error: "Missing required fields: order_id, gross_amount" },
        { status: 400 }
      );
    }

    const snap = new midtransClient.Snap({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
      serverKey: process.env.MIDTRANS_SERVER_KEY!,
      clientKey: process.env.MIDTRANS_CLIENT_KEY!,
    });

    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    const transactionDetails = {
      transaction_details: {
        order_id,
        gross_amount: Math.round(gross_amount),
      },
      customer_details: customer_details || {
        first_name: session.user.name?.split(" ")[0] || "Customer",
        last_name: session.user.name?.split(" ").slice(1).join(" ") || "",
        email: session.user.email || "",
      },
      item_details: item_details || [
        {
          id: order_id,
          price: Math.round(gross_amount),
          quantity: 1,
          name: `Order #${order_id}`,
        },
      ],
      callbacks: {
        finish: `${baseUrl}/orders`,
      },
    };

    const transaction = await snap.createTransaction(transactionDetails);

    return NextResponse.json({
      success: true,
      token: transaction.token,
      redirect_url: transaction.redirect_url,
    });
  } catch (error) {
    console.error("Error creating payment token:", error);
    return NextResponse.json(
      { error: "Failed to create payment token" },
      { status: 500 }
    );
  }
}
