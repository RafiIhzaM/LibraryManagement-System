"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut, LayoutDashboard, Heart, BookMarked, User,
  ChevronLeft, ChevronRight, Library, X, MessageSquare
} from "lucide-react";
import toast from "react-hot-toast";
import { clearAuth, getUserFromToken } from "@/lib/auth";
import { getCustomerUnreadCount } from "@/services/helpticket";

interface CustomerSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function CustomerSidebar({ isMobileOpen = false, onMobileClose }: CustomerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const accentColor = "text-[#C89B7B]";

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPrivileged, setIsPrivileged] = useState(false);

  useEffect(() => {
    const u = getUserFromToken();
    if (u) setIsPrivileged(u.isPrivileged);
  }, []);

  useEffect(() => {
    if (isPrivileged) return; // Customer khusus tidak butuh fitur bantuan
    const fetchUnread = async () => {
      const count = await getCustomerUnreadCount();
      setUnreadCount(count);
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    window.addEventListener("helpticket-sent", fetchUnread);
    window.addEventListener("helpticket-read", fetchUnread);
    return () => {
      clearInterval(interval);
      window.removeEventListener("helpticket-sent", fetchUnread);
      window.removeEventListener("helpticket-read", fetchUnread);
    };
  }, [isPrivileged]);

  const handleLogout = () => {
    clearAuth();
    toast.success("Berhasil logout");
    router.push("/");
  };

  const labelClass = isCollapsed ? "hidden md:hidden" : "block";
  const itemPadding = isCollapsed ? "px-4 justify-center" : "px-4";

  const linkClass = (active: boolean) =>
    `flex items-center gap-3 py-3 rounded-xl transition-all duration-200 ${itemPadding} ${
      active
        ? "bg-[#C89B7B] text-black font-semibold shadow-md"
        : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
    }`;

  return (
    <>
      {/* 1. Backdrop Mobile */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/70 z-40 backdrop-blur-sm transition-opacity" onClick={onMobileClose} />
      )}

      {/* 2. THE SPACER (Penyelamat Layout): Hanya aktif di Desktop, tugasnya mendorong konten di kanannya */}
      <div className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? "w-20" : "w-64"}`} />

      {/* 3. The Real Sidebar: Selalu FIXED agar aman dari bug Flexbox */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-screen flex flex-col bg-[#111111] border-r border-zinc-800 transition-all duration-300 ease-in-out
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${isCollapsed ? "w-64 md:w-20" : "w-64"}
        `}
      >
        {/* Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex absolute -right-3 top-6 w-6 h-6 bg-[#C89B7B] border border-[#111111] text-black rounded-full items-center justify-center z-50 hover:scale-110 shadow-lg transition-transform"
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {/* Header */}
        <div className={`h-16 flex items-center border-b border-zinc-800 shrink-0 ${isCollapsed ? 'justify-center px-0' : 'justify-between px-6'}`}>
          <h2 className={`text-xl font-bold font-serif ${accentColor} truncate ${isCollapsed ? 'hidden' : 'block'}`}>
            Ruang Anggota
          </h2>
          {isCollapsed && <User className={`hidden md:block ${accentColor} shrink-0`} size={24} />}
          <button onClick={onMobileClose} className="md:hidden text-zinc-400 hover:text-white p-1">
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto overflow-x-hidden custom-scrollbar">
          <Link href="/customer/dashboard" className={linkClass(pathname === "/customer/dashboard")}><LayoutDashboard size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Dashboard</span></Link>
          <Link href="/customer/koleksi" className={linkClass(pathname === "/customer/koleksi")}><Library size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Semua Koleksi</span></Link>
          <Link href="/customer/favorite" className={linkClass(pathname === "/customer/favorite")}><Heart size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Buku Favorit</span></Link>
          <Link href="/customer/buku-saya" className={linkClass(pathname === "/customer/buku-saya")}><BookMarked size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Riwayat Pinjam</span></Link>
          <Link href="/customer/profile" className={linkClass(pathname === "/customer/profile")}><User size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Profil Saya</span></Link>
          {!isPrivileged && (
            <Link href="/customer/bantuan" className={`${linkClass(pathname === "/customer/bantuan")} relative`}>
              <MessageSquare size={20} className="shrink-0" />
              <span className={`whitespace-nowrap ${labelClass}`}>Tanya Admin</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-2 min-w-[18px] h-[18px] bg-red-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center px-1 leading-none">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          )}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-zinc-800 shrink-0">
          <button onClick={handleLogout} className={`flex items-center gap-3 py-3 w-full rounded-xl text-red-400 hover:bg-red-950/30 hover:text-red-300 transition ${itemPadding}`}>
            <LogOut size={20} className="shrink-0" />
            <span className={`whitespace-nowrap ${labelClass}`}>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}