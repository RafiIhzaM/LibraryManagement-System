"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { getAllPublishers, deletePublisher, Publisher } from "@/services/publisher";

export default function PublisherListPage() {
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [loading, setLoading] = useState(true);

  // Fungsi load data
  const loadData = async () => {
    try {
      const data = await getAllPublishers();
      setPublishers(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Fungsi Delete
  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this publisher?")) {
      try {
        await deletePublisher(id);
        alert("Publisher deleted!");
        loadData(); // Refresh table
      } catch (error) {
        alert("Failed to delete publisher.");
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Publishers</h1>
            <Link 
            href="/admin/publisher/create" 
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
            >
            <Plus size={20} /> Add Publisher
            </Link>
        </div>

        {loading ? (
            <p>Loading...</p>
        ) : (
            <div className="bg-white shadow-sm border rounded-lg overflow-hidden">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b">
                <tr>
                    <th className="p-4 font-medium text-gray-600">Name</th>
                    <th className="p-4 font-medium text-gray-600 text-right">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y">
                {publishers.map((pub) => (
                    <tr key={pub.id} className="hover:bg-gray-50">
                    <td className="p-4 text-gray-900 font-medium">{pub.name}</td>
                    <td className="p-4 flex justify-end gap-2">
                        {/* Tombol Edit */}
                        <Link 
                        href={`/admin/publisher/edit/${pub.id}`} 
                        className="bg-yellow-100 p-2 rounded text-yellow-600 hover:bg-yellow-200"
                        >
                        <Pencil size={16} />
                        </Link>
                        {/* Tombol Delete */}
                        <button 
                        onClick={() => handleDelete(pub.id)} 
                        className="bg-red-100 p-2 rounded text-red-600 hover:bg-red-200"
                        >
                        <Trash2 size={16} />
                        </button>
                    </td>
                    </tr>
                ))}
                {publishers.length === 0 && (
                    <tr>
                    <td colSpan={3} className="p-4 text-center text-gray-500">
                        No publishers found.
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