import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AssistantWidget } from "@/components/assistant-widget";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Bechedaw — Buy and Sell Locally with Your Community",
    template: "%s | Bechedaw",
  },
  description:
    "Bechedaw is a modern community marketplace where neighbors buy and sell electronics, furniture, fashion, bikes, and more. Discover great local deals and sell in minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AssistantWidget />
      </body>
    </html>
  );
}
