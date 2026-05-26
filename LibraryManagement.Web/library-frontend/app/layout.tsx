// app/layout.tsx
import type { Metadata } from "next";
import { Playfair_Display, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-plex",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Titik Pandang",
  description: "Aplikasi Perpustakaan Modern",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${playfair.variable} ${plexMono.variable} ${inter.variable}`}
    >
      <body className="font-sans antialiased bg-bg text-ink" suppressHydrationWarning>
        <Toaster position="top-center" />

        {/* HANYA CHILDREN. TIDAK ADA NAVBAR/FOOTER DI SINI */}
        {children}

      </body>
    </html>
  );
}
