"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, Star, BookOpen } from "lucide-react";
import { getTopBooks, TopBorrowedItem, TopRatedItem, TopBooksPeriod } from "@/services/dashboard";
import { getFullImageUrl } from "@/services/base";

const PERIODS: { value: TopBooksPeriod; label: string }[] = [
  { value: "1m", label: "1 Bulan" },
  { value: "3m", label: "3 Bulan" },
  { value: "all", label: "Semua" },
];

const PERIOD_LABEL: Record<TopBooksPeriod, string> = {
  "1m": "bulan ini",
  "3m": "3 bulan ini",
  "all": "semua waktu",
};

const MEDAL_COLORS = ["text-yellow-400", "text-zinc-300", "text-amber-600"];

function RankBadge({ rank }: { rank: number }) {
  return (
    <span className={`w-6 text-center text-sm font-bold shrink-0 ${MEDAL_COLORS[rank - 1] ?? "text-zinc-500"}`}>
      {rank}
    </span>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3 animate-pulse">
      <div className="w-6 h-4 bg-zinc-800 rounded shrink-0" />
      <div className="w-10 h-14 bg-zinc-800 rounded-lg shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-3 bg-zinc-800 rounded w-3/4" />
        <div className="h-3 bg-zinc-800 rounded w-1/2" />
      </div>
      <div className="h-6 w-24 bg-zinc-800 rounded-full shrink-0" />
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-zinc-600 gap-2">
      {icon}
      <p className="text-sm">{message}</p>
    </div>
  );
}

function BorrowedColumn({
  items,
  isLoading,
  period,
}: {
  items: TopBorrowedItem[];
  isLoading: boolean;
  period: TopBooksPeriod;
}) {
  return (
    <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-5">
        <div className="p-1.5 rounded-lg bg-amber-500/10">
          <TrendingUp size={16} className="text-amber-400" />
        </div>
        <h3 className="text-sm font-bold text-white uppercase tracking-widest">Buku Terlaris</h3>
      </div>

      <div
        className="divide-y divide-zinc-800/60 transition-opacity duration-300"
        style={{ opacity: isLoading ? 0.4 : 1 }}
      >
        {isLoading ? (
          [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={28} />}
            message={`Belum ada peminjaman ${PERIOD_LABEL[period]}`}
          />
        ) : (
          items.map((book, i) => (
            <Link
              key={book.id}
              href={`/admin/book/edit/${book.id}`}
              className="flex items-center gap-3 py-3 hover:bg-zinc-800/50 -mx-2 px-2 rounded-xl transition-colors group"
            >
              <RankBadge rank={i + 1} />
              <div className="w-10 h-14 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 shrink-0">
                <img
                  src={getFullImageUrl(book.mainCoverUrl) || "/images/booknotfound.jpg"}
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate group-hover:text-[#C89B7B] transition-colors">
                  {book.title}
                </p>
                <p className="text-zinc-500 text-xs truncate">{book.authorName}</p>
              </div>
              <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 whitespace-nowrap">
                {book.totalBorrows}x{" "}
                <span className="text-amber-400/70 font-normal">
                  {period === "all" ? "dipinjam" : `dipinjam ${PERIOD_LABEL[period]}`}
                </span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

function RatedColumn({
  items,
  isLoading,
  period,
}: {
  items: TopRatedItem[];
  isLoading: boolean;
  period: TopBooksPeriod;
}) {
  return (
    <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-5">
        <div className="p-1.5 rounded-lg bg-amber-500/10">
          <Star size={16} className="text-amber-400" />
        </div>
        <h3 className="text-sm font-bold text-white uppercase tracking-widest">Rating Tertinggi</h3>
        <span className="text-zinc-600 text-xs font-normal normal-case tracking-normal">(min. 2 ulasan)</span>
      </div>

      <div
        className="divide-y divide-zinc-800/60 transition-opacity duration-300"
        style={{ opacity: isLoading ? 0.4 : 1 }}
      >
        {isLoading ? (
          [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Star size={28} />}
            message={`Belum cukup ulasan ${PERIOD_LABEL[period]}`}
          />
        ) : (
          items.map((book, i) => (
            <Link
              key={book.id}
              href={`/admin/book/edit/${book.id}`}
              className="flex items-center gap-3 py-3 hover:bg-zinc-800/50 -mx-2 px-2 rounded-xl transition-colors group"
            >
              <RankBadge rank={i + 1} />
              <div className="w-10 h-14 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 shrink-0">
                <img
                  src={getFullImageUrl(book.mainCoverUrl) || "/images/booknotfound.jpg"}
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate group-hover:text-[#C89B7B] transition-colors">
                  {book.title}
                </p>
                <p className="text-zinc-500 text-xs truncate">{book.authorName}</p>
              </div>
              <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 whitespace-nowrap">
                ⭐ {book.averageRating.toFixed(1)}{" "}
                <span className="text-zinc-500 font-normal">
                  ({book.reviewCount} {period === "all" ? "ulasan" : "ulasan baru"})
                </span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export default function TopBooksWidget() {
  const [period, setPeriod] = useState<TopBooksPeriod>("all");
  const [topBorrowed, setTopBorrowed] = useState<TopBorrowedItem[]>([]);
  const [topRated, setTopRated] = useState<TopRatedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    getTopBooks(period)
      .then((data) => {
        setTopBorrowed(data.topBorrowed);
        setTopRated(data.topRated);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [period]);

  return (
    <div>
      {/* Filter Pills */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-widest">Statistik Buku</h2>
        <div className="flex gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                period === p.value
                  ? "bg-[#C89B7B] text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BorrowedColumn items={topBorrowed} isLoading={isLoading} period={period} />
        <RatedColumn items={topRated} isLoading={isLoading} period={period} />
      </div>
    </div>
  );
}
