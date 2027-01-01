import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import healthRoutes from "./routes/health.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import itemsRoutes from "./routes/items.js";
import openingRoutes from "./routes/opening.js";
import purchasesRoutes from "./routes/purchases.js";
import salesRoutes from "./routes/sales.js";
import movementsRoutes from "./routes/movements.js";
import alertsRoutes from "./routes/alerts.js";
import reportsRoutes from "./routes/reports.js";
import settingsRoutes from "./routes/settings.js";
import auditRoutes from "./routes/audit.js";
import publicRoutes from "./routes/public.js";

export function createApp() {
  const app = express();

  if (env.trustProxy > 0) {
    app.set("trust proxy", env.trustProxy);
  }

  app.disable("x-powered-by");
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true);
        if (env.allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error("Origin not allowed by CORS policy."));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-CSRF-Token", "Idempotency-Key"],
    }),
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: false, limit: "2mb" }));
  app.use(cookieParser(env.cookieSecret));

  // Public minimal health & catalogue routes
  app.use("/api/v1/health", healthRoutes);
  app.use("/api/v1/public", publicRoutes);

  // Authenticated private admin routes
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/dashboard", dashboardRoutes);
  app.use("/api/v1/items", itemsRoutes);
  app.use("/api/v1/opening", openingRoutes);
  app.use("/api/v1/purchases", purchasesRoutes);
  app.use("/api/v1/sales", salesRoutes);
  app.use("/api/v1", movementsRoutes);
  app.use("/api/v1/alerts", alertsRoutes);
  app.use("/api/v1/reports", reportsRoutes);
  app.use("/api/v1/settings", settingsRoutes);
  app.use("/api/v1/audit", auditRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
