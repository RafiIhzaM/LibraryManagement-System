"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { getAllGenre, deleteGenre } from "@/services/genre";
import { OptionItem } from "@/types/index";

export default function GenreListPage() {
  const [genre, setGenre] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const data = await getAllGenre();
      setGenre(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Yakin ingin menghapus Genre ini?")) {
      try {
        await deleteGenre(id);
        alert("Genre berhasil dihapus!");
        loadData();
      } catch (error) {
        alert("Gagal menghapus genre.");
      }
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-serif text-[#C89B7B]">Kelola Genre</h1>
        <Link
          href="/admin/genre/create"
          className="bg-[#C89B7B] text-black px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-white font-semibold transition"
        >
          <Plus size={20} /> Tambah Genre
        </Link>
      </div>

      {loading ? (
        <p className="text-center py-10 text-zinc-500">Memuat data...</p>
      ) : (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden max-w-3xl">
          <table className="w-full text-left">
            <thead className="bg-zinc-900 border-b border-zinc-800">
              <tr>
                <th className="p-4 text-zinc-400 font-semibold">Nama Genre</th>
                <th className="p-4 text-zinc-400 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {genre.map((g) => (
                <tr key={g.id} className="border-b border-zinc-800 hover:bg-zinc-900/50 transition">
                  <td className="p-4 text-white font-medium">{g.name}</td>
                  <td className="p-4 flex justify-end gap-2">
                    <Link
                      href={`/admin/genre/edit/${g.id}`}
                      className="p-2 text-yellow-400 bg-yellow-500/10 rounded-lg hover:bg-yellow-500/20 transition"
                    >
                      <Pencil size={16} />
                    </Link>
                    <button
                      onClick={() => handleDelete(g.id)}
                      className="p-2 text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {genre.length === 0 && (
                <tr>
                  <td colSpan={2} className="p-4 text-center text-zinc-500">
                    Belum ada genre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
