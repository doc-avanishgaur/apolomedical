import { Router } from "express";
import { getPublicCatalogue } from "../services/publicCatalogueService.js";

const router = Router();

// Strictly read-only allowlist public catalogue endpoint for Bloom website.
router.get("/catalogue", async (_req, res, next) => {
  try {
    const payload = await getPublicCatalogue();
    res.setHeader("Cache-Control", "public, max-age=15");
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

export default router;
