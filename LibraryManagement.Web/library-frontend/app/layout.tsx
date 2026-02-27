import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inisialisasi font bawaan
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Griya Literasi Kemirahan",
  description: "Aplikasi Perpustakaan Modern",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Tambahkan suppressHydrationWarning di html dan body
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}