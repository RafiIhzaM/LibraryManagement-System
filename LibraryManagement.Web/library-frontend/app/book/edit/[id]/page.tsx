"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
// Import service master data juga
import { 
  getBookById, updateBook
} from "@/services/book"; 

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

export default function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const bookId = Number(resolvedParams.id);
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. STATE UNTUK OPSI DROPDOWN (Master Data)
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  const [genre, setGenre] = useState<OptionItem[]>([]);

  // 2. STATE FORM
  const [formData, setFormData] = useState({
    title: "",
    synopsis: "",
    isbn: "",
    edition: "",
    languages: "",
    categoryId: 0,
    publisherId: 0,
    authorIds: [] as number[], // Array number
    genreIds: [] as number[],  // Array number
  });

  const [newFiles, setNewFiles] = useState<FileList | null>(null);

  // 3. LOAD SEMUA DATA (Buku + Master Data) SEKALIGUS
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        // Gunakan Promise.all agar loading paralel (Cepat)
        const [bookData, catData, pubData, authData, genData] = await Promise.all([
          getBookById(bookId),
          getCategoriesDropdown(),
          getPublishersDropdown(),
          getAuthorsDropdown(),
          getGenreDropdown()
        ]);

        // Simpan Master Data ke State
        setCategories(catData);
        setPublishers(pubData);
        setAuthors(authData);
        setGenre(genData);

        // Isi Form dengan Data Buku yang ada di Database
        setFormData({
          title: bookData.title,
          synopsis: bookData.synopsis,
          isbn: bookData.isbn,
          edition: bookData.edition || "",
          languages: bookData.languages || "",
          
          categoryId: bookData.categoryId || 0, 
          publisherId: bookData.publisherId || 0, 
          
          // Mapping Array ID untuk Checkbox (Ini sudah benar)
          authorIds: bookData.authors ? bookData.authors.map((a: any) => a.id) : [], 
          genreIds: bookData.genres ? bookData.genres.map((g: any) => g.id) : [],
        });

      } catch (error) {
        console.error(error);
        alert("Gagal mengambil data.");
        router.push("/");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [bookId, router]);

  // Handler Checkbox (Sama persis dengan Create Page)
  const handleCheckboxChange = (id: number, type: 'author' | 'genre') => {
    setFormData(prev => {
      const list = type === 'author' ? prev.authorIds : prev.genreIds;
      const newList = list.includes(id) 
        ? list.filter(item => item !== id) 
        : [...list, id];
      return { ...prev, [type === 'author' ? 'authorIds' : 'genreIds']: newList };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("Simpan perubahan?")) return;
    setIsSubmitting(true);

    try {
      const data = new FormData();
      // Append Data Dasar
      data.append("Title", formData.title || ""); 
      data.append("Synopsis", formData.synopsis || "");
      data.append("Isbn", formData.isbn || "");
      data.append("Edition", formData.edition || "");
      data.append("Languages", formData.languages || "");
     const catId = formData.categoryId ? formData.categoryId : 0;
      data.append("CategoryId", catId.toString());

      const pubId = formData.publisherId ? formData.publisherId : 0;
      data.append("PublisherId", pubId.toString());

      // Append Array IDs
     if (formData.authorIds && formData.authorIds.length > 0) {
          formData.authorIds.forEach(id => {
              if (id) data.append("AuthorIds", id.toString());
          });
      }

      if (formData.genreIds && formData.genreIds.length > 0) {
          formData.genreIds.forEach(id => {
              if (id) data.append("GenreIds", id.toString());
          });
      }

      // Append Gambar Baru (Jika ada)
      if (newFiles && newFiles.length > 0) {
        Array.from(newFiles).forEach(file => data.append("ImageFiles", file));
      }

      await updateBook(bookId, data);
      alert("Update Berhasil!");
      router.push("/book");

    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading data...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8 flex justify-center items-center">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Edit Book {formData.title}</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Title & Synopsis */}
          <div className="space-y-4">
             <div>
                <label className="block text-sm font-medium text-gray-900">Title</label>
                <input required type="text" className="w-full border p-2 rounded text-gray-900"
                  value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-900">Synopsis</label>
                <textarea className="w-full border p-2 rounded text-gray-900 h-24"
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

          {/* DROPDOWNS (Bagian Penting di Edit) */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Category</label>
              <select className="w-full border p-2 rounded text-gray-900 bg-white"
                value={formData.categoryId}
                onChange={(e) => setFormData({...formData, categoryId: Number(e.target.value)})}>
                <option value={0}>-- Select Category --</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Genre</label>
              <select 
                className="w-full border p-2 rounded text-gray-900 bg-white"
                value={formData.genreIds[0] || 0}                 
                onChange={(e) => {
                  const selectedId = Number(e.target.value);
                  setFormData({
                      ...formData, 
                      genreIds: [selectedId] 
                  });
                }}>
                <option value={0}>-- Select Genre --</option>
                {genre.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Publisher</label>
              <select className="w-full border p-2 rounded text-gray-900 bg-white"
                value={formData.publisherId}
                onChange={(e) => setFormData({...formData, publisherId: Number(e.target.value)})}>
                <option value={0}>-- Select Publisher --</option>
                {publishers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          {/* CHECKBOXES (Authors & Genres) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
               <label className="block text-sm font-medium text-gray-900 mb-2">Authors</label>
               <div className="border p-3 rounded h-32 overflow-y-auto bg-gray-50">
                  {authors.map((author) => (
                     <label key={author.id} className="flex items-center space-x-2 cursor-pointer mb-1">
                        <input type="checkbox" value={author.id}
                          checked={formData.authorIds.includes(author.id)}
                          onChange={() => handleCheckboxChange(author.id, 'author')}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-gray-700">{author.name}</span>
                     </label>
                  ))}
               </div>
            </div>
          </div>

          {/* Upload New Image */}
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100">
             <label className="block text-sm font-medium mb-2 text-yellow-800">Ganti Gambar (Opsional)</label>
             <input type="file" multiple accept="image/*"
                onChange={(e) => setNewFiles(e.target.files)}
                className="w-full text-sm text-gray-700" />
          </div>

          <div className="flex gap-4">
             <button type="button" onClick={() => router.back()} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded">Cancel</button>
             <button type="submit" disabled={isSubmitting} className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700">Update</button>
          </div>

        </form>
      </div>
    </div>
  );
}