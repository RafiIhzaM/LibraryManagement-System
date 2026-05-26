"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, Filter, BookOpen, Lock, Star, LayoutGrid, List } from "lucide-react";
import { getBooks } from "@/services/book";
import { getAllCategories } from "@/services/categories";
import { getAllGenre } from "@/services/genre";
import { Book, PagedResult, OptionItem } from "@/types";
import { getFullImageUrl } from "@/services/base";

interface KoleksiTemplateProps {
  isCustomer?: boolean;
}

export default function KoleksiTemplate({ isCustomer = false }: KoleksiTemplateProps) {
  const searchParams = useSearchParams();
  const initialGenre = searchParams.get("genre");
  const initialCategory = searchParams.get("category");

  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  const [listKategori, setListKategori] = useState<OptionItem[]>([]);
  const [listGenre, setListGenre] = useState<OptionItem[]>([]);

  const [selectedKategori, setSelectedKategori] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedGenre, setSelectedGenre] = useState<string[]>(initialGenre ? [initialGenre] : []);

  const [minRating, setMinRating] = useState<number>(0);
  const [availability, setAvailability] = useState<"" | "available" | "borrowed">("");

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("koleksi:viewMode");
    if (saved === "grid" || saved === "list") setViewMode(saved);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("koleksi:viewMode", viewMode);
  }, [viewMode]);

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
    setSelectedKategori((prev) =>
      prev.includes(catName) ? prev.filter((item) => item !== catName) : [...prev, catName]
    );
  };

  const handleGenreToggle = (genreName: string) => {
    setSelectedGenre((prev) =>
      prev.includes(genreName) ? prev.filter((item) => item !== genreName) : [...prev, genreName]
    );
  };

  const fetchBooks = async (
    targetPage: number,
    kategori = selectedKategori,
    genre = selectedGenre,
    search = searchQuery,
    rating = minRating,
    avail: "" | "available" | "borrowed" = availability
  ) => {
    if (targetPage === 1) setIsLoading(true);
    else setIsFetchingMore(true);

    try {
      const result: PagedResult<Book> = await getBooks({
        search,
        sortBy,
        sortOrder,
        pageNumber: targetPage,
        pageSize: 12,
        categories: kategori,
        genres: genre,
        minRating: rating > 0 ? rating : undefined,
        availability: avail || undefined,
      });

      if (targetPage === 1) setBooks(result.items);
      else setBooks((prev) => [...prev, ...result.items]);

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
    fetchBooks(1, selectedKategori, selectedGenre, debouncedSearch, minRating, availability);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, sortOrder, selectedKategori, selectedGenre, debouncedSearch, minRating, availability]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(searchQuery);
  };

  const handleLoadMore = () => {
    const nextPage = pageNumber + 1;
    setPageNumber(nextPage);
    fetchBooks(nextPage, selectedKategori, selectedGenre, debouncedSearch, minRating, availability);
  };

  const bookHref = (id: number) => (isCustomer ? `/customer/koleksi/${id}` : `/koleksi/${id}`);

  const showingTo = Math.min(books.length, totalItems);

  const homeHref = isCustomer ? "/customer/dashboard" : "/";
  const koleksiHref = isCustomer ? "/customer/koleksi" : "/koleksi";

  return (
    <div className="max-w-[1240px] mx-auto px-8 py-16">
      <div className="font-mono text-[11px] tracking-[2px] uppercase mb-6 flex items-center gap-2">
        <Link href={homeHref} className="text-ink-3 hover:text-accent transition-colors">
          Beranda
        </Link>
        <span className="text-ink-3/50">/</span>
        <Link href={koleksiHref} className="text-accent hover:text-ink transition-colors">
          Koleksi
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-12 md:gap-16 items-end mb-14 pb-8 border-b border-hairline">
        <div>
          <h1 className="font-serif text-5xl md:text-6xl leading-[0.98] font-medium tracking-tightest mb-4">
            Seluruh <em className="italic text-accent font-normal">rak,</em>
            <br />
            dalam satu pandangan.
          </h1>
          <p className="text-[15px] text-ink-2 leading-relaxed max-w-[520px]">
            Telusuri {totalItems.toLocaleString("id-ID")} judul yang kami kurasi dari berbagai genre.
            Pinjam buku fisiknya dengan reservasi online — kami akan menyiapkan di rak khusus saat
            kamu datang.
          </p>
        </div>
        <div className="font-mono text-[11px] tracking-[1.5px] text-ink-2">
          <span className="block font-serif text-4xl md:text-5xl text-ink font-medium tracking-tight leading-none mb-2">
            {totalItems.toLocaleString("id-ID")}
            <em className="italic text-accent font-normal">+</em>
          </span>
          Judul tersedia
        </div>
      </div>

      <button
        onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
        className="md:hidden w-full mb-6 px-5 py-3 border border-hairline font-mono text-[11px] tracking-[2px] uppercase text-ink-2 flex items-center justify-center gap-2"
      >
        <Filter size={14} /> {isMobileFilterOpen ? "Tutup Filter" : "Filter & Pencarian"}
      </button>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-10 md:gap-14">
        {/* ── SIDEBAR FILTER ─────────────────────────────────────── */}
        <aside
          className={`${isMobileFilterOpen ? "block" : "hidden md:block"} md:sticky md:top-24 md:self-start`}
        >
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="mb-8">
            <div
              className="flex items-center gap-2.5 px-4 py-3 border border-hairline"
              style={{ background: "rgba(200,155,123,0.03)" }}
            >
              <Search size={14} className="text-accent" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, penulis..."
                className="bg-transparent border-none text-ink text-[13px] outline-none w-full placeholder:text-ink-3"
              />
            </div>
          </form>

          {/* Kategori */}
          <div className="mb-9">
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4 pb-2 border-b border-hairline">
              Kategori
            </h5>
            <div className="space-y-1">
              {listKategori.length === 0 ? (
                <p className="text-xs text-ink-3">Memuat...</p>
              ) : (
                listKategori.map((cat) => {
                  const isChecked = selectedKategori.includes(cat.name);
                  return (
                    <button
                      key={`cat-${cat.id}`}
                      onClick={() => handleKategoriToggle(cat.name)}
                      className={`flex justify-between items-center w-full py-2 text-[13px] transition-colors ${
                        isChecked ? "text-accent" : "text-ink-2 hover:text-ink"
                      }`}
                    >
                      <span>{cat.name}</span>
                      {isChecked && <span className="text-accent">●</span>}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Genre */}
          <div className="mb-9">
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4 pb-2 border-b border-hairline">
              Genre
            </h5>
            <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-2">
              {listGenre.length === 0 ? (
                <p className="text-xs text-ink-3">Memuat...</p>
              ) : (
                listGenre.map((genre) => {
                  const isChecked = selectedGenre.includes(genre.name);
                  return (
                    <button
                      key={`genre-${genre.id}`}
                      onClick={() => handleGenreToggle(genre.name)}
                      className={`flex justify-between items-center w-full py-2 text-[13px] transition-colors ${
                        isChecked ? "text-accent" : "text-ink-2 hover:text-ink"
                      }`}
                    >
                      <span className="truncate">{genre.name}</span>
                      {isChecked && <span className="text-accent shrink-0 ml-2">●</span>}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Rating */}
          <div className="mb-9">
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4 pb-2 border-b border-hairline">
              Rating Minimum
            </h5>
            <div className="space-y-1">
              {[4, 3, 2, 1].map((r) => {
                const isChecked = minRating === r;
                return (
                  <button
                    key={`rating-${r}`}
                    onClick={() => setMinRating(isChecked ? 0 : r)}
                    className={`flex justify-between items-center w-full py-2 text-[13px] transition-colors ${
                      isChecked ? "text-accent" : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={11}
                            className={
                              s <= r
                                ? isChecked
                                  ? "fill-accent text-accent"
                                  : "fill-ink-2 text-ink-2"
                                : "fill-hairline text-hairline"
                            }
                          />
                        ))}
                      </span>
                      <span className="font-mono text-[10px] tracking-[1px]">& ke atas</span>
                    </span>
                    {isChecked && <span className="text-accent">●</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ketersediaan */}
          <div className="mb-9">
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4 pb-2 border-b border-hairline">
              Ketersediaan
            </h5>
            <div className="space-y-1">
              {[
                { value: "available" as const, label: "Tersedia" },
                { value: "borrowed" as const, label: "Sedang Dipinjam" },
              ].map((opt) => {
                const isChecked = availability === opt.value;
                return (
                  <button
                    key={`avail-${opt.value}`}
                    onClick={() => setAvailability(isChecked ? "" : opt.value)}
                    className={`flex justify-between items-center w-full py-2 text-[13px] transition-colors ${
                      isChecked ? "text-accent" : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full ${
                          opt.value === "available" ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {opt.label}
                    </span>
                    {isChecked && <span className="text-accent">●</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {(selectedKategori.length > 0 || selectedGenre.length > 0 || minRating > 0 || availability) && (
            <button
              onClick={() => {
                setSelectedKategori([]);
                setSelectedGenre([]);
                setMinRating(0);
                setAvailability("");
              }}
              className="w-full py-2.5 border border-hairline font-mono text-[10px] tracking-[2px] text-ink-3 uppercase hover:text-accent hover:border-accent transition-colors"
            >
              Hapus Filter
            </button>
          )}
        </aside>

        {/* ── MAIN GRID ───────────────────────────────────────── */}
        <main>
          {/* Toolbar */}
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8 pb-4 border-b border-hairline">
            <div className="font-mono text-[11px] tracking-[1.5px] text-ink-3">
              Menampilkan{" "}
              <em className="italic text-accent font-serif not-italic" style={{ fontStyle: "italic" }}>
                {showingTo}
              </em>{" "}
              dari{" "}
              <em className="italic text-accent font-serif not-italic" style={{ fontStyle: "italic" }}>
                {totalItems.toLocaleString("id-ID")}
              </em>{" "}
              judul
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-1">
                <SortPill
                  label="Judul A-Z"
                  active={sortBy === "title" && sortOrder === "asc"}
                  onClick={() => {
                    setSortBy("title");
                    setSortOrder("asc");
                  }}
                />
                <SortPill
                  label="Judul Z-A"
                  active={sortBy === "title" && sortOrder === "desc"}
                  onClick={() => {
                    setSortBy("title");
                    setSortOrder("desc");
                  }}
                />
                <SortPill
                  label="Terbaru"
                  active={sortBy === "id" && sortOrder === "desc"}
                  onClick={() => {
                    setSortBy("id");
                    setSortOrder("desc");
                  }}
                />
              </div>
              <div className="flex border border-hairline">
                <button
                  onClick={() => setViewMode("grid")}
                  aria-label="Tampilan grid"
                  className={`p-2 transition-colors ${
                    viewMode === "grid"
                      ? "bg-accent-soft text-accent"
                      : "text-ink-3 hover:text-ink"
                  }`}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  aria-label="Tampilan list"
                  className={`p-2 border-l border-hairline transition-colors ${
                    viewMode === "list"
                      ? "bg-accent-soft text-accent"
                      : "text-ink-3 hover:text-ink"
                  }`}
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Book list */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-ink-3">
              <BookOpen size={32} className="animate-pulse mb-4 text-accent" />
              <p className="font-mono text-[11px] tracking-[2px] uppercase">Memuat rak buku...</p>
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-24 border border-hairline">
              <p className="font-serif italic text-2xl text-ink-3 mb-2">Buku tidak ditemukan.</p>
              <p className="text-ink-3 text-sm">Coba gunakan kata kunci atau filter lain.</p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-5 gap-y-8">
              {books.map((book) => (
                <KoleksiBookCard key={book.id} book={book} href={bookHref(book.id)} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-hairline border-y border-hairline">
              {books.map((book) => (
                <KoleksiBookRow key={book.id} book={book} href={bookHref(book.id)} />
              ))}
            </div>
          )}

          {/* Load More */}
          {!isLoading && pageNumber < totalPages && (
            <div className="mt-14 flex justify-center">
              <button
                onClick={handleLoadMore}
                disabled={isFetchingMore}
                className="px-8 py-4 bg-accent text-bg font-mono text-[11px] tracking-[2.5px] uppercase font-medium hover:bg-ink transition-colors disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {isFetchingMore ? (
                  <>
                    <div className="w-3 h-3 border-2 border-bg border-t-transparent rounded-full animate-spin" />
                    Memuat...
                  </>
                ) : (
                  "Muat Lebih Banyak"
                )}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SortPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-2 font-mono text-[10px] tracking-[1.5px] uppercase border transition-colors ${
        active
          ? "text-accent border-hairline bg-accent-soft"
          : "text-ink-2 border-transparent hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}

function KoleksiBookRow({ book, href }: { book: Book; href: string }) {
  const authorName =
    book.authors && book.authors.length > 0 ? book.authors[0].name : "Penulis Anonim";
  const rating = Number(book.averageRating);

  return (
    <Link href={href} className="group flex gap-5 sm:gap-6 py-5 hover:bg-accent-soft/30 transition-colors px-2 sm:px-3">
      <div className="relative w-[72px] sm:w-[88px] aspect-[2/3] border border-hairline bg-bg-3 overflow-hidden shrink-0 transition-colors duration-300 group-hover:border-accent">
        <Image
          src={book.mainCoverUrl ? getFullImageUrl(book.mainCoverUrl) : "/images/booknotfound.jpg"}
          alt={book.title || "Cover Buku"}
          fill
          unoptimized
          sizes="88px"
          className="object-cover"
        />
        {book.isLocked && (
          <span
            className="absolute top-1 left-1 px-1.5 py-0.5 backdrop-blur-sm font-mono text-[7px] tracking-[1px] text-accent uppercase inline-flex items-center gap-0.5"
            style={{ background: "rgba(13,9,8,0.85)" }}
          >
            <Lock size={7} />
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="font-mono text-[9px] tracking-[1.5px] text-accent uppercase mb-1.5">
          {book.categoryName || "Umum"}
        </div>
        <div className="font-serif text-lg sm:text-xl leading-tight text-ink font-medium mb-1 line-clamp-2 group-hover:text-accent transition-colors">
          {book.title}
        </div>
        <div className="text-[12px] text-ink-2 truncate mb-2">{authorName}</div>
        <div className="mt-auto flex items-center gap-4 flex-wrap">
          {book.reviewCount > 0 && (
            <span className="font-mono text-[10px] text-ink-3 tracking-[1px]">
              <span className="text-accent">
                {"★".repeat(Math.round(rating))}
                {"☆".repeat(5 - Math.round(rating))}
              </span>{" "}
              {rating.toFixed(1)} · {book.reviewCount} ulasan
            </span>
          )}
          {book.isLocked && (
            <span className="font-mono text-[10px] tracking-[1px] text-accent uppercase">
              Baca di Tempat
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function KoleksiBookCard({ book, href }: { book: Book; href: string }) {
  const authorName =
    book.authors && book.authors.length > 0 ? book.authors[0].name : "Penulis Anonim";

  return (
    <Link href={href} className="group block">
      <div className="relative aspect-[2/3] border border-hairline bg-bg-3 overflow-hidden transition-colors duration-300 group-hover:border-accent">
        <Image
          src={book.mainCoverUrl ? getFullImageUrl(book.mainCoverUrl) : "/images/booknotfound.jpg"}
          alt={book.title || "Cover Buku"}
          fill
          unoptimized
          sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover"
        />
        {book.isLocked && (
          <span
            className="absolute top-2.5 left-2.5 px-2 py-1 backdrop-blur-sm font-mono text-[8px] tracking-[1.5px] text-accent uppercase inline-flex items-center gap-1"
            style={{ background: "rgba(13,9,8,0.85)" }}
          >
            <Lock size={9} /> Baca di Tempat
          </span>
        )}
      </div>
      <div className="mt-3.5">
        <div className="font-mono text-[9px] tracking-[1.5px] text-accent uppercase mb-1.5">
          {book.categoryName || "Umum"}
        </div>
        <div className="font-serif text-base leading-tight text-ink font-medium mb-1 line-clamp-2 group-hover:text-accent transition-colors">
          {book.title}
        </div>
        <div className="text-[11.5px] text-ink-3 truncate">{authorName}</div>
        {book.reviewCount > 0 && (
          <div className="mt-2.5 flex justify-between items-center">
            <span className="text-[10px] text-accent tracking-[1px]">
              {"★".repeat(Math.round(Number(book.averageRating)))}
              {"☆".repeat(5 - Math.round(Number(book.averageRating)))}
            </span>
            <span className="font-mono text-[10px] text-ink-3">
              {Number(book.averageRating).toFixed(1)} · {book.reviewCount}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
