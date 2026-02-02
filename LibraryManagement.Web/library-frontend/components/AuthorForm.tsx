// src/components/AuthorForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Author } from "@/services/author"; // Import interface

interface AuthorFormProps {
  initialData?: Author; // Gunakan interface Author
  onSubmit: (data: FormData) => Promise<void>; // Submit terima FormData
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
  
  // State Form
  const [name, setName] = useState("");
  const [nationality, setNationality] = useState("");
  const [profile, setProfile] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null); // State Gambar
  const [previewUrl, setPreviewUrl] = useState<string | null>(null); // Preview Gambar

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
      setPreviewUrl(URL.createObjectURL(file)); // Buat preview lokal
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // Bungkus ke FormData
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

  if (isLoadingData) return <div>Loading form...</div>;

  return (
    <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        {isEdit ? "Edit Author" : "Add Author"}
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Author Image Upload */}
        <div className="flex flex-col items-center mb-6">
            <div className="w-32 h-32 bg-gray-200 rounded-full overflow-hidden mb-2 border border-gray-300">
                {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No Img</div>
                )}
            </div>
            <input 
            type="file" 
            accept="image/*" 
            onChange={handleFileChange} 
            className="text-sm text-gray-500 w-max mx-auto file:cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" 
            style={{ marginLeft: '190px' }}
            />        
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1">Name</label>
          <input required type="text" className="w-full border p-2 rounded text-gray-900"
            value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        {/* Nationality */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1">Nationality</label>
          <input type="text" className="w-full border p-2 rounded text-gray-900"
            placeholder="e.g. British, Indonesian"
            value={nationality} onChange={(e) => setNationality(e.target.value)} />
        </div>

        {/* Profile / Biography */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1">Biography / Profile</label>
          <textarea className="w-full border p-2 rounded text-gray-900 h-24"
            placeholder="Short bio..."
            value={profile} onChange={(e) => setProfile(e.target.value)} />
        </div>

        <div className="flex gap-3 mt-6">
           <button type="button" onClick={() => router.back()} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded">Cancel</button>
           <button type="submit" disabled={isSubmitting} className="flex-1 bg-blue-600 text-white py-2 rounded">
             {isSubmitting ? "Saving..." : "Save"}
           </button>
        </div>
      </form>
    </div>
  );
}