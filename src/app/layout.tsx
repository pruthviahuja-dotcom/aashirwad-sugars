import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { DemoBanner } from "@/components/demo-banner";
import { I18nProvider } from "@/i18n/locale";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aashirwad Sugars | Sugar Trading ERP",
  description: "Live sugar rates, bookings and trade management by Aashirwad Sugars.",
};

const demoMode =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  (!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><I18nProvider>{demoMode && <DemoBanner />}{children}</I18nProvider></body>
    </html>
  );
}
