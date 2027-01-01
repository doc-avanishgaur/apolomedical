import { StoreSettings } from "../models/StoreSettings.js";
import { env } from "../config/env.js";

export async function getOrCreateSettings(session = null) {
  let query = StoreSettings.findOne({ slug: "default" });
  if (session) query = query.session(session);
  let settings = await query;
  if (!settings) {
    const payload = {
      slug: "default",
      name: {
        en: env.defaultStoreName,
        hi: env.defaultStoreName === "A POLO PHARMACY" ? "ए पोलो फ़ार्मेसी" : env.defaultStoreName,
      },
      locality: {
        en: "Alipur Bazar, Kadipur, Sultanpur",
        hi: "अलीपुर बाज़ार, कादीपुर, सुल्तानपुर",
      },
      address: {
        en: "Gata No. 113, Alipur Bazar, Vill. Bahauddinpur, Thana Akhand Nagar, Ground Floor, Kadipur, Sultanpur, Uttar Pradesh – 228171",
        hi: "गाटा नं. 113, अलीपुर बाज़ार, ग्राम बहाउद्दीनपुर, थाना अखंड नगर, ग्राउंड फ्लोर, कादीपुर, सुल्तानपुर, उत्तर प्रदेश – 228171",
      },
      state: env.defaultStoreState,
      discounts: {
        enabled: false,
        brandedPercent: 10,
        genericPercent: 40,
        confirmedBy: null,
        confirmedAt: null,
      },
      exactPublicQuantity: false,
      demo: false,
    };
    if (session) {
      [settings] = await StoreSettings.create([payload], { session });
    } else {
      settings = await StoreSettings.create(payload);
    }
  }
  return settings;
}

export async function touchStockUpdatedAt(session = null) {
  await StoreSettings.updateOne(
    { slug: "default" },
    { $set: { stockUpdatedAt: new Date() } },
    { upsert: true, ...(session ? { session } : {}) },
  );
}
