import sharp from "sharp";
import { createWorker } from "tesseract.js";

/**
 * Local, private OCR adapter using sharp preprocessing + Tesseract.js.
 * No document data leaves the server.
 */
export async function runTesseractOcr(imageBuffer) {
  const preprocessed = await sharp(imageBuffer)
    .rotate()
    .grayscale()
    .normalize()
    .sharpen()
    .resize({ width: 2200, withoutEnlargement: true })
    .png()
    .toBuffer();

  const worker = await createWorker("eng", 1, {
    logger: () => {},
  });
  try {
    const result = await worker.recognize(preprocessed);
    const text = result?.data?.text || "";
    const confidence =
      typeof result?.data?.confidence === "number"
        ? Math.round(result.data.confidence * 100) / 100
        : null;
    return {
      provider: "tesseract",
      rawText: text,
      confidence,
    };
  } finally {
    await worker.terminate();
  }
}
