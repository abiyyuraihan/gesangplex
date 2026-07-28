import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyNotificationSignature } from "@/lib/doku";

/**
 * DOKU Payment Notification Webhook
 *
 * DOKU sends a POST request to this endpoint when a payment status changes.
 * We verify the signature and update the order status accordingly.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const body = JSON.parse(rawBody);

    // Extract DOKU headers for signature verification
    const clientId = request.headers.get("client-id") || "";
    const requestId = request.headers.get("request-id") || "";
    const requestTimestamp = request.headers.get("request-timestamp") || "";
    const signature = request.headers.get("signature") || "";

    // Verify the notification signature
    const isValid = verifyNotificationSignature(
      clientId,
      requestId,
      requestTimestamp,
      "/api/payment/notification",
      rawBody,
      signature
    );

    if (!isValid) {
      console.error("Invalid DOKU notification signature");
      return NextResponse.json(
        { error: "Unauthorized. Invalid Signature." },
        { status: 401 }
      );
    }

    // Extract payment details from the notification
    const invoiceNumber =
      body.order?.invoice_number || body.transaction?.original_request_id;
    const transactionStatus =
      body.transaction?.status || body.service?.status;

    console.log("DOKU Payment Notification:", {
      invoiceNumber,
      transactionStatus,
      body: JSON.stringify(body).substring(0, 500),
    });

    if (!invoiceNumber) {
      return NextResponse.json(
        { error: "Missing invoice_number" },
        { status: 400 }
      );
    }

    // Map DOKU transaction status to our order status
    let orderStatus: "pending" | "paid" | "cancelled" = "pending";
    const statusUpper = (transactionStatus || "").toUpperCase();

    if (statusUpper === "SUCCESS" || statusUpper === "PAID") {
      orderStatus = "paid";
    } else if (
      statusUpper === "EXPIRED" ||
      statusUpper === "FAILED" ||
      statusUpper === "CANCELLED" ||
      statusUpper === "VOIDED"
    ) {
      orderStatus = "cancelled";
    }

    // Find the order by matching the invoice number stored in paymentToken
    const existingOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.paymentToken, invoiceNumber))
      .limit(1);

    if (existingOrders.length === 0) {
      console.warn("Order not found for invoiceNumber:", invoiceNumber);
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    // Update order status
    await db
      .update(orders)
      .set({
        status: orderStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.paymentToken, invoiceNumber));

    console.log(
      `Order ${invoiceNumber} updated to status: ${orderStatus}`
    );

    return NextResponse.json({ message: "OK" });
  } catch (error) {
    console.error("Error processing DOKU notification:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
