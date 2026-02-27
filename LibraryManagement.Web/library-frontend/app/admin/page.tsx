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

  // Helper component to render Number or Loading Skeleton
  const CountDisplay = ({ value }: { value?: number }) => {
    if (loading) return <div className="h-8 w-16 bg-gray-200 animate-pulse rounded"></div>;
    return <p className="text-3xl font-bold text-gray-800">{value ?? 0}</p>;
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8 text-gray-800">Dashboard Overview</h1>

      {/* Kartu Ringkasan (Statistik) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        
        {/* Card Buku */}
        <Link href="/admin/book" className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 text-sm font-medium">Total Books</h3>
            <div className="bg-blue-100 p-2 rounded-lg text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">
              <BookOpen size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalBooks} />
          <p className="text-xs text-green-600 mt-2">Manage your books collection</p>
        </Link>

        {/* Card Author */}
        <Link href="/admin/author" className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 text-sm font-medium">Authors</h3>
            <div className="bg-purple-100 p-2 rounded-lg text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition">
              <Users size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalAuthors} />
        </Link>

        {/* Card Publisher */}
        <Link href="/admin/publisher" className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 text-sm font-medium">Publisher</h3>
            <div className="bg-orange-100 p-2 rounded-lg text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition">
              <Building2 size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalPublishers} />
        </Link>

        {/* Card Genre */}
        <Link href="/admin/genre" className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 text-sm font-medium">Genres</h3>
            <div className="bg-pink-100 p-2 rounded-lg text-pink-600 group-hover:bg-pink-600 group-hover:text-white transition">
              <Tags size={20} />
            </div>
          </div>
          <CountDisplay value={stats?.totalGenres} />
        </Link>

      </div>

      {/* Bagian Bawah */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="text-xl font-bold mb-4">Welcome back!</h2>
        <p className="text-gray-600">
          Silakan pilih menu di sebelah kiri untuk mulai mengelola data perpustakaan Anda.
        </p>
      </div>
    </div>
  );
}