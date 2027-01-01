/**
 * Opt-in fictional development seed script.
 * NEVER runs in production or without explicit --confirm flag.
 * Creates sample items, opening balances, and fictional demo store details ONLY for local dev.
 */
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { Item } from "../models/Item.js";
import { StoreSettings } from "../models/StoreSettings.js";
import { getIstDateString } from "../utils/dates.js";
import { postOpeningBalance } from "../services/stockService.js";
import { getOrCreateSettings } from "../services/settingsService.js";

if (env.isProd) {
  console.error("Refusing to run seed:dev in production.");
  process.exit(1);
}
if (!process.argv.includes("--confirm")) {
  console.error("Opt-in safeguard: re-run with `npm run seed:dev -- --confirm` to insert fictional dev data.");
  process.exit(1);
}

const SAMPLE_ITEMS = [
  {
    code: "DEV-PARA-500",
    name: "Paracetamol 500 mg",
    nameHi: "पैरासिटामोल 500 mg",
    strength: "500 mg",
    dosageForm: "Tablet",
    category: "tablets",
    packSizeLabel: "10 tablets",
    packSizeLabelHi: "10 गोलियाँ",
    baseUnit: "tablet",
    packUnitLabel: "strip",
    unitsPerPack: 10,
    reorderLevel: 30,
    priceGroup: "generic",
    mrpPaise: 2000,
    manualPricePaise: 1800,
    schedule: "",
    nrx: false,
    openingPacks: 12,
    batchNumber: "DEV-P101",
    expiryMonth: 8,
    expiryYear: 2028,
  },
  {
    code: "DEV-CET-10",
    name: "Cetirizine 10 mg",
    nameHi: "सेटिरिज़िन 10 mg",
    strength: "10 mg",
    dosageForm: "Tablet",
    category: "tablets",
    packSizeLabel: "10 tablets",
    packSizeLabelHi: "10 गोलियाँ",
    baseUnit: "tablet",
    packUnitLabel: "strip",
    unitsPerPack: 10,
    reorderLevel: 20,
    priceGroup: "branded",
    mrpPaise: 2500,
    manualPricePaise: 2200,
    schedule: "",
    nrx: false,
    openingPacks: 4,
    batchNumber: "DEV-C204",
    expiryMonth: 2,
    expiryYear: 2027,
  },
  {
    code: "DEV-ORS-21",
    name: "ORS Sachet",
    nameHi: "ओआरएस सैशे",
    strength: "21.8 g",
    dosageForm: "Powder",
    category: "first-aid",
    packSizeLabel: "21.8 g sachet",
    packSizeLabelHi: "21.8 ग्राम सैशे",
    baseUnit: "sachet",
    packUnitLabel: "sachet",
    unitsPerPack: 1,
    reorderLevel: 10,
    priceGroup: "none",
    mrpPaise: 2400,
    manualPricePaise: 2200,
    schedule: "",
    nrx: false,
    openingPacks: 20,
    batchNumber: "DEV-O301",
    expiryMonth: 11,
    expiryYear: 2028,
  },
  {
    code: "DEV-THERM-1",
    name: "Digital Thermometer",
    nameHi: "डिजिटल थर्मामीटर",
    strength: "",
    dosageForm: "Device",
    category: "devices",
    packSizeLabel: "1 unit",
    packSizeLabelHi: "1 इकाई",
    baseUnit: "unit",
    packUnitLabel: "unit",
    unitsPerPack: 1,
    reorderLevel: 2,
    priceGroup: "none",
    mrpPaise: 21000,
    manualPricePaise: 19500,
    expiryNotApplicable: true,
    schedule: "",
    nrx: false,
    openingPacks: 5,
    batchNumber: "DEV-TH01",
    expiryMonth: null,
    expiryYear: null,
  },
  {
    code: "DEV-DEMO-H1",
    name: "Sample A · H1 (Fictional)",
    nameHi: "नमूना A · H1 (काल्पनिक)",
    strength: "250 mg",
    dosageForm: "Tablet",
    category: "tablets",
    packSizeLabel: "10 tablets",
    packSizeLabelHi: "10 गोलियाँ",
    baseUnit: "tablet",
    packUnitLabel: "strip",
    unitsPerPack: 10,
    reorderLevel: 10,
    priceGroup: "none",
    mrpPaise: 12000,
    manualPricePaise: 11000,
    schedule: "H1",
    nrx: false,
    openingPacks: 3,
    batchNumber: "DEV-H101",
    expiryMonth: 10,
    expiryYear: 2027,
  },
  {
    code: "DEV-DEMO-H1NRX",
    name: "Sample B · H1 + NRx (Fictional)",
    nameHi: "नमूना B · H1 + NRx (काल्पनिक)",
    strength: "5 mg",
    dosageForm: "Tablet",
    category: "tablets",
    packSizeLabel: "10 tablets",
    packSizeLabelHi: "10 गोलियाँ",
    baseUnit: "tablet",
    packUnitLabel: "strip",
    unitsPerPack: 10,
    reorderLevel: 10,
    priceGroup: "none",
    mrpPaise: 18000,
    manualPricePaise: 16500,
    schedule: "H1",
    nrx: true,
    openingPacks: 0,
    batchNumber: "DEV-NRX01",
    expiryMonth: 10,
    expiryYear: 2027,
  },
];

async function main() {
  await connectDB(env.mongoUri);
  const owner = await User.findOne({ roles: "owner" });
  if (!owner) {
    throw new Error("Create an owner account first via `npm run create-owner`.");
  }

  const settings = await getOrCreateSettings();
  const closingDate = getIstDateString();
  await StoreSettings.updateOne(
    { _id: settings._id },
    {
      $set: {
        demo: true,
        openingClosingCountDate: closingDate,
        locality: { en: "Uttar Pradesh (Dev Seed)", hi: "उत्तर प्रदेश (डेव डेटा)" },
        address: {
          en: "Fictional Dev Address, Uttar Pradesh",
          hi: "काल्पनिक डेव पता, उत्तर प्रदेश",
        },
        pharmacistName: { en: "Sample Pharmacist (Dev)", hi: "नमूना फार्मासिस्ट (डेव)" },
        registration: "DEV-UP-000",
        form20: "DEV-20-000",
        form21: "DEV-21-000",
      },
    },
  );

  for (const s of SAMPLE_ITEMS) {
    let item = await Item.findOne({ code: s.code });
    if (!item) {
      item = await Item.create({
        code: s.code,
        name: s.name,
        nameHi: s.nameHi,
        strength: s.strength,
        dosageForm: s.dosageForm,
        category: s.category,
        packSizeLabel: s.packSizeLabel,
        packSizeLabelHi: s.packSizeLabelHi,
        baseUnit: s.baseUnit,
        packUnitLabel: s.packUnitLabel,
        unitsPerPack: s.unitsPerPack,
        reorderLevel: s.reorderLevel,
        priceGroup: s.priceGroup,
        mrpPaise: s.mrpPaise,
        manualPricePaise: s.manualPricePaise,
        schedule: s.schedule,
        nrx: s.nrx,
        rxVerified: true,
        rxVerifiedBy: owner._id,
        rxVerifiedAt: new Date(),
        expiryNotApplicable: Boolean(s.expiryNotApplicable),
        published: true,
        verified: true,
        status: "active",
      });

      await postOpeningBalance({
        itemId: item._id,
        batchNumber: s.batchNumber,
        expiryMonth: s.expiryMonth,
        expiryYear: s.expiryYear,
        expiryNotApplicable: Boolean(s.expiryNotApplicable),
        mrpPaise: s.mrpPaise,
        quantity: s.openingPacks,
        unitMode: "pack",
        closingCountDate: closingDate,
        actor: owner,
        reason: "Fictional dev seed opening count",
      });
    }
  }

  console.log(`Seeded ${SAMPLE_ITEMS.length} fictional dev items successfully.`);
  await disconnectDB();
}

main().catch((err) => {
  console.error("seed:dev failed:", err.message);
  process.exit(1);
});
