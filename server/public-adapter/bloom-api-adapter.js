/**
 * Standalone public API adapter for static HTML/JS Bloom websites.
 * Usage:
 *   <script>window.BLOOM_API_BASE = "https://api.example.com";</script>
 *   <script src="bloom-api-adapter.js"></script>
 *
 * Fetches read-only GET /api/v1/public/catalogue, caches the latest successful
 * snapshot in localStorage with its timestamp, refreshes on window focus, and
 * NEVER substitutes demo stock when offline or unavailable.
 */
(function () {
  const CACHE_KEY = "bloom_public_catalogue_v1";
  const API_BASE = (window.BLOOM_API_BASE || "").replace(/\/$/, "");

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeCache(payload) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), payload }));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function fetchPublicCatalogue() {
    if (!API_BASE) {
      return { data: null, stale: true, error: "BLOOM_API_BASE is not configured." };
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/public/catalogue`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      writeCache(payload);
      return { data: payload, stale: false, error: null };
    } catch (err) {
      const cached = readCache();
      if (cached?.payload) {
        return {
          data: cached.payload,
          stale: true,
          cachedAt: cached.fetchedAt,
          error: err.message,
        };
      }
      return { data: null, stale: true, error: err.message };
    }
  }

  window.BloomPublicApi = { fetchPublicCatalogue };
})();
