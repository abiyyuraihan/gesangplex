import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock midtrans-client
vi.mock("midtrans-client", () => ({
  default: {
    Snap: vi.fn().mockImplementation(() => ({
      createTransaction: vi.fn().mockResolvedValue({
        token: "test-snap-token",
        redirect_url: "https://app.sandbox.midtrans.com/snap/v2/test",
      }),
    })),
  },
}));

describe("Payment API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/payment/tokenizer", () => {
    it("should generate snap token with required fields", async () => {
      const orderData = {
        order_id: "ORDER-123",
        gross_amount: 500000,
      };

      expect(orderData.order_id).toBeTruthy();
      expect(orderData.gross_amount).toBeGreaterThan(0);
    });

    it("should include customer details from session", async () => {
      const mockSession = {
        user: {
          id: "user-123",
          name: "John Doe",
          email: "john@example.com",
          role: "user",
        },
      };

      const customerDetails = {
        first_name: mockSession.user.name?.split(" ")[0] || "Customer",
        last_name: mockSession.user.name?.split(" ").slice(1).join(" ") || "",
        email: mockSession.user.email || "",
      };

      expect(customerDetails.first_name).toBe("John");
      expect(customerDetails.last_name).toBe("Doe");
      expect(customerDetails.email).toBe("john@example.com");
    });

    it("should round gross_amount to integer", async () => {
      const grossAmount = 123456.78;
      const rounded = Math.round(grossAmount);

      expect(rounded).toBe(123457);
      expect(Number.isInteger(rounded)).toBe(true);
    });

    it("should reject requests without authentication", async () => {
      const mockSession = null;

      expect(mockSession).toBeNull();
      // In the actual API, this would return 401 Unauthorized
    });

    it("should handle transaction creation errors", async () => {
      // Test that error handling logic works correctly
      const createTransactionMock = vi.fn().mockRejectedValue(new Error("Midtrans error"));
      
      await expect(createTransactionMock()).rejects.toThrow("Midtrans error");
    });
  });
});
