import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Payment Status Polling Endpoint
 * 
 * The frontend polls this endpoint to check if a QRIS payment has been completed.
 * The order status gets updated by the DOKU webhook notification endpoint.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json(
        { error: "Missing orderId parameter" },
        { status: 400 }
      );
    }

    // Find order by paymentToken (which stores the partnerReferenceNo/order_id)
    // Also verify the order belongs to the current user
    const order = await db
      .select({
        id: orders.id,
        status: orders.status,
        paymentToken: orders.paymentToken,
        totalAmount: orders.totalAmount,
        updatedAt: orders.updatedAt,
      })
      .from(orders)
      .where(
        and(
          eq(orders.paymentToken, orderId),
          eq(orders.userId, session.user.id)
        )
      )
      .limit(1);

    if (order.length === 0) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: order[0].status,
      orderId: order[0].id,
      updatedAt: order[0].updatedAt,
    });
  } catch (error) {
    console.error("Error checking payment status:", error);
    return NextResponse.json(
      { error: "Failed to check payment status" },
      { status: 500 }
    );
  }
}
