import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock environment variables
vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost:5432/test");
vi.stubEnv("GOOGLE_CLIENT_ID", "test-client-id");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
vi.stubEnv("AUTH_SECRET", "test-auth-secret");
vi.stubEnv("BITESHIP_API_KEY", "test-biteship-key");
vi.stubEnv("MIDTRANS_SERVER_KEY", "test-midtrans-server-key");
vi.stubEnv("MIDTRANS_CLIENT_KEY", "test-midtrans-client-key");
