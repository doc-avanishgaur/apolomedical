import { env } from "../config/env.js";
import { runTesseractOcr } from "./tesseractProvider.js";
import { runVisionOcr } from "./visionProvider.js";
import { parseDocumentText } from "./parser.js";

/**
 * Provider-agnostic OCR entry point. Always degrades safely to manual fallback on failure.
 */
export async function extractPurchaseDraftFromImage(
  imageBuffer,
  mimeType,
  documentType = "packing_list",
) {
  try {
    let ocrResult;
    if (env.ocrProvider === "vision") {
      ocrResult = await runVisionOcr(imageBuffer, mimeType);
    } else {
      ocrResult = await runTesseractOcr(imageBuffer);
    }

    const parsed = parseDocumentText(ocrResult.rawText, documentType);
    return {
      ok: true,
      provider: ocrResult.provider,
      rawText: ocrResult.rawText,
      confidence: ocrResult.confidence,
      parsed,
      error: "",
    };
  } catch (err) {
    return {
      ok: false,
      provider: env.ocrProvider,
      rawText: "",
      confidence: null,
      parsed: {
        documentType,
        supplier: "",
        documentNumber: "",
        documentDate: null,
        printedTotals: { lineCount: null, totalQty: null, totalAmountPaise: null },
        lines: [],
        discrepancies: [],
      },
      error: err?.message || "OCR could not read this image. Please enter rows manually.",
    };
  }
}
