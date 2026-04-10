"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Users, Building2, Tags } from "lucide-react";
import { getDashboardStats, DashboardStats } from "@/services/dashboard";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats()
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const CountDisplay = ({ value }: { value?: number }) => {
    if (loading) return <div className="h-8 w-16 bg-zinc-700 animate-pulse rounded"></div>;
    return <p className="text-3xl font-bold text-white">{value ?? 0}</p>;
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8 font-serif text-[#C89B7B]">Dashboard Overview</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Link href="/admin/book" className="bg-[#111111] border border-zinc-800 p-6 rounded-2xl hover:border-zinc-600 transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-zinc-400 text-sm font-medium">Total Buku</h3>
            <div className="bg-blue-500/10 p-2 rounded-lg text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition">
              <BookOpen size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalBooks} />
          <p className="text-xs text-zinc-500 mt-2">Kelola koleksi buku</p>
        </Link>

        <Link href="/admin/author" className="bg-[#111111] border border-zinc-800 p-6 rounded-2xl hover:border-zinc-600 transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-zinc-400 text-sm font-medium">Penulis</h3>
            <div className="bg-purple-500/10 p-2 rounded-lg text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition">
              <Users size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalAuthors} />
        </Link>

        <Link href="/admin/publisher" className="bg-[#111111] border border-zinc-800 p-6 rounded-2xl hover:border-zinc-600 transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-zinc-400 text-sm font-medium">Penerbit</h3>
            <div className="bg-orange-500/10 p-2 rounded-lg text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition">
              <Building2 size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalPublishers} />
        </Link>

        <Link href="/admin/genre" className="bg-[#111111] border border-zinc-800 p-6 rounded-2xl hover:border-zinc-600 transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-zinc-400 text-sm font-medium">Genre</h3>
            <div className="bg-pink-500/10 p-2 rounded-lg text-pink-400 group-hover:bg-pink-500 group-hover:text-white transition">
              <Tags size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalGenres} />
        </Link>
      </div>

      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-4 text-white">Selamat Datang!</h2>
        <p className="text-zinc-400">
          Silakan pilih menu di sebelah kiri untuk mulai mengelola data perpustakaan Anda.
        </p>
      </div>
    </div>
  );
}
