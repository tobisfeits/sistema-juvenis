import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SalaProvider } from "@/components/SalaProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#f9f4e8",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "Sistema Juvenis - Soul em Cristo",
  description: "Sistema de avaliação e chamada da classe de juvenis",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Juvenis",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-theme="light">
      <head>
        <link rel="apple-touch-icon" href="/soul-em-cristo.png" />
      </head>
      <body className={`soul-ui ${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SalaProvider>{children}</SalaProvider>
      </body>
    </html>
  );
}
