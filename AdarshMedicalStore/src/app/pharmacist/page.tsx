import type { Metadata } from "next";
import { PharmacistView } from "@/components/PharmacistView";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Pharmacist · ${pharmacy.name[0]}`,
};

export default function PharmacistPage() {
  return <PharmacistView />;
}
