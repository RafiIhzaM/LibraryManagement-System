"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { User } from "lucide-react";
import CustomerSidebar from "@/components/CustomerSidebar"; 

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  // State untuk menyimpan nama user
  const [userName, setUserName] = useState("Pembaca");

  useEffect(() => {
    // Ambil nama dari localStorage saat komponen di-mount
    const storedName = localStorage.getItem("userName");
    if (storedName) {
      // Ambil nama panggilan (kata pertama saja) agar tidak terlalu panjang
      setUserName(storedName.split(" ")[0]);
    }
  }, []);

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden">
      
      {/* Memanggil Komponen Sidebar */}
      <CustomerSidebar />

      {/* --- KONTEN UTAMA (CHILDREN) --- */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Topbar Dashboard */}
        <header className="h-16 bg-[#111111] border-b border-zinc-800 flex items-center px-6 justify-between">
            {/* Bagian Kiri: Logo dan Judul */}
            <div className="flex items-center gap-3">
              <Image 
                src="/images/logo.png" 
                alt="Logo Griya Literasi" 
                width={36} 
                height={36} 
                className="object-contain"
              />
              <h1 className="font-semibold text-zinc-300 hidden sm:block tracking-wide">
                Griya Literasi Kemirahan
              </h1>
            </div>
            
            {/* Bagian Kanan: Profil Customer Dinamis */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-zinc-400 hidden sm:block">
                Halo, <span className="text-[#C89B7B] font-medium">{userName}</span>
              </span>
              {/* Avatar bulat (Menampilkan Inisial Huruf Pertama) */}
              <div className="w-8 h-8 bg-[#C89B7B] rounded-full flex items-center justify-center text-black font-bold uppercase">
                {userName.charAt(0)}
              </div>
            </div>
        </header>

        {/* Halaman konten (page.tsx) akan masuk ke sini */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#0a0a0a] relative">
          {children}
        </main>
      </div>

    </div>
  );
}