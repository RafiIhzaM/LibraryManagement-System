"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Loader2, BookOpen, AlertCircle } from "lucide-react";
import { getMyFavorites, toggleFavorite } from "@/services/favorite";
import { API_BASE_URL } from "@/services/base";
import toast from "react-hot-toast";

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const data = await getMyFavorites();
      setFavorites(data);
    } catch (error) {
      toast.error("Gagal memuat buku favorit.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveFavorite = async (bookId: number) => {
    try {
      await toggleFavorite(bookId);
      // Hapus buku dari state langsung agar UI instan merespon
      setFavorites(favorites.filter((book) => book.id !== bookId));
      toast.success("Buku dihapus dari favorit.");
    } catch (error) {
      toast.error("Gagal menghapus favorit.");
    }
  };

  const getFullImageUrl = (urlPath: string) => {
    if (!urlPath) return "/images/booknotfound.jpg";
    if (urlPath.startsWith("http")) return urlPath;
    return `${API_BASE_URL}${urlPath}`;
  };

  if (isLoading) {
    return <div className="p-10 flex justify-center min-h-[60vh] items-center"><Loader2 className="animate-spin text-[#C89B7B] w-10 h-10" /></div>;
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto min-h-screen">
      <div className="mb-10 flex items-center gap-3">
        <Heart className="text-[#C89B7B] fill-[#C89B7B]" size={32} />
        <div>
          <h1 className="text-3xl font-serif font-bold text-white">Buku Favorit</h1>
          <p className="text-zinc-400 text-sm">Daftar buku incaran yang Anda simpan.</p>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
          <AlertCircle size={48} className="text-zinc-600 mb-4" />
          <h3 className="text-white font-bold text-lg mb-1">Favorit Anda Kosong</h3>
          <p className="text-zinc-500 text-sm mb-6">Anda belum menambahkan buku ke daftar ini.</p>
          <Link href="/customer/koleksi" className="bg-[#C89B7B] text-black px-6 py-2.5 font-bold rounded-xl hover:bg-white transition">
            Jelajahi Koleksi
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {favorites.map((book) => (
            <div key={book.id} className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden group flex flex-col">
              {/* Gambar Buku */}
              <Link href={`/customer/koleksi/${book.id}`} className="relative aspect-[3/4] overflow-hidden bg-zinc-900 block">
                <Image 
                  src={getFullImageUrl(book.image)} 
                  alt={book.title} 
                  fill 
                  className="object-cover group-hover:scale-105 transition duration-500" 
                />
              </Link>

              {/* Info Buku & Aksi */}
              <div className="p-4 flex flex-col flex-1">
                <span className="text-[10px] text-[#C89B7B] font-semibold uppercase tracking-wider mb-1">{book.category}</span>
                <Link href={`/customer/koleksi/${book.id}`} className="text-white font-bold text-sm line-clamp-2 hover:text-[#C89B7B] transition mb-1">
                  {book.title}
                </Link>
                <p className="text-xs text-zinc-500 mb-4">{book.author}</p>
                
                <div className="mt-auto pt-4 border-t border-zinc-800 flex gap-2">
                  <Link href={`/customer/koleksi/${book.id}`} className="flex-1 text-center bg-zinc-800 text-white text-xs font-semibold py-2 rounded-lg hover:bg-[#C89B7B] hover:text-black transition">
                    Lihat Detail
                  </Link>
                  <button 
                    onClick={() => handleRemoveFavorite(book.id)}
                    title="Hapus dari Favorit"
                    className="w-8 h-8 flex items-center justify-center bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition"
                  >
                    <Heart size={14} className="fill-current" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}