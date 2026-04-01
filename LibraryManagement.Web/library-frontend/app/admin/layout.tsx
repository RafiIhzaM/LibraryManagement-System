// app/admin/layout.tsx
import Link from "next/link";
import { LogOut, Book, Users, LayoutDashboard } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const accentColor = "text-[#C89B7B]";

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden">
      
      {/* --- SIDEBAR ADMIN --- */}
      <aside className="w-64 bg-[#111111] border-r border-zinc-800 flex flex-col">
        <div className="p-6 border-b border-zinc-800">
          <h2 className={`text-xl font-bold font-serif ${accentColor}`}>Admin Panel</h2>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/admin/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-800 transition">
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <Link href="/admin/book" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-800 transition">
            <Book size={20} /> Kelola Buku
          </Link>
          <Link href="/admin/author" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-zinc-800 transition">
            <Users size={20} /> Kelola Penulis
          </Link>
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <button className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-red-400 hover:bg-red-950/30 hover:text-red-300 transition text-left">
            <LogOut size={20} /> Keluar
          </button>
        </div>
      </aside>

      {/* --- KONTEN UTAMA (CHILDREN) --- */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar Opsional */}
        <header className="h-16 bg-[#111111] border-b border-zinc-800 flex items-center px-6 justify-between">
            <h1 className="font-semibold text-zinc-300">Griya Literasi Admin</h1>
            {/* Profil Admin di kanan */}
            <div className="w-8 h-8 bg-[#C89B7B] rounded-full"></div>
        </header>

        {/* Halaman (page.tsx) akan di-render di dalam tag <main> ini */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#0a0a0a] p-6">
          {children}
        </main>
      </div>

    </div>
  );
}