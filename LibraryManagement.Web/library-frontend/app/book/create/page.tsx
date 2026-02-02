"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
// Import fungsi API baru untuk mengambil data dropdown
import { 
  getPublishersDropdown
} from "@/services/publisher"; 

import { 
  getAuthorsDropdown
} from "@/services/author"; 

import { 
  getCategoriesDropdown
} from "@/services/categories"; 

import {
  OptionItem
} from "@/types/index"

import {
  getGenreDropdown
} from "@/services/genre"
import { Book } from "lucide-react";

export default function CreateBookPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. STATE UNTUK MENAMPUNG DATA DARI API (Master Data)
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  // Jika Anda punya API Genre, tambahkan disini. Jika tidak, kita manual dulu.

  // 2. STATE FORM DATA
  const [formData, setFormData] = useState({
    title: "",
    synopsis: "",
    isbn: "",
    edition: "",
    languages: "",
    categoryId: 0, // Default 0
    publisherId: 0,
    authorIds: [] as number[], // Array angka, bukan string lagi
    genreIdInput: "1", // Genre masih manual dulu (sesuai kode anda)
  });

  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);

  // 3. LOAD DATA MASTER SAAT HALAMAN DIBUKA
  useEffect(() => {
    const fetchMasters = async () => {
      try {
        // Panggil semua API secara paralel
        const [catData, pubData, authData] = await Promise.all([
          getCategoriesDropdown(),
          getPublishersDropdown(),
          getAuthorsDropdown()
        ]);
        
        setCategories(catData);
        setPublishers(pubData);
        setAuthors(authData);
      } catch (error) {
        console.error("Gagal load master data", error);
      }
    };
    fetchMasters();
  }, []);

  // Handler untuk File
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setSelectedFiles(e.target.files);
  };

  // Handler untuk Checkbox Author
  const handleAuthorCheckbox = (id: number) => {
    setFormData(prev => {
      const currentIds = prev.authorIds;
      if (currentIds.includes(id)) {
        // Kalau sudah ada, hapus (Uncheck)
        return { ...prev, authorIds: currentIds.filter(x => x !== id) };
      } else {
        // Kalau belum ada, tambah (Check)
        return { ...prev, authorIds: [...currentIds, id] };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const data = new FormData();
      data.append("Title", formData.title);
      data.append("Synopsis", formData.synopsis);
      data.append("Isbn", formData.isbn);
      data.append("Edition", formData.edition);
      data.append("Languages", formData.languages);
      
      // Kirim ID dari Dropdown
      data.append("CategoryId", formData.categoryId.toString());
      data.append("PublisherId", formData.publisherId.toString());

      // Kirim Array ID Author (Looping)
      formData.authorIds.forEach(id => data.append("AuthorIds", id.toString()));

      // Genre (Masih manual split string sesuai kode lama anda)
      const genreIds = formData.genreIdInput.split(",").map((id) => id.trim());
      genreIds.forEach((id) => data.append("GenreIds", id));

      if (selectedFiles) {
        Array.from(selectedFiles).forEach(file => data.append("ImageFiles", file));
      }

      // Panggil API Create yang ada di services/api.ts (Bukan fetch manual disini)
      // Perhatikan: Function createBook di api.ts Anda menerima JSON, tapi disini kita kirim FormData.
      // Jadi kita fetch manual saja disini agar aman dengan FormData:
      
      const res = await fetch("http://localhost:5082/api/book", {
        method: "POST",
        body: data, // Browser otomatis set Content-Type multipart
      });

      if (!res.ok) throw new Error(await res.text());

      alert("Buku berhasil dibuat!");
      router.push("/books");
      
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 flex justify-center items-center">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Add New Book</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Title & Synopsis */}
          <div className="space-y-2">
            <div>
                <label className="block text-sm font-medium text-gray-900">Title</label>
                <input required type="text" className="w-full border p-2 rounded text-gray-900"
                  value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-900">Synopsis</label>
                <textarea className="w-full border p-2 rounded text-gray-900"
                  value={formData.synopsis} onChange={(e) => setFormData({...formData, synopsis: e.target.value})} />
            </div>
          </div>

          {/* ISBN, Edition, Lang */}
          <div className="grid grid-cols-3 gap-4">
             <input placeholder="ISBN" className="border p-2 rounded text-gray-900" 
                value={formData.isbn} onChange={e => setFormData({...formData, isbn: e.target.value})} />
             <input placeholder="Edition" className="border p-2 rounded text-gray-900"
                value={formData.edition} onChange={e => setFormData({...formData, edition: e.target.value})} />
             <input placeholder="Language" className="border p-2 rounded text-gray-900"
                value={formData.languages} onChange={e => setFormData({...formData, languages: e.target.value})} />
          </div>

          {/* === DROPDOWNS (Category & Publisher) === */}
          <div className="grid grid-cols-2 gap-6">
            
            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Category</label>
              <select 
                className="w-full border p-2 rounded text-gray-900 bg-white"
                value={formData.categoryId}
                onChange={(e) => setFormData({...formData, categoryId: Number(e.target.value)})}
              >
                <option value={0}>-- Select Category --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Publisher */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Publisher</label>
              <select 
                className="w-full border p-2 rounded text-gray-900 bg-white"
                value={formData.publisherId}
                onChange={(e) => setFormData({...formData, publisherId: Number(e.target.value)})}
              >
                <option value={0}>-- Select Publisher --</option>
                {publishers.map((pub) => (
                  <option key={pub.id} value={pub.id}>{pub.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* === CHECKBOXES (Authors) === */}
          <div>
             <label className="block text-sm font-medium text-gray-900 mb-2">Select Authors</label>
             <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border p-3 rounded h-32 overflow-y-auto bg-gray-50">
                {authors.map((author) => (
                   <label key={author.id} className="flex items-center space-x-2 cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={formData.authorIds.includes(author.id)}
                        onChange={() => handleAuthorCheckbox(author.id)}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span className="text-sm text-gray-700">{author.name}</span>
                   </label>
                ))}
             </div>
          </div>
          
           {/* Genre (Masih Manual Input Text sesuai kode lama anda) */}
           <div>
             <label className="block text-sm font-medium text-gray-900">Genre IDs (comma separated)</label>
             <input type="text" className="w-full border p-2 rounded text-gray-900" placeholder="1, 2"
                value={formData.genreIdInput}
                onChange={(e) => setFormData({...formData, genreIdInput: e.target.value})}
             />
          </div>

          {/* File Upload */}
          <div className="bg-blue-50 p-4 rounded-lg">
             <label className="block text-sm font-medium mb-2 text-gray-900">Upload Cover</label>
             <input type="file" multiple accept="image/*"
                onChange={handleFileChange}
                className="w-full text-sm text-gray-600"
             />
          </div>

          <div className="flex gap-4">
             <button type="button" onClick={() => router.back()} className="w-1/3 bg-gray-200 text-gray-800 py-2 rounded">Cancel</button>
             <button type="submit" disabled={isSubmitting} className="w-2/3 bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
               {isSubmitting ? "Uploading..." : "Save Book"}
             </button>
          </div>

        </form>
      </div>
    </div>
  );
}