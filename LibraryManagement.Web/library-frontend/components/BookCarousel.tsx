"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { BookRecommendation } from "@/services/recommendation";
import { getFullImageUrl } from "@/services/base";

interface BookCarouselProps {
  title: string;
  icon: React.ReactNode;
  books: BookRecommendation[];
  isLoading: boolean;
  isCustomer?: boolean;
}

export default function BookCarousel({
  title,
  icon,
  books,
  isLoading,
  isCustomer = true,
}: BookCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  if (!isLoading && books.length === 0) return null;

  const basePath = isCustomer ? "/customer/koleksi" : "/koleksi";

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest">
          <span className="text-[#C89B7B]">{icon}</span>
          {title}
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => scroll("left")}
            className="p-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-zinc-400 transition-colors"
            aria-label="Scroll kiri"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-zinc-400 transition-colors"
            aria-label="Scroll kanan"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex gap-4 overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="shrink-0 w-36 animate-pulse">
              <div className="h-52 bg-zinc-800 rounded-xl mb-3" />
              <div className="h-3 bg-zinc-800 rounded mb-2 w-full" />
              <div className="h-3 bg-zinc-800 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scroll-smooth custom-scrollbar pb-3"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {books.map((book) => (
            <Link
              key={book.id}
              href={`${basePath}/${book.id}`}
              className="group shrink-0 w-36"
              style={{ scrollSnapAlign: "start" }}
            >
              <div className="relative h-52 rounded-xl overflow-hidden border border-zinc-800 group-hover:border-[#C89B7B]/50 transition-all duration-300 mb-3">
                <img
                  src={getFullImageUrl(book.mainCoverUrl) || "/images/booknotfound.jpg"}
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {book.averageRating > 0 && (
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/70 backdrop-blur-sm text-[#C89B7B] text-xs px-1.5 py-0.5 rounded-md">
                    <Star size={10} className="fill-[#C89B7B]" />
                    {book.averageRating.toFixed(1)}
                  </div>
                )}
              </div>
              <p className="text-white text-xs font-semibold line-clamp-2 leading-snug mb-1 group-hover:text-[#C89B7B] transition-colors">
                {book.title}
              </p>
              <p className="text-zinc-500 text-xs truncate">{book.authorName}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
