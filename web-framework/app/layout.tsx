import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GAIA — Sustainable AI Carbon Intelligence Platform",
  description:
    "Track, analyze, and reduce the carbon footprint of your AI & ML workloads. Real-time CO₂ monitoring, project-level budgets, EcoLogits integration, and actionable sustainability insights.",
  keywords: [
    "AI carbon footprint",
    "LLM CO2 tracking",
    "sustainable AI",
    "green computing",
    "ML emissions",
    "carbon intelligence",
  ],
  authors: [{ name: "GAIA Team" }],
  openGraph: {
    title: "GAIA — Sustainable AI Carbon Intelligence",
    description: "Track and reduce your AI carbon footprint in real time.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
