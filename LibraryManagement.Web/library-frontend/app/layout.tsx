// app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Griya Literasi Kemirahan",  
  description: "Aplikasi Perpustakaan Modern",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <Toaster position="top-center" />
        
        {/* HANYA CHILDREN. TIDAK ADA NAVBAR/FOOTER DI SINI */}
        {children}
        
      </body>
    </html>
  );
}