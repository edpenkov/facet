import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import FacetLayer from "@/facet/FacetLayer";

export const metadata: Metadata = { title: "Murmur", description: "Sound walks for the city you already live in" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === "development" && <FacetLayer />}
      </body>
    </html>
  );
}
