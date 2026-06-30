import { describe, it, expect } from "vitest";
import * as schema from "@/lib/db/schema";

describe("Database Schema", () => {
  describe("Enums", () => {
    it("should export roleEnum with correct values", () => {
      expect(schema.roleEnum.enumValues).toContain("admin");
      expect(schema.roleEnum.enumValues).toContain("user");
      expect(schema.roleEnum.enumValues).toHaveLength(2);
    });

    it("should export categoryEnum with correct values", () => {
      expect(schema.categoryEnum.enumValues).toContain("plywood");
      expect(schema.categoryEnum.enumValues).toContain("interior");
      expect(schema.categoryEnum.enumValues).toHaveLength(2);
    });

    it("should export orderStatusEnum with all status values", () => {
      const expectedStatuses = [
        "pending",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];
      expectedStatuses.forEach((status) => {
        expect(schema.orderStatusEnum.enumValues).toContain(status);
      });
      expect(schema.orderStatusEnum.enumValues).toHaveLength(6);
    });
  });

  describe("Auth Tables", () => {
    it("should export users table", () => {
      expect(schema.users).toBeDefined();
    });

    it("should export accounts table", () => {
      expect(schema.accounts).toBeDefined();
    });

    it("should export sessions table", () => {
      expect(schema.sessions).toBeDefined();
    });

    it("should export verificationTokens table", () => {
      expect(schema.verificationTokens).toBeDefined();
    });
  });

  describe("Business Tables", () => {
    it("should export products table", () => {
      expect(schema.products).toBeDefined();
    });

    it("should export productVariants table", () => {
      expect(schema.productVariants).toBeDefined();
    });

    it("should export orders table", () => {
      expect(schema.orders).toBeDefined();
    });

    it("should export orderItems table", () => {
      expect(schema.orderItems).toBeDefined();
    });
  });

  describe("Relations", () => {
    it("should export usersRelations", () => {
      expect(schema.usersRelations).toBeDefined();
    });

    it("should export productsRelations", () => {
      expect(schema.productsRelations).toBeDefined();
    });

    it("should export ordersRelations", () => {
      expect(schema.ordersRelations).toBeDefined();
    });

    it("should export orderItemsRelations", () => {
      expect(schema.orderItemsRelations).toBeDefined();
    });
  });
});
