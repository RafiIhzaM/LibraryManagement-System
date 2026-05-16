"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, Filter, ChevronDown, BookOpen, Check, LayoutGrid, Square, List, Lock } from "lucide-react";
import { getBooks } from "@/services/book";
import { getAllCategories } from "@/services/categories";
import { getAllGenre } from "@/services/genre";
import { Book, PagedResult, OptionItem } from "@/types";
import { getFullImageUrl } from "@/services/base";

type ViewMode = "grid-2" | "grid-1" | "list";

interface KoleksiTemplateProps {
  isCustomer?: boolean;
}

const VIEW_GRID_CLASS: Record<ViewMode, string> = {
  "grid-2": "grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4",
  "grid-1": "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6",
  "list":   "flex flex-col gap-2.5",
};

const VIEW_TOGGLE_BUTTONS: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
  { mode: "grid-2", icon: <LayoutGrid size={16} />, label: "Grid 2" },
  { mode: "grid-1", icon: <Square     size={16} />, label: "Grid 1" },
  { mode: "list",   icon: <List       size={16} />, label: "List"   },
];

export default function KoleksiTemplate({ isCustomer = false }: KoleksiTemplateProps) {
  const searchParams    = useSearchParams();
  const initialGenre    = searchParams.get("genre");
  const initialCategory = searchParams.get("category");

  const [books,           setBooks]           = useState<Book[]>([]);
  const [isLoading,       setIsLoading]       = useState(true);
  const [isFetchingMore,  setIsFetchingMore]  = useState(false);

  // Hydration-safe: default "grid-2" matches server render; localStorage loaded after mount
  const [isMounted,  setIsMounted]  = useState(false);
  const [viewMode,   setViewMode]   = useState<ViewMode>("grid-2");

  const [listKategori, setListKategori] = useState<OptionItem[]>([]);
  const [listGenre,    setListGenre]    = useState<OptionItem[]>([]);

  const [selectedKategori, setSelectedKategori] = useState<string[]>(initialCategory ? [initialCategory] : []);
  const [selectedGenre,    setSelectedGenre]    = useState<string[]>(initialGenre ? [initialGenre] : []);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy,      setSortBy]      = useState("title");
  const [sortOrder,   setSortOrder]   = useState<"asc" | "desc">("asc");
  const [pageNumber,  setPageNumber]  = useState(1);
  const [totalPages,  setTotalPages]  = useState(1);
  const [totalItems,  setTotalItems]  = useState(0);

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Mount: load saved view mode from localStorage (runs only on client)
  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem("koleksiViewMode") as ViewMode | null;
    const valid: ViewMode[] = ["grid-2", "grid-1", "list"];
    if (saved && valid.includes(saved)) setViewMode(saved);
  }, []);

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem("koleksiViewMode", mode);
  };

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [cats, gens] = await Promise.all([getAllCategories(), getAllGenre()]);
        setListKategori(cats);
        setListGenre(gens);
      } catch (error) {
        console.error("Gagal mengambil data filter", error);
      }
    };
    fetchFilters();
  }, []);

  const handleKategoriToggle = (catName: string) => {
    setSelectedKategori(prev =>
      prev.includes(catName) ? prev.filter(item => item !== catName) : [...prev, catName]
    );
  };

  const handleGenreToggle = (genreName: string) => {
    setSelectedGenre(prev =>
      prev.includes(genreName) ? prev.filter(item => item !== genreName) : [...prev, genreName]
    );
  };

  const fetchBooks = async (
    targetPage: number,
    kategori = selectedKategori,
    genre    = selectedGenre,
    search   = searchQuery
  ) => {
    if (targetPage === 1) setIsLoading(true);
    else setIsFetchingMore(true);

    try {
      const result: PagedResult<Book> = await getBooks({
        search,
        sortBy,
        sortOrder,
        pageNumber: targetPage,
        pageSize:   12,
        categories: kategori,
        genres:     genre,
      });

      if (targetPage === 1) setBooks(result.items);
      else setBooks(prev => [...prev, ...result.items]);

      setTotalPages(Math.ceil(result.totalCount / result.pageSize));
      setTotalItems(result.totalCount);
    } catch (error) {
      console.error("Gagal mengambil data buku:", error);
    } finally {
      setIsLoading(false);
      setIsFetchingMore(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    setPageNumber(1);
    fetchBooks(1, selectedKategori, selectedGenre, debouncedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, sortOrder, selectedKategori, selectedGenre, debouncedSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(searchQuery);
  };

  const handleLoadMore = () => {
    const nextPage = pageNumber + 1;
    setPageNumber(nextPage);
    fetchBooks(nextPage, selectedKategori, selectedGenre, debouncedSearch);
  };

  const bookHref = (id: number) =>
    isCustomer ? `/customer/koleksi/${id}` : `/koleksi/${id}`;

  const accentColor   = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

  return (
    <div className={`min-h-screen bg-[#0a0a0a] text-gray-200 font-sans pb-12 ${isCustomer ? "pt-0" : "pt-24"}`}>

      <div className="container mx-auto px-4 md:px-6 mt-6">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── SIDEBAR FILTER ─────────────────────────────────────── */}
          <aside className={`lg:w-1/4 ${isMobileFilterOpen ? "block" : "hidden lg:block"}`}>
            <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6 sticky top-28 shadow-xl">
              <div className="flex items-center gap-2 mb-6 border-b border-zinc-800 pb-4">
                <Filter size={20} className={accentColor} />
                <h2 className="text-lg font-bold text-white">Filter Buku</h2>
              </div>

              <div className="space-y-8">
                {/* Kategori */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider bg-zinc-900/50 p-2 rounded border border-zinc-800/50">
                    Kategori
                  </h3>
                  <div className="space-y-3 px-1">
                    {listKategori.length === 0 ? (
                      <p className="text-xs text-zinc-500">Memuat kategori...</p>
                    ) : (
                      listKategori.map((cat) => {
                        const isChecked = selectedKategori.includes(cat.name);
                        return (
                          <label key={`cat-${cat.id}`} className="flex items-center gap-3 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors duration-200 ${isChecked ? "bg-[#C89B7B] border-[#C89B7B]" : "border-zinc-700 group-hover:border-[#C89B7B]"}`}>
                              {isChecked && <Check size={14} className="text-black font-bold" />}
                              <input type="checkbox" className="hidden" checked={isChecked} onChange={() => handleKategoriToggle(cat.name)} />
                            </div>
                            <span className={`text-sm transition ${isChecked ? "text-white font-medium" : "text-zinc-300 group-hover:text-white"}`}>{cat.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Genre */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider bg-zinc-900/50 p-2 rounded border border-zinc-800/50">
                    Genre
                  </h3>
                  <div className="space-y-3 px-1 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {listGenre.length === 0 ? (
                      <p className="text-xs text-zinc-500">Memuat genre...</p>
                    ) : (
                      listGenre.map((genre) => {
                        const isChecked = selectedGenre.includes(genre.name);
                        return (
                          <label key={`genre-${genre.id}`} className="flex items-center gap-3 cursor-pointer group">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors duration-200 shrink-0 ${isChecked ? "bg-[#C89B7B] border-[#C89B7B]" : "border-zinc-700 group-hover:border-[#C89B7B]"}`}>
                              {isChecked && <Check size={14} className="text-black font-bold" />}
                              <input type="checkbox" className="hidden" checked={isChecked} onChange={() => handleGenreToggle(genre.name)} />
                            </div>
                            <span className={`text-sm transition truncate ${isChecked ? "text-white font-medium" : "text-zinc-300 group-hover:text-white"}`}>{genre.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => { setPageNumber(1); fetchBooks(1); setIsMobileFilterOpen(false); }}
                className={`w-full ${bgAccentColor} text-black font-bold py-3 rounded-xl mt-8 hover:bg-white transition lg:hidden`}
              >
                Terapkan Filter
              </button>
            </div>
          </aside>

          {/* ── MAIN CONTENT ───────────────────────────────────────── */}
          <main className="lg:w-3/4">

            {/* Page title + View Mode Toggle */}
            <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white">Koleksi Buku</h1>
                {!isLoading && (
                  <p className="text-sm text-zinc-500 mt-0.5">{totalItems} buku tersedia</p>
                )}
              </div>

              {/* Only render after mount to avoid hydration mismatch with localStorage */}
              {isMounted && (
                <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
                  {VIEW_TOGGLE_BUTTONS.map(({ mode, icon, label }) => (
                    <button
                      key={mode}
                      onClick={() => handleViewModeChange(mode)}
                      aria-label={label}
                      title={label}
                      className={`p-2 rounded-lg transition-all duration-200 ${
                        viewMode === mode
                          ? "bg-zinc-800 text-[#C89B7B] shadow-sm"
                          : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* TOP BAR: Search & Sort */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
              <button
                onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
                className="md:hidden w-full bg-zinc-900 border border-zinc-700 py-3 rounded-xl flex justify-center items-center gap-2 text-sm font-semibold"
              >
                <Filter size={18} /> Filter Buku
              </button>

              <form onSubmit={handleSearchSubmit} className="relative w-full md:w-1/2">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search size={18} className="text-zinc-500" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, penulis, atau penerbit..."
                  className="w-full bg-[#111111] border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition"
                />
              </form>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <span className="text-sm text-zinc-500 hidden md:block">Urutkan:</span>
                <div className="relative w-full md:w-auto">
                  <select
                    value={`${sortBy}-${sortOrder}`}
                    onChange={(e) => {
                      const [newSortBy, newSortOrder] = e.target.value.split("-");
                      setSortBy(newSortBy);
                      setSortOrder(newSortOrder as "asc" | "desc");
                    }}
                    className="w-full md:w-48 appearance-none bg-[#111111] border border-zinc-800 text-white rounded-xl py-3 pl-4 pr-10 focus:outline-none focus:border-[#C89B7B] transition cursor-pointer text-sm"
                  >
                    <option value="title-asc">Judul (A - Z)</option>
                    <option value="title-desc">Judul (Z - A)</option>
                    <option value="id-desc">Terbaru</option>
                  </select>
                  <ChevronDown size={16} className="absolute right-4 top-1/2 transform -translate-y-1/2 text-zinc-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* ── BOOK LIST ─────────────────────────────────────────── */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
                <BookOpen size={48} className="animate-pulse mb-4 text-[#C89B7B]" />
                <p>Memuat rak buku...</p>
              </div>
            ) : books.length === 0 ? (
              <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-12 text-center">
                <p className="text-zinc-400 text-lg mb-2">Buku tidak ditemukan.</p>
                <p className="text-zinc-600 text-sm">Coba gunakan kata kunci atau filter lain.</p>
              </div>
            ) : (
              /* key=viewMode forces remount → triggers animate-fade-in-up on every switch */
              <div key={viewMode} className={`${VIEW_GRID_CLASS[viewMode]} animate-fade-in-up`}>
                {books.map((book) => (
                  viewMode === "list"
                    ? <ListCard key={book.id} book={book} href={bookHref(book.id)} />
                    : <GridCard key={book.id} book={book} href={bookHref(book.id)} />
                ))}
              </div>
            )}

            {/* Load More */}
            {!isLoading && pageNumber < totalPages && (
              <div className="mt-12 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isFetchingMore}
                  className={`px-8 py-3 rounded-xl font-bold transition flex items-center gap-2 ${bgAccentColor} text-black hover:bg-white disabled:opacity-70 disabled:cursor-not-allowed`}
                >
                  {isFetchingMore ? (
                    <>
                      <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      Memuat...
                    </>
                  ) : "Muat Lebih Banyak"}
                </button>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}

/* ── CARD COMPONENTS ─────────────────────────────────────────────────── */

interface CardProps { book: Book; href: string; }

function GridCard({ book, href }: CardProps) {
  const authorName = book.authors && book.authors.length > 0 ? book.authors[0].name : "Penulis Anonim";
  return (
    <Link href={href} className="group">
      <div className="bg-[#111111] rounded-2xl p-4 border border-zinc-800 hover:border-[#C89B7B] hover:-translate-y-1 transition duration-300 h-full flex flex-col">
        <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden mb-4 bg-zinc-900 border border-zinc-800">
          <Image
            src={book.mainCoverUrl ? getFullImageUrl(book.mainCoverUrl) : "/images/booknotfound.jpg"}
            alt={book.title || "Cover Buku"}
            fill
            unoptimized
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          {book.isLocked && (
            <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-sky-500/90 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full shadow-md">
              <Lock size={9} /> Baca di Tempat
            </span>
          )}
        </div>
        <div className="flex-grow flex flex-col justify-between">
          <div>
            <p className="text-xs text-zinc-500 mb-1 truncate">{authorName}</p>
            <h3 className="text-sm md:text-base font-bold text-white group-hover:text-[#C89B7B] transition line-clamp-2 leading-snug">
              {book.title}
            </h3>
          </div>
          <div className="mt-3">
            <span className="inline-block px-2 py-1 bg-zinc-900 text-zinc-400 text-[10px] rounded uppercase tracking-wider border border-zinc-800">
              {book.categoryName || "Umum"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function ListCard({ book, href }: CardProps) {
  const authorName = book.authors && book.authors.length > 0 ? book.authors[0].name : "Penulis Anonim";
  return (
    <Link href={href} className="group">
      <div className="bg-[#111111] rounded-xl border border-transparent hover:border-zinc-700 hover:bg-zinc-800/80 transition duration-300 flex gap-3 p-3">
        <div className="relative w-16 md:w-20 shrink-0 aspect-[2/3] rounded-md overflow-hidden bg-zinc-900 border border-zinc-800">
          <Image
            src={book.mainCoverUrl ? getFullImageUrl(book.mainCoverUrl) : "/images/booknotfound.jpg"}
            alt={book.title || "Cover Buku"}
            fill
            unoptimized
            className="object-cover"
          />
          {book.isLocked && (
            <span className="absolute top-1 right-1 inline-flex items-center bg-sky-500/90 text-white p-1 rounded-full shadow">
              <Lock size={9} />
            </span>
          )}
        </div>
        <div className="flex flex-col justify-center min-w-0 flex-1">
          <p className="text-xs text-zinc-500 mb-0.5 truncate">{authorName}</p>
          <h3 className="text-sm font-bold text-white group-hover:text-[#C89B7B] transition line-clamp-1 leading-snug">
            {book.title}
          </h3>
          <span className="mt-2 inline-block px-2 py-0.5 bg-zinc-900 text-zinc-400 text-[10px] rounded uppercase tracking-wider border border-zinc-800 w-fit">
            {book.categoryName || "Umum"}
          </span>
        </div>
      </div>
    </Link>
  );
}
