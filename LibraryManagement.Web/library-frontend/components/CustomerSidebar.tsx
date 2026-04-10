// components/CustomerSidebar.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LogOut, 
  LayoutDashboard, 
  Heart, 
  BookMarked, 
  User, 
  Home,
  ChevronLeft,
  ChevronRight,
  Library // <-- Tambahan icon Library untuk menu Koleksi
} from "lucide-react";
import toast from "react-hot-toast";

export default function CustomerSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const accentColor = "text-[#C89B7B]";
  
  // State untuk mengontrol minimize/maximize Sidebar
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    
    toast.success("Berhasil logout");
    router.push("/");
  };

  return (
    <aside 
      className={`bg-[#111111] border-r border-zinc-800 flex-col hidden md:flex transition-all duration-300 relative ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Tombol Toggle Collapse (Di tepi kanan sidebar) */}
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-6 bg-[#C89B7B] text-black rounded-full p-1 z-10 hover:scale-110 transition shadow-lg"
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      {/* Header Sidebar */}
      <div className={`p-6 border-b border-zinc-800 flex items-center ${isCollapsed ? "justify-center px-0" : ""}`}>
        {isCollapsed ? (
          <User className={accentColor} size={24} /> // Icon pengganti logo saat di-minimize
        ) : (
          <h2 className={`text-xl font-bold font-serif ${accentColor} whitespace-nowrap overflow-hidden`}>
            Ruang Anggota
          </h2>
        )}
      </div>
      
      {/* Menu Utama */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto overflow-x-hidden">
        <Link 
          href="/customer/dashboard" 
          title="Dashboard"
          className={`flex items-center gap-3 py-3 rounded-xl transition ${isCollapsed ? "justify-center px-0" : "px-4"} ${pathname === '/customer/dashboard' ? 'bg-[#C89B7B] text-black font-semibold' : 'hover:bg-zinc-800 text-zinc-300 hover:text-white'}`}
        >
          <LayoutDashboard size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Dashboard</span>}
        </Link>
        
        {/* --- TAMBAHAN MENU KOLEKSI --- */}
        <Link 
        href="/customer/koleksi" // <-- MENJADI SEPERTI INI
        title="Semua Koleksi"
        className={`flex items-center gap-3 py-3 rounded-xl transition ${isCollapsed ? "justify-center px-0" : "px-4"} ${pathname === '/customer/koleksi' ? 'bg-[#C89B7B] text-black font-semibold' : 'hover:bg-zinc-800 text-zinc-300 hover:text-white'}`}
        >
          <Library size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Semua Koleksi</span>}
        </Link>
        {/* ----------------------------- */}

        <Link 
          href="/customer/favorites" 
          title="Buku Favorit"
          className={`flex items-center gap-3 py-3 rounded-xl transition ${isCollapsed ? "justify-center px-0" : "px-4"} ${pathname === '/customer/favorites' ? 'bg-[#C89B7B] text-black font-semibold' : 'hover:bg-zinc-800 text-zinc-300 hover:text-white'}`}
        >
          <Heart size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Buku Favorit</span>}
        </Link>
        <Link 
          href="/customer/buku-saya" 
          title="Riwayat Pinjam"
          className={`flex items-center gap-3 py-3 rounded-xl transition ${isCollapsed ? "justify-center px-0" : "px-4"} ${pathname === '/customer/history' ? 'bg-[#C89B7B] text-black font-semibold' : 'hover:bg-zinc-800 text-zinc-300 hover:text-white'}`}
        >
          <BookMarked size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Riwayat Pinjam</span>}
        </Link>
        <Link 
          href="/customer/profile" 
          title="Profil Saya"
          className={`flex items-center gap-3 py-3 rounded-xl transition ${isCollapsed ? "justify-center px-0" : "px-4"} ${pathname === '/customer/profile' ? 'bg-[#C89B7B] text-black font-semibold' : 'hover:bg-zinc-800 text-zinc-300 hover:text-white'}`}
        >
          <User size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Profil Saya</span>}
        </Link>
      </nav>

      {/* Menu Bawah (Keluar & Home) */}
      <div className="p-4 border-t border-zinc-800 space-y-2">
        <button 
          onClick={handleLogout}
          title="Keluar"
          className={`flex items-center gap-3 py-3 w-full rounded-xl text-red-400 hover:bg-red-950/30 hover:text-red-300 transition ${isCollapsed ? "justify-center px-0" : "px-4"}`}
        >
          <LogOut size={20} className="shrink-0" /> 
          {!isCollapsed && <span className="whitespace-nowrap">Keluar</span>}
        </button>
      </div>
    </aside>
  );
}