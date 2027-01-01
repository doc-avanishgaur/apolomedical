import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Home · ${pharmacy.name[0]}`,
};

export default function HomePage() {
  return <HomeView />;
}
