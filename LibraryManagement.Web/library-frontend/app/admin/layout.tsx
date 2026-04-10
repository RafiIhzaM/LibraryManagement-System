// app/admin/layout.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut, Book, Users, LayoutDashboard, Tags, Building2,
  Upload, BookMarked, Home, ChevronDown, Settings, User
} from "lucide-react";
import toast from "react-hot-toast";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const accentColor = "text-[#C89B7B]";
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [userData, setUserData] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    const name = localStorage.getItem("userName");
    const email = localStorage.getItem("userEmail");
    if (name) {
      setUserData({ name, email: email || "" });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    toast.success("Berhasil logout");
    router.push("/");
  };

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const linkClass = (href: string) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition ${
      isActive(href)
        ? "bg-[#C89B7B] text-black font-semibold"
        : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
    }`;

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden">

      {/* --- SIDEBAR ADMIN --- */}
      <aside className="w-64 bg-[#111111] border-r border-zinc-800 flex flex-col">
        <div className="p-6 border-b border-zinc-800">
          <h2 className={`text-xl font-bold font-serif ${accentColor}`}>Admin Panel</h2>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {/* Utama */}
          <p className="text-xs text-zinc-500 uppercase tracking-wider px-4 pt-2 pb-1">Utama</p>
          <Link href="/admin" className={linkClass("/admin")}>
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <Link href="/admin/peminjaman" className={linkClass("/admin/peminjaman")}>
            <BookMarked size={20} /> Peminjaman
          </Link>

          {/* Kelola Data */}
          <p className="text-xs text-zinc-500 uppercase tracking-wider px-4 pt-4 pb-1">Kelola Data</p>
          <Link href="/admin/book" className={linkClass("/admin/book")}>
            <Book size={20} /> Buku
          </Link>
          <Link href="/admin/author" className={linkClass("/admin/author")}>
            <Users size={20} /> Penulis
          </Link>
          <Link href="/admin/genre" className={linkClass("/admin/genre")}>
            <Tags size={20} /> Genre
          </Link>
          <Link href="/admin/publisher" className={linkClass("/admin/publisher")}>
            <Building2 size={20} /> Penerbit
          </Link>

          {/* Tools */}
          <p className="text-xs text-zinc-500 uppercase tracking-wider px-4 pt-4 pb-1">Tools</p>
          <Link href="/admin/importBook" className={linkClass("/admin/importBook")}>
            <Upload size={20} /> Import Buku
          </Link>
        </nav>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <Home size={20} /> Beranda
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-red-400 hover:bg-red-950/30 hover:text-red-300 transition text-left"
          >
            <LogOut size={20} /> Keluar
          </button>
        </div>
      </aside>

      {/* --- KONTEN UTAMA --- */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-[#111111] border-b border-zinc-800 flex items-center px-6 justify-between">
          <h1 className="font-semibold text-zinc-300">Griya Literasi Admin</h1>

          {/* Icon Profil Admin dengan Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={`flex items-center gap-2 transition ${isDropdownOpen ? "text-[#C89B7B]" : "hover:text-[#C89B7B]"}`}
            >
              <div className="w-8 h-8 bg-[#C89B7B] rounded-full flex items-center justify-center">
                <User size={16} className="text-black" />
              </div>
              {userData && (
                <span className="font-semibold text-sm tracking-wide text-zinc-300">
                  {userData.name.split(' ')[0]}
                </span>
              )}
              <ChevronDown size={16} className={`text-zinc-400 transition duration-300 ${isDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-4 w-56 bg-[#161616] border border-zinc-800 rounded-2xl shadow-2xl py-2 flex flex-col z-50">
                {userData && (
                  <div className="px-4 py-3 border-b border-zinc-800 mb-1">
                    <p className="text-white font-semibold truncate text-sm">{userData.name}</p>
                    <p className="text-zinc-400 text-xs truncate mt-0.5">{userData.email}</p>
                  </div>
                )}
                <Link
                  href="/"
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition text-left group"
                >
                  <Home size={16} className="text-zinc-500 group-hover:text-white transition" />
                  Beranda
                </Link>
                <Link
                  href="/admin/profile"
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition text-left group"
                >
                  <Settings size={16} className="text-zinc-500 group-hover:text-white transition" />
                  Pengaturan Akun
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-zinc-800 transition text-left group"
                >
                  <LogOut size={16} className="group-hover:text-red-300 transition" />
                  Keluar
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#0a0a0a] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
