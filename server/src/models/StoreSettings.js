import mongoose from "mongoose";

const bilingualSchema = new mongoose.Schema(
  {
    en: { type: String, default: "", trim: true, maxlength: 300 },
    hi: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { _id: false },
);

const storeSettingsSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, default: "default" },
    demo: { type: Boolean, default: false },
    name: {
      type: bilingualSchema,
      default: () => ({ en: "A POLO PHARMACY", hi: "ए पोलो फ़ार्मेसी" }),
    },
    locality: {
      type: bilingualSchema,
      default: () => ({
        en: "Alipur Bazar, Kadipur, Sultanpur",
        hi: "अलीपुर बाज़ार, कादीपुर, सुल्तानपुर",
      }),
    },
    address: {
      type: bilingualSchema,
      default: () => ({
        en: "Gata No. 113, Alipur Bazar, Vill. Bahauddinpur, Thana Akhand Nagar, Ground Floor, Kadipur, Sultanpur, Uttar Pradesh – 228171",
        hi: "गाटा नं. 113, अलीपुर बाज़ार, ग्राम बहाउद्दीनपुर, थाना अखंड नगर, ग्राउंड फ्लोर, कादीपुर, सुल्तानपुर, उत्तर प्रदेश – 228171",
      }),
    },
    state: { type: String, default: "Uttar Pradesh", trim: true },
    phone: { type: String, default: "", trim: true },
    mapsUrl: { type: String, default: "", trim: true },
    opening: { type: String, default: "08:00" },
    closing: { type: String, default: "22:00" },
    pharmacistName: {
      type: bilingualSchema,
      default: () => ({ en: "", hi: "" }),
    },
    registration: { type: String, default: "", trim: true },
    qualification: { type: String, default: "", trim: true },
    holder: {
      type: bilingualSchema,
      default: () => ({ en: "", hi: "" }),
    },
    constitution: {
      type: bilingualSchema,
      default: () => ({ en: "", hi: "" }),
    },
    form20: { type: String, default: "", trim: true },
    form21: { type: String, default: "", trim: true },
    issueDate: { type: String, default: "", trim: true },
    validUpto: { type: String, default: "", trim: true },
    fileNo: { type: String, default: "", trim: true },
    siteId: { type: String, default: "", trim: true },
    authority: {
      type: bilingualSchema,
      default: () => ({ en: "", hi: "" }),
    },
    stockUpdatedAt: { type: Date, default: () => new Date() },
    openingClosingCountDate: { type: String, default: null },
    exactPublicQuantity: { type: Boolean, default: false },
    discounts: {
      enabled: { type: Boolean, default: false },
      brandedPercent: { type: Number, default: 10, min: 0, max: 100 },
      genericPercent: { type: Number, default: 40, min: 0, max: 100 },
      confirmedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      confirmedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

export const StoreSettings =
  mongoose.models.StoreSettings ||
  mongoose.model("StoreSettings", storeSettingsSchema);
