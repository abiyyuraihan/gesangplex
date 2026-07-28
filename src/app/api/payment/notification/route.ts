import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyNotificationSignature } from "@/lib/doku";

/**
 * DOKU Payment Notification Webhook
 * 
 * DOKU sends a POST request to this endpoint when a QRIS payment is completed.
 * We verify the signature and update the order status accordingly.
 */
export async function POST(request: NextRequest) {
  try {
    // Read the raw body for signature verification
    const rawBody = await request.text();
    const body = JSON.parse(rawBody);

    // Extract DOKU headers
    const timestamp = request.headers.get("x-timestamp") || "";
    const signature = request.headers.get("x-signature") || "";
    const authorization = request.headers.get("authorization") || "";

    // Extract access token from Authorization header
    const accessToken = authorization.replace("Bearer ", "");

    // Verify the notification signature
    const endpointUrl = "/api/payment/notification";
    const isValid = verifyNotificationSignature(
      "POST",
      endpointUrl,
      accessToken,
      rawBody,
      timestamp,
      signature
    );

    if (!isValid) {
      console.error("Invalid DOKU notification signature");
      return NextResponse.json(
        {
          responseCode: "4017300",
          responseMessage: "Unauthorized. Invalid Signature.",
        },
        { status: 401 }
      );
    }

    // Extract payment details from the notification body
    const partnerReferenceNo = body.originalPartnerReferenceNo || body.partnerReferenceNo;
    const transactionStatus = body.latestTransactionStatus || body.transactionStatusDesc;
    const amount = body.amount?.value;

    console.log("DOKU Payment Notification:", {
      partnerReferenceNo,
      transactionStatus,
      amount,
    });

    if (!partnerReferenceNo) {
      return NextResponse.json(
        {
          responseCode: "4007300",
          responseMessage: "Bad Request. Missing partnerReferenceNo.",
        },
        { status: 400 }
      );
    }

    // Map DOKU transaction status to our order status
    let orderStatus: "pending" | "paid" | "cancelled" = "pending";
    const statusUpper = (transactionStatus || "").toUpperCase();

    if (statusUpper === "00" || statusUpper === "SUCCESS" || statusUpper === "PAID") {
      orderStatus = "paid";
    } else if (statusUpper === "EXPIRED" || statusUpper === "FAILED" || statusUpper === "CANCELLED") {
      orderStatus = "cancelled";
    }

    // Find the order by matching the partnerReferenceNo stored in paymentToken
    // We stored the order_id as the partnerReferenceNo during QRIS generation
    const existingOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.paymentToken, partnerReferenceNo))
      .limit(1);

    if (existingOrders.length === 0) {
      console.warn("Order not found for partnerReferenceNo:", partnerReferenceNo);
      return NextResponse.json({
        responseCode: "4047300",
        responseMessage: "Transaction Not Found.",
      }, { status: 404 });
    }

    // Update order status
    await db
      .update(orders)
      .set({
        status: orderStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.paymentToken, partnerReferenceNo));

    console.log(`Order ${partnerReferenceNo} updated to status: ${orderStatus}`);

    // Return success response in DOKU expected format
    return NextResponse.json({
      responseCode: "2007300",
      responseMessage: "Success",
    });
  } catch (error) {
    console.error("Error processing DOKU notification:", error);
    return NextResponse.json(
      {
        responseCode: "5007300",
        responseMessage: "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
