export type TextPair = readonly [en: string, hi: string];

export interface DiscountConfig {
  enabled: boolean;
  branded: number;
  generic: number;
}

export interface PharmacyConfig {
  demo: boolean;
  discounts: DiscountConfig;
  name: TextPair;
  locality: TextPair;
  address: TextPair;
  phone: string;
  mapsUrl: string;
  opening: string;
  closing: string;
  pharmacist: TextPair;
  registration: string;
  qualification?: string;
  holder: TextPair;
  constitution?: TextPair;
  form20: string;
  form21: string;
  issueDate?: string;
  validUpto?: string;
  fileNo?: string;
  siteId?: string;
  authority?: TextPair;
  stockDate: string;
}

// Edit this file for your store. Each text pair is [English, Hindi].
// Replace the sample portrait and records before setting demo to false.
export const pharmacy: PharmacyConfig = {
  demo: true,
  // Customer discounts on MRP for explicitly tagged packs. Never enter shop margins here.
  discounts: { enabled: false, branded: 10, generic: 40 },
  name: ["A POLO PHARMACY", "ए पोलो फ़ार्मेसी"],
  locality: [
    "Alipur Bazar, Kadipur, Sultanpur",
    "अलीपुर बाज़ार, कादीपुर, सुल्तानपुर",
  ],
  address: [
    "Gata No. 113, Alipur Bazar, Vill. Bahauddinpur, Thana Akhand Nagar, Ground Floor, Kadipur, Sultanpur, Uttar Pradesh – 228171",
    "गाटा नं. 113, अलीपुर बाज़ार, ग्राम बहाउद्दीनपुर, थाना अखंड नगर, ग्राउंड फ्लोर, कादीपुर, सुल्तानपुर, उत्तर प्रदेश – 228171",
  ],
  phone: "+919628705250", // e.g. +91 followed by the actual ten digits
  mapsUrl: "", // HTTPS share link to the actual store
  opening: "08:00", // daily hours in Asia/Kolkata, 24-hour notation
  closing: "22:00",
  pharmacist: ["Avanish Gaur", "अवनीश गौर"],
  registration: "20254674361",
  qualification: "D.Pharma",
  holder: ["Avanish Gaur", "अवनीश गौर"],
  constitution: ["Proprietary (Avanish Gaur)", "प्रोप्राइटरी (अवनीश गौर)"],
  form20: "RLF20UP2026014502",
  form21: "RLF21UP2026014476",
  issueDate: "17 Jun 2026",
  validUpto: "16 Jun 2031",
  fileNo: "UP/RL/F19/2026/17747",
  siteId: "UP0141125",
  authority: [
    "Ayodhya Division, Food Safety And Drug Administration, Uttar Pradesh",
    "अयोध्या मंडल, खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश",
  ],
  stockDate: "2026-12-28",
};
