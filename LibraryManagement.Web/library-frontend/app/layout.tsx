import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar"; // Import Sidebar yang baru dibuat

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Library Management",
  description: "App management buku",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-gray-50 text-gray-900`}>
        <div className="flex min-h-screen">
          
          {/* 1. SIDEBAR (Fixed Width) */}
          <div className="w-64 flex-shrink-0 hidden md:block">
             <Sidebar />
          </div>

          {/* 2. MAIN CONTENT AREA (Flexible) */}
          <main className="flex-1 p-8 overflow-x-hidden">
            {children}
          </main>

        </div>
      </body>
    </html>
  );
}