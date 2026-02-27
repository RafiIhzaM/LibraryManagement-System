// src/components/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Library, 
  BookOpen, 
  Users, 
  Building2, 
  Tags, 
  LayoutDashboard 
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();

  const menuItems = [
    { name: "Dashboard", href: "/admin/", icon: LayoutDashboard },
    { name: "Books", href: "/admin/book", icon: BookOpen }, // URL sesuai folder 'book' Anda
    { name: "Publishers", href: "/admin/publisher", icon: Building2 },
    { name: "Authors", href: "/admin/author", icon: Users },
    { name: "Genres", href: "/admin/genre", icon: Tags },
    { name: "Import Book", href: "/admin/importBook", icon: Tags },
  ];

  return (
    <aside className="w-64 bg-white border-r h-screen fixed left-0 top-0 overflow-y-auto flex flex-col">
      {/* Logo Area */}
      <div className="p-6 flex items-center gap-2 border-b">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Library className="text-white w-6 h-6" />
        </div>
        <span className="text-xl font-bold text-gray-800">MyLibrary</span>
      </div>

      {/* Menu Links */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          // Cek apakah URL saat ini berawalan dengan href menu
          // Khusus dashboard ('/'), harus sama persis
          const isActive = 
            item.href === "/" 
              ? pathname === "/" 
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
                isActive
                  ? "bg-blue-50 text-blue-700 font-medium" // Style saat aktif
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900" // Style biasa
              }`}
            >
              <item.icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Area (Opsional) */}
      <div className="p-4 border-t text-xs text-gray-400 text-center">
        &copy; 2026 Library App
      </div>
    </aside>
  );
}