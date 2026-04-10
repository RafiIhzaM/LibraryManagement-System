// src/components/AuthorForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Author } from "@/services/author";

interface AuthorFormProps {
  initialData?: Author;
  onSubmit: (data: FormData) => Promise<void>;
  isEdit?: boolean;
  isLoadingData?: boolean;
}

export default function AuthorForm({
  initialData,
  onSubmit,
  isEdit = false,
  isLoadingData = false
}: AuthorFormProps) {

  const router = useRouter();

  const [name, setName] = useState("");
  const [nationality, setNationality] = useState("");
  const [profile, setProfile] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setNationality(initialData.nationality || "");
      setProfile(initialData.profile || "");
      setPreviewUrl(initialData.CoverImageUrl || null);
    }
  }, [initialData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("authorname", name);
      formData.append("nationality", nationality);
      formData.append("Profile", profile);
      if (imageFile) {
        formData.append("ImageFile", imageFile);
      }

      await onSubmit(formData);
    } catch (error) {
       // handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingData) return <div className="text-zinc-500 text-center py-10">Loading form...</div>;

  return (
    <div className="bg-[#111111] border border-zinc-800 p-8 rounded-2xl w-full max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 font-serif text-[#C89B7B]">
        {isEdit ? "Edit Penulis" : "Tambah Penulis"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Author Image Upload */}
        <div className="flex flex-col items-center mb-6">
            <div className="w-32 h-32 bg-zinc-800 rounded-full overflow-hidden mb-3 border border-zinc-700">
                {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                    <div className="flex items-center justify-center h-full text-zinc-500 text-sm">No Img</div>
                )}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="text-sm text-zinc-400 w-max file:cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#C89B7B]/10 file:text-[#C89B7B] hover:file:bg-[#C89B7B]/20"
            />
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1">Nama <span className="text-red-400">*</span></label>
          <input required type="text" className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
            value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama penulis" />
        </div>

        {/* Nationality */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1">Kebangsaan</label>
          <input type="text" className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
            placeholder="e.g. British, Indonesian"
            value={nationality} onChange={(e) => setNationality(e.target.value)} />
        </div>

        {/* Profile / Biography */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1">Biografi</label>
          <textarea className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 h-24 focus:ring-2 focus:ring-[#C89B7B] outline-none resize-none"
            placeholder="Biografi singkat..."
            value={profile} onChange={(e) => setProfile(e.target.value)} />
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
