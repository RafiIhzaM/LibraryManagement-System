"use client";

import { useEffect, useState } from "react";
import { Book } from "@/types";
import { deleteBook, getBooks } from "@/services/book";
import { Trash2, Plus, Pencil, Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import Link from "next/link";

export default function Home() {
  // --- STATE ---
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk Filter & Paging
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Debounce Search (Agar tidak hit API setiap ketik huruf)
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  // Effect untuk Debounce Search (Delay 500ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset ke halaman 1 jika search berubah
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  // Function Load Data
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
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // Reload saat parameter berubah
  useEffect(() => {
    loadData();
  }, [debouncedSearch, sortBy, sortOrder, page, pageSize]);

  // Handler Sort
  const handleSort = (field: string) => {
    if (sortBy === field) {
      // Jika klik field yg sama, toggle asc/desc
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-3xl font-bold text-gray-800">My Library</h1>
          <Link href="/admin/book/create" className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
            <Plus size={20} /> Add Book
          </Link>
        </div>

        {/* --- TOOLBAR: SEARCH, SORT, PAGE SIZE --- */}
        <div className="bg-white p-4 rounded-xl shadow-sm border mb-6 flex flex-col md:flex-row gap-4 justify-between items-center">
          
          {/* 1. Search Bar */}
          <div className="relative w-full md:w-1/3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Cari judul, penulis, atau ISBN..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-4 items-center w-full md:w-auto">
            {/* 2. Sort Dropdown */}
            <select 
              className="border p-2 rounded-lg bg-white"
              value={sortBy}
              onChange={(e) => handleSort(e.target.value)}
            >
              <option value="title">Sort by Title</option>
              <option value="year">Sort by Edition/Year</option>
            </select>
            
            {/* Tombol Asc/Desc */}
            <button 
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-2 border rounded-lg hover:bg-gray-100"
              title={sortOrder === 'asc' ? "Ascending" : "Descending"}
            >
              <ArrowUpDown size={20} className={sortOrder === 'desc' ? "transform rotate-180" : ""} />
            </button>

            {/* 3. Page Size Dropdown */}
            <select 
              className="border p-2 rounded-lg bg-white"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1); // Reset ke hal 1
              }}
            >
              <option value="5">5 per page</option>
              <option value="10">10 per page</option>
              <option value="20">20 per page</option>
              <option value="50">50 per page</option>
            </select>
          </div>
        </div>

        {/* --- DATA GRID --- */}
        {loading ? (
          <div className="text-center py-20">Loading books...</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
              {books.map((book) => (
                <div key={book.id} className="bg-white rounded-xl shadow-sm border p-4 relative group hover:shadow-md transition">
                   <img 
                      src={book.mainCoverUrl || "https://via.placeholder.com/150"} 
                      alt={book.title} 
                      className="h-48 w-full object-cover rounded-md mb-4"
                   />
                   <h3 className="font-bold text-lg truncate" title={book.title}>{book.title}</h3>
                   <p className="text-sm text-gray-500 mb-2">{book.authors?.map(a => a.name).join(", ")}</p>
                   <div className="flex justify-between items-center mt-4">
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">{book.categoryName}</span>
                      <div className="flex gap-2">
                        <Link href={`/admin/book/edit/${book.id}`} className="text-yellow-600 hover:bg-yellow-100 p-1 rounded"><Pencil size={18} /></Link>
                        <button onClick={() => deleteBook(book.id).then(loadData)} className="text-red-600 hover:bg-red-100 p-1 rounded"><Trash2 size={18} /></button>
                      </div>
                   </div>
                </div>
              ))}
            </div>

            {/* --- 4. PAGINATION CONTROLS --- */}
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
               <span className="text-sm text-gray-600">
                  Showing page <span className="font-bold">{page}</span> of <span className="font-bold">{totalPages}</span> (Total {totalCount} items)
               </span>
               
               <div className="flex gap-2">
                  <button 
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="flex items-center gap-1 px-3 py-1 border rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  
                  {/* Page Numbers (Simple) */}
                  {[...Array(totalPages)].map((_, i) => {
                     // Tampilkan maksimal 5 nomor halaman biar tidak kepanjangan
                     if (totalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
                     return (
                       <button
                         key={i}
                         onClick={() => setPage(i + 1)}
                         className={`w-8 h-8 rounded border ${page === i + 1 ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}
                       >
                         {i + 1}
                       </button>
                     );
                  })}

                  <button 
                    disabled={page === totalPages || totalPages === 0}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="flex items-center gap-1 px-3 py-1 border rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next <ChevronRight size={16} />
                  </button>
               </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}