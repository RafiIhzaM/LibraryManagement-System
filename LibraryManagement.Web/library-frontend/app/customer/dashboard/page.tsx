"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import BookCarousel from "@/components/BookCarousel";
import { getPersonalRecommendations, BookRecommendation } from "@/services/recommendation";
import { getUserFromToken } from "@/lib/auth";

export default function CustomerDashboardPage() {
  const [recommendations, setRecommendations] = useState<BookRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    const user = getUserFromToken();
    if (user?.name) setUserName(user.name.split(" ")[0]);

    getPersonalRecommendations()
      .then(setRecommendations)
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-10 pb-12">
      {/* Greeting */}
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6">
        <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Selamat datang kembali</p>
        <h1 className="text-2xl font-serif font-bold text-[#C89B7B]">
          {userName ? `Halo, ${userName}!` : "Halo, Anggota!"}
        </h1>
        <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
          Temukan bacaan berikutnya dari rekomendasi yang dipilihkan khusus untukmu.
        </p>
      </div>

      {/* Personal Recommendations */}
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6">
        <BookCarousel
          title="Pilihan Khusus Untukmu"
          icon={<Sparkles size={15} />}
          books={recommendations}
          isLoading={isLoading}
          isCustomer={true}
        />

        {!isLoading && recommendations.length === 0 && (
          <div className="text-center py-10 text-zinc-600 text-sm">
            Mulai pinjam atau favoritkan buku untuk mendapatkan rekomendasi personal.
          </div>
        )}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Koleksi Buku", desc: "Jelajahi ribuan judul tersedia", href: "/customer/koleksi", icon: "📚" },
          { label: "Buku Saya", desc: "Cek status pinjaman aktif", href: "/customer/buku-saya", icon: "📋" },
          { label: "Favorit", desc: "Daftar wishlist bacaanmu", href: "/customer/favorite", icon: "❤️" },
        ].map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="bg-[#111111] border border-zinc-800 hover:border-zinc-600 rounded-2xl p-5 flex items-center gap-4 transition-colors group"
          >
            <span className="text-2xl">{item.icon}</span>
            <div>
              <p className="text-white font-semibold text-sm group-hover:text-[#C89B7B] transition-colors">{item.label}</p>
              <p className="text-zinc-500 text-xs mt-0.5">{item.desc}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
