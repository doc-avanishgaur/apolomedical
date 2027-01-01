import { AppError } from "../utils/errors.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "API endpoint not found." },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
  }

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: {
        code: "FILE_TOO_LARGE",
        message: `Uploaded file exceeds the ${Math.round(env.maxUploadBytes / (1024 * 1024))} MB limit.`,
      },
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: {
        code: "DUPLICATE_KEY",
        message: "A record with this unique value already exists.",
      },
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({
      error: {
        code: "INVALID_ID",
        message: "Invalid identifier format.",
      },
    });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: err.message,
      },
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "Malformed JSON payload." },
    });
  }

  logger.error("Unhandled server error", {
    name: err?.name,
    message: err?.message,
    code: err?.code,
  });

  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: env.isProd
        ? "Something went wrong on the server."
        : err?.message || "Internal server error.",
    },
  });
}
