import type { Metadata } from "next";
import { VisitView } from "@/components/VisitView";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Visit store · ${pharmacy.name[0]}`,
};

export default function VisitPage() {
  return <VisitView />;
}
