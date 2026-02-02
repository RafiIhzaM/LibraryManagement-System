"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

// Interface untuk data awal (saat edit)
interface GenreData {
  id?: number;
  name: string;
}

interface GenreFormProps {
  initialData?: GenreData;
  // PERUBAHAN 1: onSubmit sekarang menerima FormData
  onSubmit: (data: FormData) => Promise<void>; 
  isEdit?: boolean;
}

export default function GenreForm({ initialData, onSubmit, isEdit = false }: GenreFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // PERUBAHAN 2: Bungkus data ke dalam FormData
      const formData = new FormData();
      formData.append("name", name); // Key "name" harus sesuai dengan yang diambil di Service

      await onSubmit(formData);
    } catch (error) {
      console.error(error);
      // Handle error di parent page
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        {isEdit ? "Edit Genre" : "Add New Genre"}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Genre Name</label>
          <input
            required
            type="text"
            className="w-full border border-gray-300 p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-gray-900"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Fiction, History"
          />
        </div>
        
        <div className="flex gap-3 mt-6">
           <button type="button" onClick={() => router.back()} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300 transition">Cancel</button>
           <button type="submit" disabled={isSubmitting} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
             {isSubmitting ? "Saving..." : "Save"}
           </button>
        </div>
      </form>
    </div>
  );
}