"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface PublisherData {
  id?: number;
  name: string;
}

interface PublisherFormProps {
  initialData?: PublisherData;
  // PERUBAHAN 1: Terima FormData
  onSubmit: (data: FormData) => Promise<void>; 
  isEdit?: boolean;
}

export default function PublisherForm({ initialData, onSubmit, isEdit = false }: PublisherFormProps) {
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
      // PERUBAHAN 2: Bungkus ke FormData
      const formData = new FormData();
      formData.append("name", name); // Key harus "name"

      await onSubmit(formData);
    } catch (error) {
       console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        {isEdit ? "Edit Publisher" : "Add Publisher"}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Publisher Name</label>
          <input
            required
            type="text"
            className="w-full border border-gray-300 p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none text-gray-900"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Gramedia, Mizan"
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