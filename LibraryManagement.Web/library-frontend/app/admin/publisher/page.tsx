"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { getAllPublishers, deletePublisher, Publisher } from "@/services/publisher";

const PAGE_SIZE = 10;

export default function PublisherListPage() {
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const loadData = async () => {
    try {
      const data = await getAllPublishers();
      setPublishers(data);
    } catch {
      // error handled silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Yakin ingin menghapus penerbit ini?")) {
      try {
        await deletePublisher(id);
        alert("Penerbit berhasil dihapus!");
        loadData();
      } catch {
        alert("Gagal menghapus penerbit.");
      }
    }
  };

  const filtered   = publishers.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      {/* Search */}
      <div className="bg-[#111111] border border-zinc-800 p-4 rounded-2xl mb-6">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            placeholder="Cari nama penerbit..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
          />
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-serif text-[#C89B7B]">Kelola Penerbit</h1>
        <Link
          href="/admin/publisher/create"
          className="bg-[#C89B7B] text-black px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-white font-semibold transition"
        >
          <Plus size={20} /> Tambah Penerbit
        </Link>
      </div>

      {loading ? (
        <p className="text-center py-10 text-zinc-500">Memuat data...</p>
      ) : (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden max-w-3xl">
          <table className="w-full text-left">
            <thead className="bg-zinc-900 border-b border-zinc-800">
              <tr>
                <th className="p-4 text-zinc-400 font-semibold">Nama Penerbit</th>
                <th className="p-4 text-zinc-400 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((pub) => (
                <tr key={pub.id} className="border-b border-zinc-800 hover:bg-zinc-900/50 transition">
                  <td className="p-4 text-white font-medium">{pub.name}</td>
                  <td className="p-4 flex justify-end gap-2">
                    <Link
                      href={`/admin/publisher/edit/${pub.id}`}
                      className="p-2 text-yellow-400 bg-yellow-500/10 rounded-lg hover:bg-yellow-500/20 transition"
                    >
                      <Pencil size={16} />
                    </Link>
                    <button
                      onClick={() => handleDelete(pub.id)}
                      className="p-2 text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={2} className="p-4 text-center text-zinc-500">
                    {search ? `Tidak ada penerbit yang cocok dengan "${search}".` : "Belum ada penerbit."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="p-4 border-t border-zinc-800 flex justify-between items-center flex-wrap gap-2">
            <span className="text-sm text-zinc-400">
              Halaman {page} dari {totalPages} ({filtered.length} Penerbit{search && ` ditemukan`})
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"
              >
                <ChevronLeft size={16} />
              </button>
              {[...Array(totalPages)].map((_, i) => {
                if (totalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
                return (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded-lg border ${page === i + 1 ? "bg-[#C89B7B] text-black border-[#C89B7B] font-bold" : "border-zinc-700 hover:bg-zinc-800 text-zinc-300"}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
