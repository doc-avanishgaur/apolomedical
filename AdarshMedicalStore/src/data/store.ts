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
  holder: TextPair;
  form20: string;
  form21: string;
  stockDate: string;
}

// Edit this file for your store. Each text pair is [English, Hindi].
// Replace the sample portrait and records before setting demo to false.
export const pharmacy: PharmacyConfig = {
  demo: true,
  // Customer discounts on MRP for explicitly tagged packs. Never enter shop margins here.
  discounts: { enabled: false, branded: 10, generic: 40 },
  name: ["A POLO PHARMACY", "ए पोलो फ़ार्मेसी"],
  locality: ["Sultanpur, Uttar Pradesh", "सुल्तानपुर, उत्तर प्रदेश"],
  address: [
    "GATA NO 113 ALIPUR BAZAR VILL BAHAUDDINPUR THANA AKHAND NAGAR, GROUND FLOOR KADIPUR, Sultanpur, Uttar Pradesh-228171",
    "गाटा नं. 113, अलीपुर बाज़ार, ग्राम बहाउद्दीनपुर, थाना अखंड नगर, ग्राउंड फ्लोर, कादीपुर, सुल्तानपुर, उत्तर प्रदेश-228171",
  ],
  phone: "", // e.g. +91 followed by the actual ten digits
  mapsUrl: "", // HTTPS share link to the actual store
  opening: "08:00", // daily hours in Asia/Kolkata, 24-hour notation
  closing: "22:00",
  pharmacist: ["Rohan Saha", "रोहन साहा"],
  registration: "DEMO-UP-001",
  holder: ["Aman Saha", "अमन साहा"],
  form20: "DEMO-20-001",
  form21: "DEMO-21-001",
  stockDate: "2026-12-28",
};
