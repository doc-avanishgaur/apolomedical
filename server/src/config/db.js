import mongoose from "mongoose";
import { logger } from "../utils/logger.js";

mongoose.set("strictQuery", true);

export async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGODB_URI is required.");
  }
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 8000,
    });
  } catch (err) {
    const wantsReplicaSet = /[?&]replicaSet=/i.test(uri);
    const hint = wantsReplicaSet
      ? " Could not connect to the requested MongoDB replica set. If you only have standalone MongoDB running on 27017, run `npm run mongo:rs` (starts a local replica set on 27018) or update MONGODB_URI in server/.env to a replica-set URI."
      : " Make sure MongoDB is running and reachable at MONGODB_URI in server/.env.";
    throw new Error(`${err.message}.${hint}`);
  }
  logger.info("Connected to MongoDB");
  return mongoose.connection;
}

export async function checkReplicaSetStatus() {
  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    return {
      ok: true,
      transactionsSupported: Boolean(hello.setName || hello.msg === "isdbgrid"),
      setName: hello.setName ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      transactionsSupported: false,
      setName: null,
      error: err.message,
    };
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
