import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { orders, orderItems } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userOrders = await db.query.orders.findMany({
      where: eq(orders.userId, session.user.id),
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
      orderBy: [desc(orders.createdAt)],
    });

    return NextResponse.json({ orders: userOrders });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      recipientName,
      shippingAddress,
      shippingAreaId,
      courierService,
      shippingCost,
      insuranceCost,
      totalAmount,
      paymentToken,
      status,
      items: orderItemsList,
    } = body;

    if (!recipientName || !shippingAddress || !totalAmount || !orderItemsList?.length) {
      return NextResponse.json(
        { error: "Missing required order fields" },
        { status: 400 }
      );
    }

    // Create the order
    const [newOrder] = await db
      .insert(orders)
      .values({
        userId: session.user.id,
        recipientName,
        shippingAddress,
        shippingAreaId: shippingAreaId || "",
        courierService: courierService || null,
        shippingCost: shippingCost?.toString() || "0",
        insuranceCost: insuranceCost?.toString() || "0",
        totalAmount: totalAmount.toString(),
        paymentToken: paymentToken || null,
        status: status || "pending",
      })
      .returning();

    // Create order items
    if (orderItemsList.length > 0) {
      await db.insert(orderItems).values(
        orderItemsList.map((item: { productId: string; quantity: number; customConfiguration?: Record<string, unknown> }) => ({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          customConfiguration: item.customConfiguration || null,
        }))
      );
    }

    // Fetch the complete order with items
    const completeOrder = await db.query.orders.findFirst({
      where: eq(orders.id, newOrder.id),
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
    });

    return NextResponse.json({ order: completeOrder }, { status: 201 });
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
