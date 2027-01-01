import type { Metadata } from "next";
import { StockView } from "@/components/StockView";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Medicine stock · ${pharmacy.name[0]}`,
};

export default function StockPage() {
  return <StockView />;
}
