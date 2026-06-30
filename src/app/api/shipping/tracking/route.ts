import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const waybill = searchParams.get("waybill");
    const courier = searchParams.get("courier");

    if (!waybill) {
      return NextResponse.json(
        { error: "Missing required param: waybill" },
        { status: 400 }
      );
    }

    const headers = {
      Authorization: `Bearer ${process.env.BITESHIP_API_KEY}`,
      "Content-Type": "application/json",
    };

    let trackingResult = null;

    // Try 1: Internal tracking (for Biteship order IDs)
    const trackRes = await fetch(
      `${BITESHIP_BASE_URL}/trackings/${waybill}`,
      { headers }
    );

    if (trackRes.ok) {
      trackingResult = await trackRes.json();
    } else {
      // Try 2: Public tracking with courier code
      if (courier) {
        const courierCode = courier.toLowerCase().split(":")[0].split(" ")[0];
        const pubRes = await fetch(
          `${BITESHIP_BASE_URL}/trackings/${waybill}/couriers/${courierCode}`,
          { headers }
        );
        if (pubRes.ok) {
          trackingResult = await pubRes.json();
        }
      }

      // Try 3: Biteship order details (test mode fallback)
      if (!trackingResult) {
        const orderRes = await fetch(
          `${BITESHIP_BASE_URL}/orders/${waybill}`,
          { headers }
        );

        if (orderRes.ok) {
          const orderData = await orderRes.json();

          // Build tracking-like response from order data
          trackingResult = {
            success: true,
            status: orderData.status || "unknown",
            courier: {
              company: orderData.courier?.company || "",
              name: orderData.courier?.name || null,
              phone: orderData.courier?.phone || null,
              type: orderData.courier?.type || "",
              waybill_id: orderData.courier?.waybill_id || null,
              tracking_id: orderData.courier?.tracking_id || null,
            },
            origin: {
              contact_name: orderData.origin?.contact_name || "",
              address: orderData.origin?.address || "",
            },
            destination: {
              contact_name: orderData.destination?.contact_name || "",
              address: orderData.destination?.address || "",
            },
            history: orderData.courier?.history || [],
          };
        }
      }
    }

    if (!trackingResult) {
      return NextResponse.json(
        { error: "Unable to retrieve tracking information" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      courier: trackingResult.courier || {},
      origin: trackingResult.origin || {},
      destination: trackingResult.destination || {},
      history: trackingResult.history || [],
      status: trackingResult.status || "unknown",
      link: trackingResult.courier?.link || null,
    });
  } catch (error) {
    console.error("Error fetching tracking:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
