import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GAIA — LLM & ML Carbon Tracking",
  description:
    "Track, analyze, and reduce the carbon footprint of LLM applications and ML pipelines.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} bg-white text-slate-900 font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
