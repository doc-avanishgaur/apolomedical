import type { Metadata } from "next";
import { PhonePreview } from "@/components/PhonePreview";

export const metadata: Metadata = {
  title: "Bloom · Phone preview",
};

export default function PhonePage() {
  return <PhonePreview />;
}
