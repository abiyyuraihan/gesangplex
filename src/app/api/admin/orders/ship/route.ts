import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { orders } from "@/lib/db/schema";

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    // Fetch the order with items
    const order = await db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: {
        user: true,
        items: {
          with: {
            product: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Parse courier info
    // New format: "jne:reg:JNE - Reguler" or Legacy: "JNE - Reguler"
    const courierServiceStr = order.courierService || "jne:reg:JNE - REG";
    let courierCompany = "jne";
    let courierType = "reg";

    if (courierServiceStr.includes(":")) {
      // New format: "code:serviceCode:Name - ServiceName"
      const parts = courierServiceStr.split(":");
      courierCompany = parts[0].trim().toLowerCase();
      courierType = parts[1].trim().toLowerCase();
    } else {
      // Legacy format: "JNE - Reguler"
      const courierParts = courierServiceStr.split(" - ");
      courierCompany = courierParts[0]?.trim().toLowerCase() || "jne";
      courierType = courierParts[1]?.trim().toLowerCase() || "reg";

      // Map human readable courier names to Biteship codes
      const courierNameToCode: Record<string, string> = {
        "jne": "jne",
        "j&t express": "jnt",
        "j&t": "jnt",
        "jnt": "jnt",
        "sicepat": "sicepat",
        "sicepat ekspres": "sicepat",
        "ninja express": "ninja",
        "ninja": "ninja",
        "anteraja": "anteraja",
        "pos indonesia": "pos",
        "lion parcel": "lion",
        "tiki": "tiki",
        "wahana": "wahana",
        "rpx": "rpx",
        "idx": "idx",
      };
      courierCompany = courierNameToCode[courierCompany] || courierCompany;

      // Map human readable service names to Biteship codes
      if (courierType.includes("reguler") || courierType === "reg") {
        if (courierCompany === "jnt") courierType = "ez";
        else if (courierCompany === "ninja") courierType = "standard";
        else courierType = "reg";
      } else if (courierType.includes("yakin esok") || courierType === "yes") {
        courierType = "yes";
      } else if (courierType.includes("ekonomis") || courierType === "oke") {
        courierType = "oke";
      }
    }

    // Get destination postal code — always use postal code (works across test/live)
    let destinationPostalCode = 16436;
    const areaId = order.shippingAreaId || "";
    if (areaId && !areaId.startsWith("ID")) {
      // It's already a postal code
      destinationPostalCode = parseInt(areaId) || 16436;
    }

    console.log("Ship order debug:", {
      courierCompany,
      courierType,
      destinationPostalCode,
      shippingAreaId: order.shippingAreaId,
      courierService: order.courierService,
    });

    // Build Biteship order payload
    const biteshipPayload = {
      shipper_contact_name: "GesanGplex Store",
      shipper_contact_phone: process.env.STORE_PHONE || "08123456789",
      shipper_contact_email: process.env.STORE_EMAIL || "store@gesangplex.com",
      shipper_organization: "GesanGplex",

      origin_contact_name: "GesanGplex Store",
      origin_contact_phone: process.env.STORE_PHONE || "08123456789",
      origin_address: process.env.STORE_ADDRESS || "Jl. Store Address, Cipayung, Depok",
      origin_postal_code: parseInt(process.env.NEXT_PUBLIC_STORE_POSTAL_CODE || "16436"),
      origin_note: "GesanGplex Warehouse",

      destination_contact_name: order.recipientName,
      destination_contact_phone: order.user?.name || "Customer",
      destination_address: order.shippingAddress,
      destination_postal_code: destinationPostalCode,
      destination_note: "",

      courier_company: courierCompany,
      courier_type: courierType,
      delivery_type: "later",
      delivery_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
      delivery_time: "14:00",

      items: order.items.map((item) => ({
        name: item.product.name,
        description: item.product.name,
        value: Math.round(Number(item.product.basePrice)),
        quantity: item.quantity,
        weight: 1000, // 1kg default
        length: 10,
        width: 10,
        height: 5,
      })),
    };

    // Create order in Biteship
    const biteshipRes = await fetch(`${BITESHIP_BASE_URL}/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.BITESHIP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(biteshipPayload),
    });

    const biteshipData = await biteshipRes.json();

    if (!biteshipRes.ok) {
      console.error("Biteship order error:", biteshipData);
      return NextResponse.json(
        { error: biteshipData.error || "Failed to create shipment in Biteship" },
        { status: biteshipRes.status }
      );
    }

    // Extract waybill from Biteship response
    const waybill =
      biteshipData.courier?.waybill_id ||
      biteshipData.courier?.tracking_id ||
      biteshipData.id ||
      "";

    // Update order in DB with waybill and status
    const [updatedOrder] = await db
      .update(orders)
      .set({
        status: "shipped",
        waybill: waybill,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId))
      .returning();

    // Fetch complete order
    const completeOrder = await db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: {
        user: true,
        items: {
          with: {
            product: true,
          },
        },
      },
    });

    return NextResponse.json({
      order: completeOrder,
      waybill,
      biteship_order_id: biteshipData.id,
    });
  } catch (error) {
    console.error("Error creating shipment:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
