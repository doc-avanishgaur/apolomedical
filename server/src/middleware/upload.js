import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import sharp from "sharp";
import { env } from "../config/env.js";
import { badRequest } from "../utils/errors.js";

const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_SHEET_EXT = new Set([".csv", ".xlsx"]);

function detectImageFormatByMagic(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png" };
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }
  return null;
}

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return cb(badRequest("Only JPG, PNG or WebP images are allowed.", "INVALID_FILE_TYPE"));
    }
    return cb(null, true);
  },
}).single("file");

export const sheetUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.min(env.maxUploadBytes, 10 * 1024 * 1024),
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!ALLOWED_SHEET_EXT.has(ext)) {
      return cb(badRequest("Only CSV or XLSX files are allowed.", "INVALID_FILE_TYPE"));
    }
    return cb(null, true);
  },
}).single("file");

export async function ensureUploadDir(dir = env.uploadDir) {
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

/**
 * Validate magic bytes, actual decode via sharp, dimensions, and write a sanitized
 * private copy (outside any public folder) while keeping no leftover temp files.
 */
export async function validateAndStorePrivateImage(file, rotateDeg = 0) {
  if (!file || !file.buffer) {
    throw badRequest("No image file uploaded.", "FILE_REQUIRED");
  }
  const magic = detectImageFormatByMagic(file.buffer);
  if (!magic) {
    throw badRequest(
      "File content does not match a valid JPG, PNG or WebP image.",
      "INVALID_IMAGE_CONTENT",
    );
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw badRequest("Corrupted or unreadable image file.", "INVALID_IMAGE_DECODE");
  }

  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width < 50 || height < 50 || width > 10000 || height > 10000) {
    throw badRequest(
      `Image dimensions (${width}x${height}) are out of allowed bounds (50–10000 px).`,
      "INVALID_IMAGE_DIMENSIONS",
    );
  }

  const fileHashSha256 = crypto.createHash("sha256").update(file.buffer).digest("hex");
  const normalizedAngle = [0, 90, 180, 270].includes(Number(rotateDeg))
    ? Number(rotateDeg)
    : 0;

  let pipeline = sharp(file.buffer).rotate(normalizedAngle || undefined);
  // Strip EXIF/GPS metadata when persisting private copy.
  const sanitizedBuffer = await pipeline.toBuffer();
  const outMeta = await sharp(sanitizedBuffer).metadata();

  await ensureUploadDir();
  const filename = `${crypto.randomUUID()}${magic.ext}`;
  const fullPath = path.join(env.uploadDir, filename);
  await fs.writeFile(fullPath, sanitizedBuffer);

  return {
    filename,
    fullPath,
    mime: magic.mime,
    width: outMeta.width ?? width,
    height: outMeta.height ?? height,
    fileHashSha256,
    buffer: sanitizedBuffer,
  };
}

export async function safeDeletePrivateFile(filename) {
  if (!filename || typeof filename !== "string") return;
  const base = path.basename(filename);
  const fullPath = path.join(env.uploadDir, base);
  try {
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing file on cleanup.
  }
}

export function resolvePrivateImagePath(filename) {
  if (!filename || typeof filename !== "string") return null;
  const base = path.basename(filename);
  if (base !== filename) return null;
  const resolved = path.resolve(env.uploadDir, base);
  if (!resolved.startsWith(env.uploadDir + path.sep)) return null;
  return resolved;
}
