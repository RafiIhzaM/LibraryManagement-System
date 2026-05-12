"use client";

import { useEffect, useState } from "react";
import { Author } from "@/services/author";
import { getAuthorsPaged, deleteAuthor } from "@/services/author";
import { getFullImageUrl } from "@/services/base";
import { Trash2, Plus, Pencil, Search, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function AuthorPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const result = await getAuthorsPaged({
        search: debouncedSearch,
        pageNumber: page,
        pageSize: pageSize
      });

      setAuthors(result.items);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
    } catch {
      // error handled silently
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [debouncedSearch, page, pageSize]);

  const handleDelete = async (id: number) => {
    if (confirm("Hapus Author ini?")) {
      try {
        await deleteAuthor(id);
        loadData();
      } catch (err) {
        alert("Gagal hapus author");
      }
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-serif text-[#C89B7B]">Kelola Penulis</h1>
        <Link href="/admin/author/create" className="bg-[#C89B7B] text-black px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-white font-semibold transition">
          <Plus size={20} /> Tambah Penulis
        </Link>
      </div>

      {/* Toolbar */}
      <div className="bg-[#111111] border border-zinc-800 p-4 rounded-2xl mb-6 flex gap-4 items-center">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            placeholder="Cari nama author atau negara..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <p className="text-center py-10 text-zinc-500">Memuat data...</p>
      ) : (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden">
          {/* overflow-x-auto hanya untuk tabel, bukan pagination */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left">
              <thead className="bg-zinc-900 border-b border-zinc-800">
                <tr>
                  <th className="p-4 text-zinc-400 font-semibold whitespace-nowrap">Nama</th>
                  <th className="p-4 text-zinc-400 font-semibold whitespace-nowrap">Negara</th>
                  <th className="p-4 text-zinc-400 font-semibold whitespace-nowrap">Foto</th>
                  <th className="p-4 text-zinc-400 font-semibold text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {authors.map((author) => (
                  <tr key={author.id} className="border-b border-zinc-800 hover:bg-zinc-900/50 transition">
                    <td className="p-4 font-medium text-white">{author.name}</td>
                    <td className="p-4 text-zinc-400 whitespace-nowrap">{author.nationality || "-"}</td>
                    <td className="p-4">
                      {author.CoverImageUrl ? (
                        <img src={getFullImageUrl(author.CoverImageUrl)} alt={author.name} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-zinc-400 text-xs">N/A</div>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/author/edit/${author.id}`} className="p-2 text-yellow-400 bg-yellow-500/10 rounded-lg hover:bg-yellow-500/20 transition"><Pencil size={18}/></Link>
                        <button onClick={() => handleDelete(author.id)} className="p-2 text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition"><Trash2 size={18}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-zinc-800 flex justify-between items-center flex-wrap gap-2">
            <span className="text-sm text-zinc-400">Halaman {page} dari {totalPages} ({totalCount} Penulis)</span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronLeft size={16}/></button>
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
              <button disabled={page === totalPages || totalPages === 0} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronRight size={16}/></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
