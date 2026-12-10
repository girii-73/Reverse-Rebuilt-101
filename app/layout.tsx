import type { Metadata } from "next";
import { Lilita_One, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

const lilitaOne = Lilita_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-lilita",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Reverse Rebuilt 101 — Team Generator | SheBuilds Chennai Chapter",
  description:
    "Client-side Round 2 Reverse Engineering random team generator and PDF exporter for SheBuilds Chennai Chapter.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${lilitaOne.variable} ${spaceGrotesk.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="neo-bg-grid min-h-full flex flex-col text-ink selection:bg-yellow selection:text-ink">
        {children}
      </body>
    </html>
  );
}
