"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, User, Globe, BookOpen, Star, Book as BookIcon } from "lucide-react";
import { getAuthorById, Author } from "@/services/author";
import { getBooks } from "@/services/book";
import { getFullImageUrl } from "@/services/base";
import { Book } from "@/types";

interface AuthorProfileTemplateProps {
  authorId: string;
  isCustomer?: boolean;
}

export default function AuthorProfileTemplate({ authorId, isCustomer = false }: AuthorProfileTemplateProps) {
  const router = useRouter();
  const [author, setAuthor] = useState<Author | null>(null);
  const [authorBooks, setAuthorBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAuthorData = async () => {
      try {
        const authorData = await getAuthorById(Number(authorId));
        setAuthor(authorData);

        const searchName = authorData.name || authorData.name || "";
        const booksData = await getBooks({ search: searchName });
        
        const filteredBooks = booksData.items.filter(b => 
            b.authors.some(a => a.id === Number(authorId))
        );
        setAuthorBooks(filteredBooks.length > 0 ? filteredBooks : booksData.items);
      } catch (error) {
        console.error("Gagal memuat profil penulis:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAuthorData();
  }, [authorId]);

  if (isLoading) {
    return (
      <div className={`flex flex-col items-center justify-center min-h-[60vh] text-[#C89B7B] ${!isCustomer ? "pt-32 md:pt-40" : "pt-10"}`}>
        <User size={40} className="animate-pulse mb-3" />
        <p className="font-serif tracking-widest uppercase text-xs text-zinc-500">Mencari Penulis...</p>
      </div>
    );
  }

  if (!author) {
    return <div className={`text-center py-20 text-white ${!isCustomer ? "pt-32 md:pt-40" : "pt-10"}`}>Penulis tidak ditemukan.</div>;
  }

  const authorName = author.name || author.name || "Penulis Anonim";
  const coverUrl = author.CoverImageUrl || author.CoverImageUrl;

  return (
    <div className={`text-gray-200 font-sans pb-24 w-full max-w-5xl mx-auto px-4 sm:px-6 
      ${!isCustomer ? "pt-32 sm:pt-40" : "pt-4 sm:pt-8"}
    `}>
      
      {/* ── BREADCRUMB ── */}
      <nav className="flex items-center mb-6">
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-[#C89B7B] transition-colors py-2 px-4 bg-zinc-900/40 rounded-full border border-zinc-800/60 hover:bg-zinc-800"
        >
          <ArrowLeft size={14} /> Kembali
        </button>
      </nav>

      {/* ── HERO PROFILE SECTION ── */}
      <div className="bg-[#111111] border border-zinc-800 rounded-[2rem] overflow-hidden shadow-2xl mb-12 relative isolation-auto">
        <div className="h-32 md:h-48 bg-gradient-to-r from-zinc-800 via-[#2a211a] to-zinc-900 relative border-b border-zinc-800/50">
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#C89B7B]/40 to-transparent"></div>
        </div>

        <div className="px-6 md:px-12 pb-8 md:pb-12 relative z-10">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end -mt-16 md:-mt-20 mb-8">
            <div className="w-32 h-32 md:w-40 md:h-40 shrink-0 bg-[#0a0a0a] rounded-full border-[6px] border-[#111111] overflow-hidden shadow-2xl flex items-center justify-center relative">
              {coverUrl ? (
                <Image src={getFullImageUrl(coverUrl)} alt={authorName} fill unoptimized className="object-cover" />
              ) : (
                <User size={50} className="text-zinc-600" />
              )}
            </div>

            <div className="flex-1 text-center md:text-left pt-2 md:pt-0">
              <h1 className="font-serif text-3xl md:text-4xl font-bold text-white mb-3 tracking-tight drop-shadow-md">
                {authorName}
              </h1>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs md:text-sm font-medium text-zinc-300">
                {author.nationality && (
                  <span className="flex items-center gap-1.5 bg-[#C89B7B]/10 text-[#C89B7B] px-3.5 py-1.5 rounded-full border border-[#C89B7B]/20">
                    <Globe size={14} /> {author.nationality}
                  </span>
                )}
                <span className="flex items-center gap-1.5 bg-zinc-800/80 px-3.5 py-1.5 rounded-full border border-zinc-700">
                  <BookOpen size={14} className="text-[#C89B7B]" /> {authorBooks.length} Buku Tersedia
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#0a0a0a]/50 rounded-2xl p-6 md:p-8 border border-zinc-800/50">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
               Biografi Penulis
            </h3>
            <p className="text-zinc-300 text-sm leading-relaxed text-justify whitespace-pre-line">
              {(author.profile || author.profile) ? (author.profile || author.profile) : "Belum ada biografi yang ditulis untuk penulis ini."}
            </p>
          </div>
        </div>
      </div>

      {/* ── CAROUSEL BUKU ── */}
      <div className="bg-[#111111] p-6 md:p-8 rounded-[2rem] border border-zinc-800 shadow-2xl">
        <div className="flex items-center justify-between mb-6 border-b border-zinc-800 pb-4">
          <h2 className="text-lg md:text-xl font-serif font-bold text-white flex items-center gap-2">
            <BookIcon size={20} className="text-[#C89B7B]" /> Karya {authorName}
          </h2>
        </div>

        {authorBooks.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm bg-zinc-900/30 rounded-2xl border border-zinc-800/50 border-dashed">
                Belum ada buku karya penulis ini di dalam katalog perpustakaan.
            </div>
        ) : (
            <div className="flex gap-4 md:gap-6 overflow-x-auto pb-4 snap-x snap-mandatory custom-scrollbar">
                {authorBooks.map((book) => (
                    <Link 
                        href={isCustomer ? `/customer/koleksi/${book.id}` : `/koleksi/${book.id}`} 
                        key={book.id} 
                        className="shrink-0 w-[140px] md:w-[160px] group snap-start block"
                    >
                        <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden shadow-lg border border-zinc-800 mb-3 group-hover:border-[#C89B7B] transition-all duration-300 group-hover:-translate-y-1">
                            {book.mainCoverUrl ? (
                                <Image src={getFullImageUrl(book.mainCoverUrl)} alt={book.title} fill unoptimized className="object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                                <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center">
                                    <BookIcon size={30} className="text-zinc-700" />
                                </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>
                        <h3 className="font-semibold text-white text-sm line-clamp-2 leading-snug group-hover:text-[#C89B7B] transition-colors mb-1.5" title={book.title}>
                            {book.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-zinc-400 bg-zinc-900 w-fit px-2 py-1 rounded-md border border-zinc-800">
                            <Star size={12} className="fill-[#C89B7B] text-[#C89B7B]" />
                            <span className="font-medium">{book.averageRating > 0 ? Number(book.averageRating).toFixed(1) : "0.0"}</span>
                        </div>
                    </Link>
                ))}
            </div>
        )}
      </div>

    </div>
  );
}