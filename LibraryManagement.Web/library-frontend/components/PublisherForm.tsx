"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface PublisherData {
  id?: number;
  name: string;
}

interface PublisherFormProps {
  initialData?: PublisherData;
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
      const formData = new FormData();
      formData.append("name", name);

      await onSubmit(formData);
    } catch (error) {
       console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#111111] border border-zinc-800 p-8 rounded-2xl w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6 font-serif text-[#C89B7B]">
        {isEdit ? "Edit Penerbit" : "Tambah Penerbit"}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1">Nama Penerbit <span className="text-red-400">*</span></label>
          <input
            required
            type="text"
            className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Gramedia, Mizan"
          />
        </div>
        <div className="flex gap-3 mt-6">
           <button type="button" onClick={() => router.back()} className="flex-1 bg-zinc-800 text-zinc-300 py-2.5 rounded-xl hover:bg-zinc-700 transition">Batal</button>
           <button type="submit" disabled={isSubmitting} className="flex-1 bg-[#C89B7B] text-black font-semibold py-2.5 rounded-xl hover:bg-white transition disabled:bg-zinc-700 disabled:text-zinc-400">
             {isSubmitting ? "Menyimpan..." : "Simpan"}
           </button>
        </div>
      </form>
    </div>
  );
}
