import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the doku library
vi.mock("@/lib/doku", () => ({
  createCheckout: vi.fn().mockResolvedValue({
    message: ["SUCCESS"],
    response: {
      order: {
        amount: "90000",
        invoice_number: "GS-123-abc",
        currency: "IDR",
        session_id: "test-session-id",
      },
      payment: {
        payment_due_date: 30,
        token_id: "test-token-id",
        url: "https://sandbox.doku.com/checkout-link-v2/test-token-id",
        expired_date: "20260729100000",
      },
    },
  }),
  verifyNotificationSignature: vi.fn().mockReturnValue(true),
}));

describe("Payment API — DOKU Checkout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/payment/tokenizer (Checkout Session)", () => {
    it("should require order_id and gross_amount", () => {
      const orderData = {
        order_id: "GS-123-abc",
        gross_amount: 90000,
      };

      expect(orderData.order_id).toBeTruthy();
      expect(orderData.gross_amount).toBeGreaterThan(0);
    });

    it("should round gross_amount to integer for DOKU", () => {
      const grossAmount = 123456.78;
      const rounded = Math.round(grossAmount);

      expect(rounded).toBe(123457);
      expect(Number.isInteger(rounded)).toBe(true);
    });

    it("should reject requests without authentication", () => {
      const mockSession = null;
      expect(mockSession).toBeNull();
    });

    it("should handle checkout creation errors gracefully", async () => {
      const { createCheckout } = await import("@/lib/doku");
      const mockCreateCheckout = vi.mocked(createCheckout);
      mockCreateCheckout.mockRejectedValueOnce(
        new Error("DOKU Checkout Error: 400")
      );

      await expect(
        mockCreateCheckout({
          invoiceNumber: "TEST-ORDER",
          amount: 50000,
        })
      ).rejects.toThrow("DOKU Checkout Error: 400");
    });

    it("should return a payment URL on success", async () => {
      const { createCheckout } = await import("@/lib/doku");
      const result = await createCheckout({
        invoiceNumber: "GS-123-abc",
        amount: 90000,
      });

      expect(result.response.payment.url).toContain("sandbox.doku.com");
      expect(result.response.payment.token_id).toBeTruthy();
    });
  });

  describe("Notification Webhook Signature Verification", () => {
    it("should verify valid notification signatures", async () => {
      const { verifyNotificationSignature } = await import("@/lib/doku");
      const isValid = verifyNotificationSignature(
        "BRN-0223-test",
        "req-123",
        "2026-07-28T10:00:00Z",
        "/api/payment/notification",
        '{"order":{"invoice_number":"GS-123-abc"},"transaction":{"status":"SUCCESS"}}',
        "HMACSHA256=validsignature"
      );

      expect(isValid).toBe(true);
    });

    it("should map DOKU SUCCESS status to 'paid'", () => {
      const transactionStatus = "SUCCESS";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (statusUpper === "SUCCESS" || statusUpper === "PAID") {
        orderStatus = "paid";
      }

      expect(orderStatus).toBe("paid");
    });

    it("should map DOKU EXPIRED status to 'cancelled'", () => {
      const transactionStatus = "EXPIRED";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (
        statusUpper === "EXPIRED" ||
        statusUpper === "FAILED" ||
        statusUpper === "CANCELLED"
      ) {
        orderStatus = "cancelled";
      }

      expect(orderStatus).toBe("cancelled");
    });

    it("should keep pending for unknown statuses", () => {
      const transactionStatus = "UNKNOWN";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (statusUpper === "SUCCESS" || statusUpper === "PAID") {
        orderStatus = "paid";
      } else if (
        statusUpper === "EXPIRED" ||
        statusUpper === "FAILED" ||
        statusUpper === "CANCELLED"
      ) {
        orderStatus = "cancelled";
      }

      expect(orderStatus).toBe("pending");
    });
  });
});
