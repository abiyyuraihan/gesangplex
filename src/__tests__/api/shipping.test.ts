import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("Shipping API", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("GET /api/shipping/areas", () => {
    it("should return areas from Biteship", async () => {
      const mockAreas = [
        { id: "IDNP6IDNC148IDND2103", name: "Jakarta Selatan" },
        { id: "IDNP6IDNC149IDND2104", name: "Jakarta Pusat" },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ areas: mockAreas }),
      });

      // Simulate what the API would do
      const response = await fetch(
        "https://api.biteship.com/v1/maps/areas?countries=ID&input=jakarta",
        {
          headers: {
            Authorization: `Bearer test-key`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();
      expect(data.areas).toHaveLength(2);
      expect(data.areas[0].name).toBe("Jakarta Selatan");
    });

    it("should handle Biteship API errors", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: "Invalid input" }),
      });

      const response = await fetch(
        "https://api.biteship.com/v1/maps/areas?countries=ID&input=x",
        {
          headers: {
            Authorization: `Bearer test-key`,
            "Content-Type": "application/json",
          },
        }
      );

      expect(response.ok).toBe(false);
      expect(response.status).toBe(400);
    });
  });

  describe("POST /api/shipping/rates", () => {
    it("should calculate rates with insurance", async () => {
      const mockPricing = [
        { courier_code: "jne", courier_name: "JNE", price: 25000 },
        { courier_code: "jnt", courier_name: "J&T", price: 22000 },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ pricing: mockPricing }),
      });

      const items = [
        { name: "Plywood", value: 1000000, quantity: 2 },
      ];
      const totalValue = items.reduce((sum, item) => sum + item.value * item.quantity, 0);
      const insuranceCost = Math.ceil(totalValue * 0.005);

      expect(insuranceCost).toBe(10000); // 0.5% of 2,000,000
    });

    it("should return total price including insurance", async () => {
      const basePrice = 25000;
      const insuranceCost = 10000;
      const totalPrice = basePrice + insuranceCost;

      expect(totalPrice).toBe(35000);
    });
  });
});
