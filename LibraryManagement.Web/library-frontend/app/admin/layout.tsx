"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut, Book, Users, LayoutDashboard, Tags, Building2,
  Upload, BookMarked, Home, ChevronDown, Settings, User, Menu, X,
  ChevronLeft, ChevronRight, MessageSquare, UserCog, Flag
} from "lucide-react";
import { getUnreadCount } from "@/services/helpticket";
import { getPendingReportCount } from "@/services/report";
import toast from "react-hot-toast";
import { getUserFromToken, clearAuth } from "@/lib/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const accentColor = "text-[#C89B7B]";
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [userData, setUserData] = useState<{ name: string; email: string; role: string } | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingReportCount, setPendingReportCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isSuperAdmin = userData?.role === "SuperAdmin";

  useEffect(() => {
    const user = getUserFromToken();
    if (user) setUserData({ name: user.name, email: user.email, role: user.role });
  }, []);

  useEffect(() => {
    const fetchUnread = async () => {
      try { setUnreadCount(await getUnreadCount()); } catch { /* silent */ }
    };
    const fetchReports = async () => {
      try { setPendingReportCount(await getPendingReportCount()); } catch { /* silent */ }
    };
    fetchUnread();
    fetchReports();
    const interval = setInterval(() => { fetchUnread(); fetchReports(); }, 30000);
    window.addEventListener("helpticket-sent", fetchUnread);
    return () => {
      clearInterval(interval);
      window.removeEventListener("helpticket-sent", fetchUnread);
    };
  }, []);

  useEffect(() => { setIsDropdownOpen(false); setIsMobileNavOpen(false); }, [pathname]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handler = (e: MouseEvent) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsDropdownOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isDropdownOpen]);

  const handleLogout = () => { clearAuth(); toast.success("Berhasil logout"); router.push("/"); };

  const isActive = (href: string) => href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const labelClass = isCollapsed ? "hidden md:hidden" : "block";
  const itemPadding = isCollapsed ? "px-4 justify-center" : "px-4";

  const linkClass = (href: string) =>
    `flex items-center gap-3 py-3 rounded-xl transition-all duration-200 ${itemPadding} ${
      isActive(href) ? "bg-[#C89B7B] text-black font-semibold shadow-md" : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
    }`;

  const renderSectionHeader = (title: string) => (
    <p className={`text-[10px] text-zinc-500 font-semibold uppercase tracking-widest px-4 pt-5 pb-2 truncate ${isCollapsed ? "hidden" : "block"}`}>
      {title}
    </p>
  );

  return (
    <div className="flex h-screen w-full bg-[#0a0a0a] text-white overflow-hidden font-sans">

      {/* 1. Backdrop Overlay Mobile */}
      {isMobileNavOpen && (
        <div className="md:hidden fixed inset-0 bg-black/70 z-40 backdrop-blur-sm" onClick={() => setIsMobileNavOpen(false)} />
      )}

      {/* 2. THE SPACER (Pendorong Konten) */}
      <div className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? "w-20" : "w-64"}`} />

      {/* 3. Sidebar Admin (Selalu Fixed) */}
      <aside className={`fixed inset-y-0 left-0 z-50 h-screen flex flex-col bg-[#111111] border-r border-zinc-800 transition-all duration-300 ease-in-out
          ${isMobileNavOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${isCollapsed ? "w-64 md:w-20" : "w-64"}`}
      >
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="hidden md:flex absolute -right-3 top-6 w-6 h-6 bg-[#C89B7B] border border-[#111111] text-black rounded-full items-center justify-center z-50 hover:scale-110 shadow-lg">
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <div className={`h-16 flex items-center border-b border-zinc-800 shrink-0 ${isCollapsed ? 'justify-center px-0' : 'justify-between px-6'}`}>
          <div className={`flex flex-col ${isCollapsed ? 'hidden' : 'block'}`}>
            <h2 className={`text-xl font-bold font-serif ${accentColor} truncate leading-tight`}>
              {isSuperAdmin ? 'SuperAdmin Panel' : 'Admin Panel'}
            </h2>
          </div>
          {isCollapsed && (
            <Settings className={`hidden md:block ${accentColor} shrink-0`} size={24} />
          )}
          <button onClick={() => setIsMobileNavOpen(false)} className="md:hidden text-zinc-400 hover:text-white p-1"><X size={20} /></button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {renderSectionHeader("Utama")}
          <Link href="/admin" className={linkClass("/admin")}><LayoutDashboard size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Dashboard</span></Link>
          <Link href="/admin/peminjaman" className={linkClass("/admin/peminjaman")}><BookMarked size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Peminjaman</span></Link>

          {renderSectionHeader("Kelola Data")}
          <Link href="/admin/book" className={linkClass("/admin/book")}><Book size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Buku</span></Link>
          <Link href="/admin/author" className={linkClass("/admin/author")}><Users size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Penulis</span></Link>
          <Link href="/admin/genre" className={linkClass("/admin/genre")}><Tags size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Genre</span></Link>
          <Link href="/admin/publisher" className={linkClass("/admin/publisher")}><Building2 size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Penerbit</span></Link>

          {renderSectionHeader("Komunikasi")}
          <Link href="/admin/inbox" className={linkClass("/admin/inbox")}>
            <div className="relative shrink-0">
              <MessageSquare size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold leading-none">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <span className={`whitespace-nowrap ${labelClass}`}>Pesan Masuk</span>
          </Link>
          <Link href="/admin/reports" className={linkClass("/admin/reports")}>
            <div className="relative shrink-0">
              <Flag size={20} />
              {pendingReportCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold leading-none">
                  {pendingReportCount > 9 ? "9+" : pendingReportCount}
                </span>
              )}
            </div>
            <span className={`whitespace-nowrap ${labelClass}`}>Laporan Komentar</span>
          </Link>

          {renderSectionHeader("Tools")}
          <Link href="/admin/importBook" className={linkClass("/admin/importBook")}><Upload size={20} className="shrink-0" /><span className={`whitespace-nowrap ${labelClass}`}>Import Buku</span></Link>

          {isSuperAdmin && (
            <>
              {renderSectionHeader("SuperAdmin")}
              <Link href="/admin/manajemen-pengguna" className={linkClass("/admin/manajemen-pengguna")}>
                <UserCog size={20} className="shrink-0" />
                <span className={`whitespace-nowrap ${labelClass}`}>Manajemen Pengguna</span>
              </Link>
            </>
          )}
        </nav>

        <div className="p-3 border-t border-zinc-800 space-y-1.5 shrink-0">
          <Link href="/" className={`flex items-center gap-3 py-3 w-full rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-white transition ${itemPadding}`}>
            <Home size={20} className="shrink-0" />
            <span className={`whitespace-nowrap ${labelClass}`}>Beranda</span>
          </Link>
          <button onClick={handleLogout} className={`flex items-center gap-3 py-3 w-full rounded-xl text-red-400 hover:bg-red-950/30 hover:text-red-300 transition text-left ${itemPadding}`}>
            <LogOut size={20} className="shrink-0" />
            <span className={`whitespace-nowrap ${labelClass}`}>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        <header className="h-16 bg-[#111111] border-b border-zinc-800 flex items-center px-4 md:px-6 justify-between shrink-0 z-20">
          <div className="flex items-center gap-4 min-w-0">
            <button onClick={() => setIsMobileNavOpen(true)} className="md:hidden text-zinc-400 hover:text-[#C89B7B] transition shrink-0 p-1"><Menu size={22} /></button>
            <h1 className="font-semibold text-zinc-300 text-base md:text-lg truncate">
              {isSuperAdmin ? "Dashboard SuperAdmin" : "Dashboard Admin"}
            </h1>
          </div>

          <div className="relative shrink-0" ref={dropdownRef}>
            <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className={`flex items-center gap-2 md:gap-3 transition ${isDropdownOpen ? "text-[#C89B7B]" : "hover:text-[#C89B7B]"}`}>
              <div className="w-8 h-8 md:w-9 md:h-9 bg-[#C89B7B] rounded-full flex items-center justify-center">
                <User size={16} className="text-black" />
              </div>
              {userData && <span className="font-semibold text-sm tracking-wide text-zinc-300 hidden sm:inline">{userData.name.split(' ')[0]}</span>}
              <ChevronDown size={14} className={`text-zinc-400 transition duration-300 ${isDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-3 w-56 bg-[#161616] border border-zinc-800 rounded-xl shadow-2xl py-2 flex flex-col z-50">
                {userData && (
                  <div className="px-4 py-3 border-b border-zinc-800 mb-1">
                    <p className="text-white font-semibold truncate text-sm">{userData.name}</p>
                    <p className="text-zinc-400 text-xs truncate mt-0.5">{userData.email}</p>
                  </div>
                )}
                <Link href="/" className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition group"><Home size={16} className="text-zinc-500 group-hover:text-white transition" /> Beranda</Link>
                <Link href="/admin/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition group"><Settings size={16} className="text-zinc-500 group-hover:text-white transition" /> Pengaturan Akun</Link>
                <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-zinc-800 transition w-full text-left group"><LogOut size={16} className="group-hover:text-red-300 transition" /> Keluar</button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-[#0a0a0a] p-4 md:p-6 w-full custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}