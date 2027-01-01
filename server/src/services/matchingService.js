import { Item } from "../models/Item.js";
import { normalizeSearchText } from "../utils/dates.js";

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((t) => t.length >= 2);
}

/**
 * Score item match candidates using item name, strength, dosage form, and pack size.
 */
export async function suggestItemMatches(description, packSizeLabel = "", limit = 3) {
  const queryText = `${description} ${packSizeLabel}`;
  const queryTokens = new Set(tokenize(queryText));
  const compactQuery = normalizeSearchText(description);
  if (queryTokens.size === 0 && !compactQuery) return [];

  const items = await Item.find({ active: true })
    .select("code name nameHi strength dosageForm packSizeLabel normalizedName")
    .lean();

  const scored = [];
  for (const item of items) {
    const candidateText = `${item.code} ${item.name} ${item.nameHi} ${item.strength} ${item.dosageForm} ${item.packSizeLabel}`;
    const candidateTokens = tokenize(candidateText);
    if (candidateTokens.length === 0) continue;

    let overlap = 0;
    for (const tok of queryTokens) {
      if (candidateTokens.some((ct) => ct === tok || ct.includes(tok) || tok.includes(ct))) {
        overlap++;
      }
    }
    let score = overlap / Math.max(queryTokens.size, 1);
    if (item.normalizedName && compactQuery && item.normalizedName.includes(compactQuery)) {
      score = Math.min(1, score + 0.35);
    }
    if (score >= 0.25) {
      scored.push({
        itemId: item._id,
        code: item.code,
        name: item.name,
        packSizeLabel: item.packSizeLabel,
        score: Math.round(score * 100) / 100,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
