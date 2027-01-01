import type { Metadata } from "next";
import { LicencesView } from "@/components/LicencesView";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Licences · ${pharmacy.name[0]}`,
};

export default function LicencesPage() {
  return <LicencesView />;
}
