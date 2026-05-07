"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { API_BASE_URL, getFullImageUrl } from "@/services/base";

interface DailyBook {
  id: number;
  title: string;
  author: string;
  image?: string;
}

export default function FeaturedBooks() {
  const [featuredBooks, setFeaturedBooks] = useState<DailyBook[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);

  useEffect(() => {
    const fetchDailyBooks = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/book/daily-picks`);
        if (response.ok) {
          const data = await response.json();
          setFeaturedBooks(data);
        }
      } catch (error) {
        console.error("Gagal mengambil buku pilihan harian:", error);
      } finally {
        setIsLoadingBooks(false);
      }
    };

    fetchDailyBooks();
  }, []);

  if (isLoadingBooks) {
    return (
      <div className="flex justify-center text-[#C89B7B] font-serif">
        Mencari buku terbaik di rak...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
      {featuredBooks.map((book) => (
        <Link key={book.id} href={`/koleksi/${book.id}`} className="bg-[#161616] p-6 rounded-2xl border border-gray-800 hover:border-[#C89B7B] transition duration-300 relative group flex flex-col items-center">
          <button className="absolute top-6 right-6 text-gray-500 hover:text-red-500 transition z-20">
            <Heart size={24} />
          </button>

          <div className="relative w-full h-72 mb-6 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-800 p-2 shadow-xl">
            {book.image ? (
              <Image
                src={getFullImageUrl(book.image)}
                alt={book.title}
                fill
                className="object-contain p-2 z-10 group-hover:scale-105 transition duration-500"
              />
            ) : (
              <Image
                src="/images/booknotfound.jpg"
                alt="Gambar buku tidak tersedia"
                fill
                className="object-contain p-2 z-10 group-hover:scale-105 transition duration-500 opacity-60"
              />
            )}
          </div>

          <div className="text-center space-y-2 mt-auto">
            <h3 className="text-xl font-bold text-white group-hover:text-[#C89B7B] transition line-clamp-2">
              {book.title}
            </h3>
            <p className="text-gray-400 text-sm">
              by {book.author}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
