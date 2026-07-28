import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock environment variables
vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost:5432/test");
vi.stubEnv("GOOGLE_CLIENT_ID", "test-client-id");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
vi.stubEnv("AUTH_SECRET", "test-auth-secret");
vi.stubEnv("BITESHIP_API_KEY", "test-biteship-key");
vi.stubEnv("DOKU_CLIENT_ID", "test-doku-client-id");
vi.stubEnv("DOKU_SECRET_KEY", "test-doku-secret-key");
vi.stubEnv("DOKU_PRIVATE_KEY", "test-doku-private-key");
vi.stubEnv("DOKU_MERCHANT_ID", "test-doku-merchant-id");
vi.stubEnv("DOKU_IS_PRODUCTION", "false");
