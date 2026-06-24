import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { WarehouseProvider } from "./context/WarehouseContext";
import { Toaster } from "sonner";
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
  title: "Smart Warehouse - IoT Integrated System",
  description: "Smart Warehouse System terintegrasi sensor lingkungan (suhu, kelembapan, asap) dan pelacakan QR Code secara real-time.",
  keywords: ["Smart Warehouse", "IoT", "Next.js", "Real-time Monitoring", "Suhu", "Kelembapan", "Asap", "Sensor Berat", "QR Code Tracking"],
  authors: [{ name: "Smart Warehouse Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-50 font-sans selection:bg-blue-600 selection:text-white">
        <WarehouseProvider>
          {children}
          <Toaster 
            position="top-right"
            theme="dark"
            closeButton
            richColors
          />
        </WarehouseProvider>
      </body>
    </html>
  );
}
