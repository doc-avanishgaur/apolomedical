import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { hashPassword } from "../utils/password.js";
import { getOrCreateSettings } from "../services/settingsService.js";

async function prompt(rl, label, fallback = "") {
  const answer = (await rl.question(`${label}${fallback ? ` [${fallback}]` : ""}: `)).trim();
  return answer || fallback;
}

async function main() {
  const rl = process.stdin.isTTY ? readline.createInterface({ input, output }) : null;

  try {
    const name = process.env.OWNER_NAME || (rl ? await prompt(rl, "Owner name", "Store Owner") : "");
    const email = (process.env.OWNER_EMAIL || (rl ? await prompt(rl, "Owner email") : ""))
      .toLowerCase()
      .trim();
    const password =
      process.env.OWNER_PASSWORD ||
      process.env.OWNER_PASS ||
      (rl ? await prompt(rl, "Owner password (min 8 chars)") : "");
    const isPharmacistRaw =
      process.env.OWNER_IS_PHARMACIST ??
      (rl ? await prompt(rl, "Also hold pharmacist role separately? (yes/no)", "no") : "no");

    if (!name || !email || !email.includes("@")) {
      throw new Error("Provide valid OWNER_NAME and OWNER_EMAIL.");
    }
    if (!password || password.length < 8) {
      throw new Error("Provide OWNER_PASSWORD with at least 8 characters.");
    }

    const roles = ["owner"];
    if (/^(y|yes|true|1)$/i.test(String(isPharmacistRaw))) {
      roles.push("pharmacist");
    }

    await connectDB(env.mongoUri);
    await getOrCreateSettings();

    const existing = await User.findOne({ email });
    if (existing) {
      throw new Error(`A user with email ${email} already exists. Refusing to overwrite.`);
    }

    const passwordHash = await hashPassword(password);
    const owner = await User.create({
      name,
      email,
      passwordHash,
      roles,
      active: true,
    });

    console.log(
      `Created owner account: ${owner.email} with roles [${owner.roles.join(", ")}]`,
    );
  } finally {
    rl?.close();
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error("create-owner failed:", err.message);
  process.exit(1);
});
