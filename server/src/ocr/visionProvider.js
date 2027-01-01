import { env } from "../config/env.js";

/**
 * Opt-in pluggable adapter for a future external vision OCR provider.
 * Refuses to transmit any shop document unless explicitly configured AND approved.
 */
export async function runVisionOcr(imageBuffer, mimeType = "image/jpeg") {
  if (!env.optionalVisionApproved) {
    throw new Error(
      "External vision OCR is disabled. Set OPTIONAL_VISION_APPROVED=true only after owner approval.",
    );
  }
  if (!env.optionalVisionUrl || !env.optionalVisionApiKey) {
    throw new Error(
      "External vision OCR requires OPTIONAL_VISION_URL and OPTIONAL_VISION_API_KEY.",
    );
  }

  const response = await fetch(env.optionalVisionUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.optionalVisionApiKey}`,
    },
    body: JSON.stringify({
      mimeType,
      imageBase64: imageBuffer.toString("base64"),
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!response.ok) {
    throw new Error(`External vision OCR failed with HTTP ${response.status}.`);
  }

  const data = await response.json();
  return {
    provider: "vision",
    rawText: String(data.text || ""),
    confidence: typeof data.confidence === "number" ? data.confidence : null,
  };
}
