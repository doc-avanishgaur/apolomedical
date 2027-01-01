import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PrescriptionProvider } from "@/components/PrescriptionProvider";
import { PublicCatalogueProvider } from "@/components/PublicCatalogueProvider";
import { pharmacy } from "@/data/store";

export const metadata: Metadata = {
  title: `Home · ${pharmacy.name[0]}`,
  robots: { index: false, follow: false },
  icons: { icon: "/assets/logo.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fef5ef",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <PublicCatalogueProvider>
            <PrescriptionProvider>{children}</PrescriptionProvider>
          </PublicCatalogueProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
