import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import Chatbot from "./components/Chatbot";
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
    default: "JSON Translator Studio | Developer Localization Workspace",
    template: "%s | JSON Translator Studio",
  },
  description:
    "Translate, review, and export nested JSON localization files into 40+ languages with Translation Memory, Batch ZIP export, and OCR-to-JSON.",
  keywords: [
    "json translator",
    "json localization studio",
    "i18n",
    "next-intl",
    "i18next",
    "translation memory",
    "batch localization",
    "translate json app",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "JSON Translator Studio | Developer Localization Workspace",
    description:
      "Translate, manage, review, and export your application JSON content across multiple languages.",
    url: "https://json-translator-omega.vercel.app/",
    siteName: "JSON Translator Studio",
    images: [
      {
        url: "https://json-translator-omega.vercel.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "JSON Translator Studio preview",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "JSON Translator Studio",
    description: "Translate your JSON keys into 40+ languages effortlessly.",
    images: ["https://json-translator-omega.vercel.app/og-image.png"],
  },
  metadataBase: new URL("https://json-translator-omega.vercel.app/"),
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Toaster position="top-center" />
        {children}
        <Chatbot />
      </body>
    </html>
  );
}
