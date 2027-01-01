import { pharmacy } from "./store";

export type CategoryId = "tablets" | "liquids" | "first-aid" | "devices";
export type RateType = "branded" | "generic";
export type ScheduleType = "H" | "H1" | "";

export interface PackMeta {
  mrp?: number | null;
  price?: number | null;
  schedule?: ScheduleType;
  nrx?: boolean;
  rate?: RateType;
}

export type InventoryRow = readonly [
  enName: string,
  hiName: string,
  enPack: string,
  hiPack: string,
  packs: number,
  category: CategoryId,
  meta: PackMeta,
];

// Weekly stock snapshot. Each row is [English name, Hindi name, English pack,
// Hindi pack, number of packs, category, {mrp, price, schedule, nrx, rate}]. Set stockDate in store.ts after updating.
// Categories: tablets, liquids, first-aid, devices.
// Prices are INR per displayed pack. Use null for unknown prices.
// Copy schedule ('H', 'H1', or '') and nrx (true/false) from pharmacist-reviewed records.
// An empty marking is not evidence that an item is available without a prescription.
export const inventory: readonly InventoryRow[] = [
  ["Paracetamol 500 mg", "पैरासिटामोल 500 mg", "10 tablets", "10 गोलियाँ", 45, "tablets", { mrp: 20, price: 18, schedule: "", nrx: false }],
  ["Cetirizine 10 mg", "सेटिरिज़िन 10 mg", "10 tablets", "10 गोलियाँ", 12, "tablets", { mrp: 25, price: 22, schedule: "", nrx: false }],
  ["ORS", "ओआरएस", "21.8 g sachet", "21.8 ग्राम सैशे", 34, "first-aid", { mrp: 24, price: 22, schedule: "", nrx: false }],
  ["Calamine lotion", "कैलामाइन लोशन", "100 ml bottle", "100 मिली बोतल", 5, "liquids", { mrp: 96, price: 90, schedule: "", nrx: false }],
  ["Adhesive bandages", "बैंडेज", "Box of 10", "10 का डिब्बा", 0, "first-aid", { mrp: 55, price: 50, schedule: "", nrx: false }],
  ["Vitamin C 500 mg", "विटामिन सी 500 mg", "10 tablets", "10 गोलियाँ", 24, "tablets", { mrp: 60, price: 55, schedule: "", nrx: false }],
  ["Saline nasal spray", "सलाइन नेज़ल स्प्रे", "20 ml bottle", "20 मिली बोतल", 6, "liquids", { mrp: 70, price: 65, schedule: "", nrx: false }],
  ["Digital thermometer", "डिजिटल थर्मामीटर", "1 unit", "1 इकाई", 8, "devices", { mrp: 210, price: 195, schedule: "", nrx: false }],
  ["Antiseptic liquid", "एंटीसेप्टिक लिक्विड", "100 ml bottle", "100 मिली बोतल", 14, "liquids", { mrp: 95, price: 88, schedule: "", nrx: false }],
  ["Zinc 20 mg", "ज़िंक 20 mg", "10 tablets", "10 गोलियाँ", 15, "tablets", { mrp: 50, price: 46, schedule: "", nrx: false }],
  ["Sterile gauze", "स्टेराइल गॉज़", "Pack of 5", "5 का पैक", 16, "first-aid", { mrp: 35, price: 30, schedule: "", nrx: false }],
  ["Pulse oximeter", "पल्स ऑक्सीमीटर", "1 unit", "1 इकाई", 3, "devices", { mrp: 1299, price: 1150, schedule: "", nrx: false }],
  ["Digital BP monitor", "डिजिटल बीपी मॉनिटर", "1 unit", "1 इकाई", 2, "devices", { mrp: 2300, price: 2100, schedule: "", nrx: false }],
  ["Medical tape", "मेडिकल टेप", "1 roll", "1 रोल", 10, "first-aid", { mrp: 45, price: 40, schedule: "", nrx: false }],
  ["Paracetamol 650 mg", "पैरासिटामोल 650 mg", "15 tablets", "15 गोलियाँ", 0, "tablets", { mrp: 32, price: 30, schedule: "", nrx: false }],
  ["Hand sanitiser", "हैंड सैनिटाइज़र", "100 ml bottle", "100 मिली बोतल", 16, "liquids", { mrp: 60, price: 57, schedule: "", nrx: false }],
  ["Cotton wool", "रुई", "50 g pack", "50 ग्राम पैक", 13, "first-aid", { mrp: 40, price: 35, schedule: "", nrx: false }],
  ["Hot water bag", "गर्म पानी की थैली", "1 unit", "1 इकाई", 7, "devices", { mrp: 295, price: 270, schedule: "", nrx: false }],
  // Illustrative entries only. No prescription classification is inferred from a product name.
  ...(pharmacy.demo
    ? ([
        ["Sample A · H1", "नमूना A · H1", "10 tablets", "10 गोलियाँ", 4, "tablets", { mrp: 120, price: 110, schedule: "H1", nrx: false }],
        ["Sample B · NRx", "नमूना B · NRx", "10 tablets", "10 गोलियाँ", 0, "tablets", { mrp: 150, price: 145, schedule: "H", nrx: true }],
        ["Sample C · H1 + NRx", "नमूना C · H1 + NRx", "10 tablets", "10 गोलियाँ", 0, "tablets", { mrp: 180, price: 165, schedule: "H1", nrx: true }],
        ["Sample D · Branded", "नमूना D · ब्रांडेड", "10 tablets", "10 गोलियाँ", 8, "tablets", { mrp: 100, rate: "branded" }],
        ["Sample E · Generic", "नमूना E · जेनेरिक", "10 tablets", "10 गोलियाँ", 6, "tablets", { mrp: 100, rate: "generic" }],
      ] as const)
    : []),
];
