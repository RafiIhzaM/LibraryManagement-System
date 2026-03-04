"use client";

import { useEffect, useState } from "react";
import { Author } from "@/services/author"; // Sesuaikan path interface Author
import { getAuthorsPaged, deleteAuthor } from "@/services/author";
import { Trash2, Plus, Pencil, Search, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function AuthorPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);

  // State Filter & Paging
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Debounce
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  // Load Data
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
    } catch (error) {
      console.error(error);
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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Authors Management</h1>
          <Link href="/admin/author/create" className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
            <Plus size={20} /> New Author
          </Link>
        </div>

        {/* Toolbar: Search */}
        <div className="bg-white p-4 rounded-xl shadow-sm border mb-6 flex gap-4 items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Cari nama author atau negara..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* List Authors */}
        {loading ? (
          <p className="text-center py-10">Loading...</p>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Nationality</th>
                  <th className="p-4">Photo</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {authors.map((author) => (
                  <tr key={author.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-medium">{author.name}</td>
                    <td className="p-4 text-gray-600">{author.nationality || "-"}</td>
                    <td className="p-4">
                      {author.CoverImageUrl ? (
                        <img src={author.CoverImageUrl} alt={author.name} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xs">No Pic</div>
                      )}
                    </td>
                    <td className="p-4 text-right">
                       <div className="flex justify-end gap-2">
                          <Link href={`/admin/author/edit/${author.id}`} className="p-2 text-yellow-600 bg-yellow-50 rounded hover:bg-yellow-100"><Pencil size={18}/></Link>
                          <button onClick={() => handleDelete(author.id)} className="p-2 text-red-600 bg-red-50 rounded hover:bg-red-100"><Trash2 size={18}/></button>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* Pagination Controls */}
            <div className="p-4 border-t flex justify-between items-center bg-gray-50">
                <span className="text-sm text-gray-600">Page {page} of {totalPages} ({totalCount} Authors)</span>
                <div className="flex gap-2">
                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50"><ChevronLeft size={16}/></button>
                    <button disabled={page === totalPages || totalPages === 0} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50"><ChevronRight size={16}/></button>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}