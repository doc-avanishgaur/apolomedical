import { env } from "./config/env.js";
import { connectDB, checkReplicaSetStatus, disconnectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";
import { ensureUploadDir } from "./middleware/upload.js";
import { getOrCreateSettings } from "./services/settingsService.js";

async function start() {
  await ensureUploadDir(env.uploadDir);
  await connectDB(env.mongoUri);

  const rs = await checkReplicaSetStatus();
  if (!rs.transactionsSupported) {
    logger.warn(
      "MongoDB is not running as a replica set. Multi-document stock transactions require a replica set (e.g. rs0).",
    );
  }

  await getOrCreateSettings();

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`Bloom pharmacy API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    logger.info("Shutting down server...");
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((err) => {
  logger.error("Failed to start server", { error: err?.message });
  process.exit(1);
});
