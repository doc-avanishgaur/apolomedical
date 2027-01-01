const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "cookie",
  "authorization",
  "token",
  "csrftoken",
  "secret",
  "apikey",
  "ocrrawtext",
  "rawtext",
]);

function sanitize(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(sanitize);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object") {
      out[k] = sanitize(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function write(level, message, meta) {
  if (process.env.NODE_ENV === "test" && level === "info") return;
  const payload = {
    time: new Date().toISOString(),
    level,
    message,
    ...(meta !== undefined ? { meta: sanitize(meta) } : {}),
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message, meta) => write("info", message, meta),
  warn: (message, meta) => write("warn", message, meta),
  error: (message, meta) => write("error", message, meta),
};
