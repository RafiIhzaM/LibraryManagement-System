"use client";

import { useEffect, useState } from "react";
import { Book } from "@/types";
import { deleteBook, getBooks } from "@/services/book";
import { API_BASE_URL, getFullImageUrl } from "@/services/base";
import { Trash2, Plus, Pencil, Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function Home() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>("asc");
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
      const result = await getBooks({
        search: debouncedSearch,
        sortBy: sortBy,
        sortOrder: sortOrder,
        pageNumber: page,
        pageSize: pageSize
      });

      setBooks(result.items);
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
  }, [debouncedSearch, sortBy, sortOrder, page, pageSize]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Yakin ingin menghapus buku ini? Tindakan ini tidak dapat dibatalkan.")) return;
    try {
      await deleteBook(id);
      toast.success("Buku berhasil dihapus!");
      loadData();
    } catch {
      toast.error("Gagal menghapus buku.");
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold font-serif text-[#C89B7B]">Kelola Buku</h1>
        <Link href="/admin/book/create" className="bg-[#C89B7B] text-black px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-white font-semibold transition">
          <Plus size={20} /> Tambah Buku
        </Link>
      </div>

      {/* Toolbar */}
      <div className="bg-[#111111] border border-zinc-800 p-4 rounded-2xl mb-6 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            placeholder="Cari judul, penulis, atau ISBN..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-3 items-center w-full md:w-auto">
          <select
            className="bg-zinc-900 border border-zinc-700 text-zinc-300 p-2 rounded-xl"
            value={sortBy}
            onChange={(e) => handleSort(e.target.value)}
          >
            <option value="title">Sort by Title</option>
            <option value="year">Sort by Year</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-2 border border-zinc-700 rounded-xl hover:bg-zinc-800 text-zinc-400"
            title={sortOrder === 'asc' ? "Ascending" : "Descending"}
          >
            <ArrowUpDown size={20} className={sortOrder === 'desc' ? "transform rotate-180" : ""} />
          </button>

          <select
            className="bg-zinc-900 border border-zinc-700 text-zinc-300 p-2 rounded-xl"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value="5">5 per page</option>
            <option value="10">10 per page</option>
            <option value="20">20 per page</option>
            <option value="50">50 per page</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Memuat buku...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
            {books.map((book) => (
              <div key={book.id} className="bg-[#111111] border border-zinc-800 rounded-2xl p-4 relative group hover:border-zinc-600 transition">
                <img
                  src={book.mainCoverUrl ? getFullImageUrl(book.mainCoverUrl) : "/images/booknotfound.jpg"}
                  alt={book.title}
                  className="h-48 w-full object-cover rounded-xl mb-4"
                />
                <h3 className="font-bold text-lg truncate text-white" title={book.title}>{book.title}</h3>
                <p className="text-sm text-zinc-400 mb-2">{book.authors?.map(a => a.name).join(", ")}</p>
                <div className="flex justify-between items-center mt-4">
                  <span className="text-xs bg-[#C89B7B]/10 text-[#C89B7B] px-2 py-1 rounded-lg">{book.categoryName}</span>
                  <div className="flex gap-2">
                    <Link href={`/admin/book/edit/${book.id}`} className="text-yellow-400 hover:bg-yellow-500/10 p-1.5 rounded-lg transition"><Pencil size={18} /></Link>
                    <button onClick={() => handleDelete(book.id)} className="text-red-400 hover:bg-red-500/10 p-1.5 rounded-lg transition"><Trash2 size={18} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center bg-[#111111] border border-zinc-800 p-4 rounded-2xl">
            <span className="text-sm text-zinc-400">
              Halaman <span className="font-bold text-white">{page}</span> dari <span className="font-bold text-white">{totalPages}</span> (Total {totalCount} buku)
            </span>

            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="flex items-center gap-1 px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} /> Prev
              </button>

              {[...Array(totalPages)].map((_, i) => {
                if (totalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
                return (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded-lg border ${page === i + 1 ? 'bg-[#C89B7B] text-black border-[#C89B7B] font-bold' : 'border-zinc-700 hover:bg-zinc-800 text-zinc-300'}`}
                  >
                    {i + 1}
                  </button>
                );
              })}

              <button
                disabled={page === totalPages || totalPages === 0}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1 px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
