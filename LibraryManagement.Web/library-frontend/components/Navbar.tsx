"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { User, ChevronDown, LogOut, Settings, LayoutDashboard } from "lucide-react";
import toast from "react-hot-toast";
import { getUserFromToken, clearAuth } from "@/lib/auth";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);

  const [userData, setUserData] = useState<{name: string, email: string, role: string} | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    setUserData(getUserFromToken());
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => { setIsDropdownOpen(false); }, [pathname]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isDropdownOpen]);

  const scrollToSection = (sectionId: string) => {
    if (pathname === "/") {
      if (sectionId === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      // Cross-page: navigate to home with hash; ScrollOnMount handles the smooth scroll
      router.push(`/#${sectionId}`);
    }
  };

  const handleLogout = () => {
    clearAuth(); setUserData(null); setIsDropdownOpen(false);
    toast.success("Berhasil logout dari akun.");
    setTimeout(() => { router.push("/"); }, 1500);
  };

  if (pathname === "/login") return null;

  return (
    <nav className={`fixed w-full z-50 text-gray-200 transition-all duration-300 ${isScrolled ? "bg-[#0a0a0a]/95 backdrop-blur-md shadow-lg py-2 border-b border-zinc-800" : "bg-transparent py-4"}`}>
        <div className="container mx-auto px-4 sm:px-6 md:px-12 flex justify-between items-center gap-3">

         {/* --- LOGO DIPERBESAR DI SINI --- */}
         <Link href="/" className="flex items-center gap-3 text-lg sm:text-xl md:text-2xl font-serif font-bold text-white tracking-wide group min-w-0">
            <Image
              src="/images/logo.png"
              alt="Logo Griya Literasi"
              width={100}
              height={100}
              className="object-contain w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 group-hover:scale-110 transition duration-300 drop-shadow-xl"
            />
            <span className="hidden sm:inline truncate">Titik Pandang</span>
          </Link>
          
          <div className="hidden md:flex space-x-8 text-sm uppercase tracking-widest font-medium items-center">
            <button onClick={() => scrollToSection("home")} className="hover:text-[#C89B7B] transition">Home</button>
            <button onClick={() => scrollToSection("tentang")} className="hover:text-[#C89B7B] transition">Tentang</button>
            <div className="relative group">
              <button onClick={() => scrollToSection("koleksi")} className="flex items-center gap-1 hover:text-[#C89B7B] transition py-2">
                Koleksi <ChevronDown size={14} className="transition duration-300 group-hover:rotate-180" />
              </button>
              <div className="absolute left-0 top-full pt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50">
                <div className="bg-[#161616] border border-zinc-800 rounded-xl shadow-2xl py-2 flex flex-col capitalize tracking-normal">
                  <Link href="/koleksi" className="px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 hover:pl-6 transition-all duration-300 flex items-center gap-2">Semua Koleksi</Link>
                </div>
              </div>
            </div>
            <button onClick={() => scrollToSection("kontak")} className="hover:text-[#C89B7B] transition">Kontak</button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {userData ? (
              <div className="relative" ref={dropdownRef}>
                <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className={`flex items-center gap-2 transition ${isDropdownOpen ? "text-[#C89B7B]" : "hover:text-[#C89B7B]"}`}>
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-[#C89B7B] rounded-full flex items-center justify-center">
                    <User size={18} className="text-black" />
                  </div>
                  <span className="font-semibold text-sm tracking-wide hidden sm:inline">{userData.name.split(' ')[0]}</span>
                  <ChevronDown size={16} className={`transition duration-300 ${isDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-6 w-56 bg-[#161616] border border-zinc-800 rounded-2xl shadow-2xl py-2 flex flex-col z-50">
                    <div className="px-4 py-3 border-b border-zinc-800 mb-1">
                      <p className="text-white font-semibold truncate text-sm">{userData.name}</p>
                      <p className="text-zinc-400 text-xs truncate mt-0.5">{userData.email}</p>
                    </div>
                    <Link href={(userData.role === "Admin" || userData.role === "SuperAdmin") ? "/admin/peminjaman" : "/customer/dashboard"} className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition text-left group">
                      <LayoutDashboard size={16} className="text-zinc-500 group-hover:text-white transition" /> {(userData.role === "Admin" || userData.role === "SuperAdmin") ? "Ruang Admin" : "Dashboard Saya"}
                    </Link>
                    <Link href={(userData.role === "Admin" || userData.role === "SuperAdmin") ? "/admin/profile" : "/customer/profile"} className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition text-left group">
                      <Settings size={16} className="text-zinc-500 group-hover:text-white transition" /> Pengaturan Akun
                    </Link>
                    <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-zinc-800 transition text-left group">
                      <LogOut size={16} className="group-hover:text-red-300 transition" /> Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base font-semibold tracking-wide text-[#C89B7B] border border-[#C89B7B] rounded-full hover:bg-[#C89B7B] hover:text-black transition-all duration-300">Masuk</Link>
                <Link href="/login?mode=register" className="px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base font-semibold tracking-wide bg-[#C89B7B] text-black rounded-full hover:bg-white transition-all duration-300">Daftar</Link>
              </>
            )}
          </div>
        </div>
      </nav>
  ); 
}