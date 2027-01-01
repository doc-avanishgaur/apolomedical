import "dotenv/config";
import path from "node:path";
import crypto from "node:crypto";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/bloom_pharmacy?replicaSet=rs0"),
  TEST_MONGODB_URI: z
    .string()
    .optional()
    .default("mongodb://127.0.0.1:27017/bloom_pharmacy_test?replicaSet=rs0"),
  COOKIE_SECRET: z.string().optional(),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:3000,http://localhost:3001"),
  UPLOAD_DIR: z.string().default("./private_uploads"),
  MAX_UPLOAD_MB: z.coerce.number().min(1).max(20).default(8),
  OCR_PROVIDER: z.enum(["tesseract", "vision"]).default("tesseract"),
  OPTIONAL_VISION_APPROVED: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  OPTIONAL_VISION_URL: z.string().optional().default(""),
  OPTIONAL_VISION_API_KEY: z.string().optional().default(""),
  DEFAULT_STORE_NAME: z.string().default("A-Polo Pharmacy"),
  DEFAULT_STORE_STATE: z.string().default("Uttar Pradesh"),
});

export function loadEnv(overrides = {}) {
  const parsed = envSchema.safeParse({ ...process.env, ...overrides });
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  const raw = parsed.data;
  if (raw.NODE_ENV === "production" && (!raw.COOKIE_SECRET || raw.COOKIE_SECRET.length < 32)) {
    throw new Error(
      "COOKIE_SECRET must be set to at least 32 characters in production.",
    );
  }
  const cookieSecret =
    raw.COOKIE_SECRET && raw.COOKIE_SECRET.length >= 16
      ? raw.COOKIE_SECRET
      : crypto.randomBytes(32).toString("hex");

  const allowedOrigins = raw.CORS_ORIGINS.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const cookieSecure = raw.COOKIE_SAMESITE === "none" ? true : (raw.COOKIE_SECURE ?? raw.NODE_ENV === "production");

  return {
    nodeEnv: raw.NODE_ENV,
    isProd: raw.NODE_ENV === "production",
    isTest: raw.NODE_ENV === "test",
    port: raw.PORT,
    mongoUri: raw.NODE_ENV === "test" ? raw.TEST_MONGODB_URI : raw.MONGODB_URI,
    testMongoUri: raw.TEST_MONGODB_URI,
    cookieSecret,
    cookieSecure,
    cookieSameSite: raw.COOKIE_SAMESITE,
    trustProxy: raw.TRUST_PROXY,
    sessionTtlMs: raw.SESSION_TTL_HOURS * 60 * 60 * 1000,
    allowedOrigins,
    uploadDir: path.resolve(raw.UPLOAD_DIR),
    maxUploadBytes: Math.round(raw.MAX_UPLOAD_MB * 1024 * 1024),
    ocrProvider: raw.OCR_PROVIDER,
    optionalVisionApproved: raw.OPTIONAL_VISION_APPROVED ?? false,
    optionalVisionUrl: raw.OPTIONAL_VISION_URL,
    optionalVisionApiKey: raw.OPTIONAL_VISION_API_KEY,
    defaultStoreName: raw.DEFAULT_STORE_NAME,
    defaultStoreState: raw.DEFAULT_STORE_STATE,
  };
}

export const env = loadEnv();
