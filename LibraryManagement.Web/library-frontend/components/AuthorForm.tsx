"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, X, CheckCircle, User } from "lucide-react";
import imageCompression from 'browser-image-compression';
import toast from "react-hot-toast";
import { getFullImageUrl } from "@/services/base";

export interface Author {
  id?: number;
  authorname?: string;
  name?: string; 
  nationality?: string;
  Profile?: string;
  profile?: string; 
  CoverImageUrl?: string;
  coverImageUrl?: string; 
}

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
  const accentColor = "text-[#C89B7B]";

  const [authorName, setAuthorName] = useState("");
  const [nationality, setNationality] = useState("");
  const [profile, setProfile] = useState("");
  
  // State untuk Manajemen Gambar
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  
  // FIX: State baru untuk mendeteksi apakah gambar benar-benar dikosongkan
  const [isImageCleared, setIsImageCleared] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setAuthorName(initialData.authorname || initialData.name || "");
      setNationality(initialData.nationality || "");
      setProfile(initialData.Profile || initialData.profile || "");
      
      const coverUrl = initialData.CoverImageUrl || initialData.coverImageUrl;
      if (coverUrl) {
        setExistingImage(getFullImageUrl(coverUrl));
      }
    }
  }, [initialData]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];

      const options = {
        maxSizeMB: 0.3, 
        maxWidthOrHeight: 800,
        useWebWorker: true,
        fileType: "image/webp"
      };

      const compressToast = toast.loading("Memproses foto...");

      try {
        const compressedBlob = await imageCompression(file, options);
        const compressedFile = new File([compressedBlob], file.name, {
          type: compressedBlob.type,
          lastModified: Date.now()
        });

        setImageFile(compressedFile);
        setImagePreview(URL.createObjectURL(compressedFile));
        setExistingImage(null); 
        setIsImageCleared(false); // Reset state clear

        toast.dismiss(compressToast);
      } catch (error) {
        toast.dismiss(compressToast);
        toast.error("Gagal memproses foto.");
      }
    }
    e.target.value = ''; 
  };

  // FIX: Sekarang ini benar-benar menghapus gambar sampai kosong
  const removeImage = () => {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setExistingImage(null); // Paksa hapus gambar lama dari preview
    setIsImageCleared(true); // Tandai bahwa user sengaja mengosongkan gambar
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!authorName.trim()) {
        toast.error("Nama penulis tidak boleh kosong!");
        return;
    }

    setIsSubmitting(true);

    try {
      const fd = new FormData();
      
      fd.append("authorname", authorName);
      fd.append("nationality", nationality);
      fd.append("Profile", profile);
      
      if (imageFile) {
        fd.append("ImageFile", imageFile);
      } else if (isImageCleared) {
        // FIX: Kirim string kosong ke backend agar backend tahu gambar dihapus
        fd.append("CoverImageUrl", ""); 
      }

      await onSubmit(fd);
    } catch (error) {
       // Error di-handle oleh Parent
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingData) return <div className="text-zinc-500 text-center py-20">Memuat data author...</div>;

  return (
    <div className="bg-[#111111] border border-zinc-800 p-8 rounded-2xl w-full max-w-4xl mx-auto shadow-2xl">
      <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
        <h2 className={`text-2xl font-bold font-serif ${accentColor}`}>
          {isEdit ? "Edit Penulis" : "Tambah Penulis Baru"}
        </h2>
        <button type="button" onClick={() => router.back()} className="text-zinc-400 hover:text-white flex items-center gap-1">
          <X size={20}/> Batal
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="md:col-span-1 space-y-4">
            <label className="block text-sm font-medium text-white mb-1 flex items-center gap-2">
              <User size={18} className={accentColor}/> Foto Penulis
            </label>

            {(imagePreview || existingImage) ? (
              <div className="relative border border-zinc-700 rounded-2xl p-2 bg-zinc-900 group shadow-lg">
                <img 
                  src={imagePreview || existingImage || ""} 
                  alt="Preview" 
                  className="w-full aspect-square object-cover rounded-xl border border-zinc-800"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-1 right-1 bg-red-500/10 text-red-400 p-1.5 rounded-full opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                  title="Hapus Foto Permanen"
                >
                  <X size={16}/>
                </button>
                {imagePreview && (
                  <span className="absolute bottom-2 left-0 right-0 bg-green-500/90 text-white text-xs text-center py-1 mx-2 rounded shadow-md font-semibold tracking-wide">
                    Foto Siap Disimpan
                  </span>
                )}
              </div>
            ) : (
              <div className="border-2 border-dashed border-zinc-700 bg-zinc-900 aspect-square flex flex-col items-center justify-center rounded-2xl hover:border-[#C89B7B] hover:bg-zinc-800/50 transition cursor-pointer relative shadow-inner">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                />
                <UploadCloud className={`mx-auto mb-3 ${accentColor}`} size={40} />
                <p className="text-sm font-semibold text-white">Upload Foto</p>
                <p className="text-xs text-zinc-500 mt-1 px-4 text-center leading-relaxed">Format JPG/PNG<br/>Max 300KB</p>
              </div>
            )}
          </div>

          <div className="md:col-span-2 space-y-5">
            <div>
               <label className="block text-sm font-medium text-zinc-300 mb-1">Nama Penulis <span className="text-red-400">*</span></label>
               <input required type="text" className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none transition shadow-inner" value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Cth: Tere Liye" />
            </div>

            <div>
               <label className="block text-sm font-medium text-zinc-300 mb-1">Kebangsaan</label>
               <input type="text" className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none transition shadow-inner" value={nationality} onChange={(e) => setNationality(e.target.value)} placeholder="Cth: Indonesia, British" />
            </div>

            <div>
               <label className="block text-sm font-medium text-zinc-300 mb-1">Biografi Singkat</label>
               <textarea className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white placeholder-zinc-500 h-32 focus:ring-2 focus:ring-[#C89B7B] outline-none resize-none transition shadow-inner custom-scrollbar" value={profile} onChange={(e) => setProfile(e.target.value)} placeholder="Tulis biografi atau profil singkat penulis..." />
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-zinc-800 pt-6 flex justify-end gap-4">
            <button type="button" onClick={() => router.back()} disabled={isSubmitting} className="px-6 py-2.5 border border-zinc-700 rounded-xl text-zinc-300 hover:bg-zinc-800 transition font-medium disabled:opacity-50">Batal</button>
            <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-[#C89B7B] text-black rounded-xl hover:bg-white transition flex items-center gap-2 font-semibold shadow-lg disabled:bg-zinc-600 disabled:text-zinc-400">
              {isSubmitting ? <>Menyimpan...</> : <><CheckCircle size={20}/> {isEdit ? "Update Penulis" : "Simpan Penulis"}</>}
            </button>
        </div>
      </form>
    </div>
  );
}