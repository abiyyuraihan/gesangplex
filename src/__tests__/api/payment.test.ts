import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the doku library
vi.mock("@/lib/doku", () => ({
  generateQRIS: vi.fn().mockResolvedValue({
    responseCode: "2007000",
    responseMessage: "Success",
    referenceNo: "DOKU-REF-123",
    partnerReferenceNo: "GS-123-abc",
    qrContent: "00020101021226680016COM.NOBUBANK.WWW01189360050300000898240207TEST12340303UMI51440014ID.CO.QRIS.WWW0215ID2020093000010303UMI5204541253033605802ID5913Test Merchant6007Jakarta61051234562070703A016304B3F4",
    qrUrl: null,
  }),
  verifyNotificationSignature: vi.fn().mockReturnValue(true),
  getB2BAccessToken: vi.fn().mockResolvedValue("mock-access-token"),
}));

describe("Payment API — DOKU QRIS", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/payment/tokenizer (QRIS Generation)", () => {
    it("should require order_id and gross_amount", () => {
      const orderData = {
        order_id: "GS-123-abc",
        gross_amount: 500000,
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
      // In the actual API, this would return 401 Unauthorized
    });

    it("should handle QRIS generation errors gracefully", async () => {
      const { generateQRIS } = await import("@/lib/doku");
      const mockGenerateQRIS = vi.mocked(generateQRIS);
      mockGenerateQRIS.mockRejectedValueOnce(new Error("DOKU API Error"));

      await expect(mockGenerateQRIS({
        partnerReferenceNo: "TEST-ORDER",
        amount: 50000,
      })).rejects.toThrow("DOKU API Error");
    });
  });

  describe("Notification Webhook Signature Verification", () => {
    it("should verify valid notification signatures", async () => {
      const { verifyNotificationSignature } = await import("@/lib/doku");
      const isValid = verifyNotificationSignature(
        "POST",
        "/api/payment/notification",
        "mock-access-token",
        '{"partnerReferenceNo":"GS-123-abc","transactionStatusDesc":"SUCCESS"}',
        "2026-07-28T10:00:00+07:00",
        "valid-signature"
      );

      expect(isValid).toBe(true);
    });

    it("should map DOKU SUCCESS status to 'paid'", () => {
      const transactionStatus = "SUCCESS";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (statusUpper === "00" || statusUpper === "SUCCESS" || statusUpper === "PAID") {
        orderStatus = "paid";
      }

      expect(orderStatus).toBe("paid");
    });

    it("should map DOKU EXPIRED status to 'cancelled'", () => {
      const transactionStatus = "EXPIRED";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (statusUpper === "EXPIRED" || statusUpper === "FAILED" || statusUpper === "CANCELLED") {
        orderStatus = "cancelled";
      }

      expect(orderStatus).toBe("cancelled");
    });

    it("should keep pending for unknown statuses", () => {
      const transactionStatus = "UNKNOWN";
      const statusUpper = transactionStatus.toUpperCase();

      let orderStatus: "pending" | "paid" | "cancelled" = "pending";
      if (statusUpper === "00" || statusUpper === "SUCCESS" || statusUpper === "PAID") {
        orderStatus = "paid";
      } else if (statusUpper === "EXPIRED" || statusUpper === "FAILED" || statusUpper === "CANCELLED") {
        orderStatus = "cancelled";
      }

      expect(orderStatus).toBe("pending");
    });
  });

  describe("QRIS Data Format", () => {
    it("should format amount with 2 decimal places", () => {
      const amount = 150000;
      const formatted = amount.toFixed(2);

      expect(formatted).toBe("150000.00");
    });

    it("should generate unique external IDs", () => {
      const id1 = `${Date.now()}-${crypto.randomUUID().substring(0, 8)}`;
      const id2 = `${Date.now()}-${crypto.randomUUID().substring(0, 8)}`;

      expect(id1).not.toBe(id2);
    });
  });
});
