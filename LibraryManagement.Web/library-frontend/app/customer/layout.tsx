"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { ChevronDown, Settings, LogOut, Home, Menu } from "lucide-react";
import toast from "react-hot-toast";
import CustomerSidebar from "@/components/CustomerSidebar";
import NotificationBell from "@/components/NotificationBell";
import { getUserFromToken, clearAuth } from "@/lib/auth";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [userData, setUserData] = useState<{ name: string; email: string } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const user = getUserFromToken();
    if (user) {
      setUserData({ name: user.name, email: user.email });
    } else {
      const storedName = localStorage.getItem("userName");
      const storedEmail = localStorage.getItem("userEmail");
      if (storedName) {
        setUserData({ name: storedName, email: storedEmail || "" });
      }
    }
  }, []);

  useEffect(() => {
    setIsDropdownOpen(false);
    setIsMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isDropdownOpen]);

  const handleLogout = () => {
    clearAuth();
    toast.success("Berhasil logout");
    router.push("/");
  };

  const shortName = userData?.name ? userData.name.split(" ")[0] : "Pembaca";

  return (
    // Wrapper Utama: Wajib h-screen w-full dan overflow-hidden agar tidak scrolling ganda
    <div className="flex h-dvh w-full bg-bg text-white overflow-hidden font-sans">
      
      <CustomerSidebar
        isMobileOpen={isMobileNavOpen}
        onMobileClose={() => setIsMobileNavOpen(false)}
      />

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-bg-2 border-b border-hairline flex items-center px-4 md:px-6 justify-between shrink-0 z-20">
            <div className="flex items-center gap-4 min-w-0">
              <button
                onClick={() => setIsMobileNavOpen(true)}
                className="md:hidden text-zinc-400 hover:text-accent transition shrink-0 p-1"
              >
                <Menu size={22} />
              </button>
              <Link href="/" className="flex items-center gap-3 truncate hover:opacity-80 transition">
                <Image src="/images/logo.png" alt="Logo" width={32} height={32} className="object-contain shrink-0" />
                <h1 className="font-semibold text-zinc-300 hidden sm:block tracking-wide truncate">
                  Titik Pandang
                </h1>
              </Link>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <NotificationBell />

              <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`flex items-center gap-2 md:gap-3 transition ${isDropdownOpen ? "text-accent" : "hover:text-accent"}`}
              >
                <span className="text-sm text-zinc-400 hidden sm:block">
                  Halo, <span className="text-accent font-medium">{shortName}</span>
                </span>
                <div className="w-8 h-8 md:w-9 md:h-9 bg-accent rounded-full flex items-center justify-center text-black font-bold uppercase text-sm">
                  {shortName.charAt(0)}
                </div>
                <ChevronDown size={14} className={`text-zinc-400 transition duration-300 ${isDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 top-full mt-3 w-56 bg-bg-3 border border-hairline rounded-xl shadow-2xl py-2 flex flex-col z-50">
                  {userData && (
                    <div className="px-4 py-3 border-b border-hairline mb-1">
                      <p className="text-white font-semibold truncate text-sm">{userData.name}</p>
                      <p className="text-zinc-400 text-xs truncate mt-0.5">{userData.email}</p>
                    </div>
                  )}
                  <Link href="/" className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition group">
                    <Home size={16} className="text-zinc-500 group-hover:text-white transition" /> Beranda
                  </Link>
                  <Link href="/customer/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition group">
                    <Settings size={16} className="text-zinc-500 group-hover:text-white transition" /> Pengaturan Akun
                  </Link>
                  <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-zinc-800 transition w-full text-left group">
                    <LogOut size={16} className="group-hover:text-red-300 transition" /> Keluar
                  </button>
                </div>
              )}
              </div>
            </div>
        </header>

        {/* Scrollable Main Area */}
        <main className="flex-1 overflow-y-auto bg-bg p-4 md:p-6 w-full custom-scrollbar pb-12 md:pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}