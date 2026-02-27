"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBook } from "@/services/book"; // Pastikan Anda punya service ini atau pakai fetch manual
import { getPublishersDropdown } from "@/services/publisher";
import { getAuthorsDropdown } from "@/services/author";
import { getCategoriesDropdown } from "@/services/categories";
import { getGenreDropdown } from "@/services/genre";
import { OptionItem } from "@/types/index";
import toast from "react-hot-toast";
import imageCompression from 'browser-image-compression';
// Import Icons
import { X, UploadCloud, CheckCircle, Expand, Save, ImageIcon, Search, ChevronDown, Check } from "lucide-react";

// --- KOMPONEN 1: Searchable Dropdown (Copy dari sebelumnya) ---
interface SearchableDropdownProps {
  label: string;
  options: OptionItem[];
  selectedId: number;
  onChange: (id: number) => void;
  placeholder?: string;
}

const SearchableDropdown = ({ label, options, selectedId, onChange, placeholder = "-- Select --" }: SearchableDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const sortedOptions = [...options].sort((a, b) => a.name.localeCompare(b.name));
  const filteredOptions = sortedOptions.filter((opt) =>
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const selectedItem = options.find((opt) => opt.id === selectedId);

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-900 mb-1">
        {label} <span className="text-red-500">*</span>
      </label>
      {/* Overlay */}
      {isOpen && <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>}
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full border p-2 rounded bg-white text-left flex justify-between items-center focus:ring-2 focus:ring-blue-500 outline-none text-gray-900"
      >
        <span className={selectedItem ? "text-gray-900" : "text-gray-500"}>
          {selectedItem ? selectedItem.name : placeholder}
        </span>
        <ChevronDown size={16} className="text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute z-20 mt-1 w-full bg-white border rounded shadow-xl max-h-60 overflow-hidden flex flex-col animate-fadeIn">
          <div className="p-2 border-b bg-gray-50 sticky top-0">
            <div className="flex items-center bg-white border rounded px-2">
              <Search size={14} className="text-gray-400 mr-2" />
              <input
                type="text"
                autoFocus
                placeholder="Cari..."
                className="w-full py-1.5 text-sm outline-none text-gray-700"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-sm text-gray-400">Tidak ditemukan.</div>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => {
                    onChange(option.id);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 flex items-center justify-between ${
                    selectedId === option.id ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-700"
                  }`}
                >
                  {option.name}
                  {selectedId === option.id && <Check size={14} />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --- KOMPONEN 2: Tag Selector (Copy dari sebelumnya) ---
interface TagSelectorProps {
  label: string;
  options: OptionItem[];
  selectedIds: number[];
  onChange: (id: number) => void;
}

const TagSelector = ({ label, options, selectedIds, onChange }: TagSelectorProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const filteredOptions = options.filter((opt) => 
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const selectedItems = options.filter(opt => selectedIds.includes(opt.id));

  return (
    <div>
      <label className="block text-sm font-medium text-gray-900 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2 mb-3 p-2 border rounded-md bg-gray-50 min-h-[45px]">
        {selectedItems.length === 0 && <span className="text-gray-400 text-sm flex items-center h-full">Belum ada yang dipilih</span>}
        {selectedItems.map(item => (
          <span key={item.id} className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full">
            {item.name}
            <button type="button" onClick={() => onChange(item.id)} className="text-blue-600 hover:text-blue-900"><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="border rounded-md overflow-hidden">
        <div className="flex items-center border-b px-3 bg-white">
            <Search size={16} className="text-gray-400 mr-2"/>
            <input type="text" placeholder={`Cari ${label}...`} className="w-full py-2 outline-none text-sm text-gray-700"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
             {searchTerm && <button onClick={() => setSearchTerm("")} className="text-gray-400 hover:text-gray-600"><X size={14}/></button>}
        </div>
        <div className="h-40 overflow-y-auto bg-white p-2">
            {filteredOptions.length === 0 ? <p className="text-center text-gray-400 text-xs py-4">Kosong</p> : 
                filteredOptions.map((option) => (
                <label key={option.id} className="flex items-center space-x-2 cursor-pointer mb-1 hover:bg-blue-50 p-2 rounded transition">
                    <input type="checkbox" checked={selectedIds.includes(option.id)} onChange={() => onChange(option.id)} className="w-4 h-4 text-blue-600 rounded" />
                    <span className="text-sm text-gray-700 select-none">{option.name}</span>
                </label>
                ))
            }
        </div>
      </div>
    </div>
  );
};


// --- HALAMAN UTAMA CREATE BOOK ---
export default function CreateBookPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Master Data
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  const [genre, setGenre] = useState<OptionItem[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    synopsis: "",
    isbn: "",
    edition: "",
    languages: "Indonesia",
    categoryId: 0,
    publisherId: 0,
    authorIds: [] as number[],
    genreIds: [] as number[],
  });

  // Image State (Untuk Create, kita simpan File object dan URL previewnya)
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // Synopsis Modal
  const [showSynopsisModal, setShowSynopsisModal] = useState(false);
  const [tempSynopsis, setTempSynopsis] = useState("");

  // Load Data
  useEffect(() => {
    const fetchMasters = async () => {
      try {
        const [catData, pubData, authData, genData] = await Promise.all([
          getCategoriesDropdown(),
          getPublishersDropdown(),
          getAuthorsDropdown(),
          getGenreDropdown()
        ]);
        setCategories(catData);
        setPublishers(pubData);
        setAuthors(authData);
        setGenre(genData);
      } catch (error) {
        console.error("Gagal load master data", error);
      }
    };
    fetchMasters();
  }, []);

  // Handlers
  const handleTagSelection = (id: number, type: 'author' | 'genre') => {
    setFormData(prev => {
      const list = type === 'author' ? prev.authorIds : prev.genreIds;
      const newList = list.includes(id) ? list.filter(item => item !== id) : [...list, id];
      return { ...prev, [type === 'author' ? 'authorIds' : 'genreIds']: newList };
    });
  };

  const MAX_IMAGES = 4;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      
      // 1. Hitung sisa slot (Gunakan logika Edit/Create yang sudah kita buat sebelumnya)
      // Contoh untuk CreateBookPage:
      const availableSlots = MAX_IMAGES - imageFiles.length; 

      if (availableSlots <= 0) {
        toast.error(`Maksimal ${MAX_IMAGES} gambar diperbolehkan!`);
        e.target.value = ''; 
        return;
      }

      const allowedFiles = selectedFiles.slice(0, availableSlots);
      if (selectedFiles.length > availableSlots) {
        toast.error(`Hanya ${availableSlots} gambar yang ditambahkan. Maksimal ${MAX_IMAGES} gambar!`);
      }

      // 2. Siapkan opsi kompresi
      const options = {
        maxSizeMB: 0.3,          // Maksimal file size setelah kompresi adalah 300 KB
        maxWidthOrHeight: 1200,  // Maksimal resolusi (lebar/tinggi) 1200px (Sangat cukup untuk web)
        useWebWorker: true,      // Mencegah UI freeze saat kompresi
        fileType: "image/webp"   // (Opsional) Langsung convert ke WebP agar lebih kecil lagi
      };

      // Tampilkan loading toast khusus proses kompresi jika perlu (opsional)
      const compressToast = toast.loading("Memproses gambar...");

      try {
        // 3. Loop dan kompres semua file yang dipilih menggunakan Promise.all agar berjalan paralel
        const compressedFiles = await Promise.all(
          allowedFiles.map(async (file) => {
            try {
              // Eksekusi kompresi
              const compressedBlob = await imageCompression(file, options);
              
              // Convert Blob kembali menjadi object File agar bisa dibaca oleh FormData nanti
              return new File([compressedBlob], file.name, { 
                type: compressedBlob.type, 
                lastModified: Date.now() 
              });
            } catch (error) {
              console.error("Gagal kompres file:", file.name, error);
              return file; // Fallback: jika gagal kompres, gunakan file aslinya
            }
          })
        );

        toast.dismiss(compressToast); // Tutup loading

        // 4. Masukkan file yang SUDAH DIKOMPRES ke dalam state
        setImageFiles(prev => [...prev, ...compressedFiles]); // (Ubah ini jadi setNewFiles untuk halaman Edit)

        // 5. Buat preview URL
        const newPreviews = compressedFiles.map(file => URL.createObjectURL(file));
        setImagePreviews(prev => [...prev, ...newPreviews]);

      } catch (error) {
        toast.dismiss(compressToast);
        toast.error("Terjadi kesalahan saat memproses gambar.");
      }
    }
    
    // Reset input agar bisa memilih file yang sama
    e.target.value = ''; 
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => {
        // Revoke URL biar hemat memory
        URL.revokeObjectURL(prev[index]); 
        return prev.filter((_, i) => i !== index);
    });
  };

  const openSynopsisModal = () => {
    setTempSynopsis(formData.synopsis);
    setShowSynopsisModal(true);
  };

  const saveSynopsisModal = () => {
    setFormData({ ...formData, synopsis: tempSynopsis });
    setShowSynopsisModal(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.categoryId || !formData.publisherId) {
        toast.error("Mohon pilih Category dan Publisher"); // Pengganti alert
        return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading("Menyimpan data buku...");

    try {
      const data = new FormData();
      data.append("Title", formData.title);
      data.append("Synopsis", formData.synopsis);
      data.append("Isbn", formData.isbn || "-");
      data.append("Edition", formData.edition || "");
      data.append("Languages", formData.languages);
      data.append("CategoryId", formData.categoryId.toString());
      data.append("PublisherId", formData.publisherId.toString());

      formData.authorIds.forEach(id => data.append("AuthorIds", id.toString()));
      formData.genreIds.forEach(id => data.append("GenreIds", id.toString()));

      // Append Images
      imageFiles.forEach(file => data.append("ImageFiles", file));

      // Fetch manual jika service createBook belum ada
      const res = await fetch("http://localhost:5082/api/book", {
        method: "POST",
        body: data, 
      });

      if (!res.ok) {
          // Ambil pesan error dari backend API Anda (seperti pesan duplikasi)
          const errorText = await res.json(); 
          throw new Error(errorText.message || "Gagal menyimpan buku");
      }

      toast.success("Buku berhasil disimpan!", { id: loadingToast });
      setTimeout(() => {
          router.push("/admin/book");
      }, 1500);      
    } catch (error: any) {
      toast.error(error.message, { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
        
      {/* --- MODAL SINOPSIS --- */}
      {showSynopsisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-800">Write Synopsis</h3>
                    <button onClick={() => setShowSynopsisModal(false)} className="text-gray-500 hover:text-gray-700"><X/></button>
                </div>
                <div className="p-4">
                    <textarea 
                        className="w-full border p-3 rounded-md text-gray-900 h-64 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                        value={tempSynopsis} onChange={(e) => setTempSynopsis(e.target.value)}
                        placeholder="Tulis sinopsis lengkap di sini..."
                    />
                </div>
                <div className="p-4 border-t bg-gray-50 flex justify-end gap-2">
                    <button onClick={() => setShowSynopsisModal(false)} className="px-4 py-2 border rounded text-gray-700 hover:bg-gray-100">Cancel</button>
                    <button onClick={saveSynopsisModal} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2">
                        <Save size={18}/> Save Synopsis
                    </button>
                </div>
            </div>
        </div>
      )}

      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-6xl">
        <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="text-2xl font-bold text-gray-800">Create New Book</h2>
            <button type="button" onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 flex items-center gap-1"><X size={20}/> Cancel</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          {/* GRID LAYOUT: SAMA SEPERTI EDIT BOOK */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* --- KOLOM KIRI: IMAGE UPLOAD --- */}
            <div className="md:col-span-1 space-y-6">
                <div>
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><ImageIcon size={20}/> Book Covers</h3>
                    
                    {/* Area Upload */}
                   <div className="border-2 border-dashed border-blue-300 bg-blue-50 p-6 text-center rounded-lg hover:bg-blue-100 transition cursor-pointer relative mb-4">
                        <input type="file" multiple accept="image/*" onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                        <UploadCloud className="mx-auto text-blue-500 mb-2" size={30} />
                        <p className="text-sm font-semibold text-blue-700">Click to Upload</p>
                        <p className="text-xs text-blue-500">
                            Sisa slot: {4 - imageFiles.length} gambar
                        </p>
                    </div>

                    {/* Preview Area */}
                    <div className="grid grid-cols-2 gap-2">
                        {imagePreviews.map((src, index) => (
                            <div key={index} className="relative group border rounded-lg overflow-hidden h-32 bg-gray-100">
                                <img src={src} alt="Preview" className="w-full h-full object-cover" />
                                <button type="button" onClick={() => removeImage(index)} 
                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition">
                                    <X size={12}/>
                                </button>
                                {index === 0 && <span className="absolute bottom-0 left-0 right-0 bg-blue-600 text-white text-[10px] text-center py-0.5">Primary Cover</span>}
                            </div>
                        ))}
                    </div>
                </div>
            </div>


            {/* --- KOLOM KANAN: FORM FIELDS --- */}
            <div className="md:col-span-2 space-y-6">
                
                {/* Title */}
                <div>
                   <label className="block text-sm font-medium text-gray-900 mb-1">Title <span className="text-red-500">*</span></label>
                   <input required type="text" className="w-full border p-2 rounded text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                     value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="Masukkan Judul Buku" />
                </div>

                {/* Synopsis Readonly + Button */}
                <div>
                   <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-gray-900">Synopsis</label>
                        <button type="button" onClick={openSynopsisModal} className="text-blue-600 text-sm flex items-center gap-1 hover:underline font-medium">
                            <Expand size={16} /> Open Editor
                        </button>
                   </div>
                   <textarea readOnly className="w-full border p-3 rounded text-gray-600 h-32 bg-gray-50 cursor-not-allowed resize-none"
                        value={formData.synopsis} placeholder="Klik Open Editor untuk mengisi sinopsis..." />
                </div>

                {/* Grid 3 Kolom Kecil */}
                <div className="grid grid-cols-3 gap-4">
                   <div>
                       <label className="block text-sm font-medium text-gray-900 mb-1">ISBN</label>
                       <input className="w-full border p-2 rounded text-gray-900 focus:ring-blue-500 outline-none" 
                         value={formData.isbn} onChange={e => setFormData({...formData, isbn: e.target.value})} />
                   </div>
                   <div>
                       <label className="block text-sm font-medium text-gray-900 mb-1">Edition</label>
                       <input className="w-full border p-2 rounded text-gray-900 focus:ring-blue-500 outline-none"
                         value={formData.edition} onChange={e => setFormData({...formData, edition: e.target.value})} />
                   </div>
                   <div>
                       <label className="block text-sm font-medium text-gray-900 mb-1">Language</label>
                       <input className="w-full border p-2 rounded text-gray-900 focus:ring-blue-500 outline-none"
                         value={formData.languages} onChange={e => setFormData({...formData, languages: e.target.value})} />
                   </div>
                 </div>

                {/* Searchable Dropdowns */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <SearchableDropdown label="Category" options={categories} selectedId={formData.categoryId}
                      onChange={(id) => setFormData({...formData, categoryId: id})} placeholder="-- Pilih Kategori --" />
                  </div>
                  <div>
                    <SearchableDropdown label="Publisher" options={publishers} selectedId={formData.publisherId}
                      onChange={(id) => setFormData({...formData, publisherId: id})} placeholder="-- Pilih Publisher --" />
                  </div>
                </div>

                {/* Tag Selectors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-6">
                    <TagSelector label="Authors" options={authors} selectedIds={formData.authorIds}
                        onChange={(id) => handleTagSelection(id, 'author')} />
                    <TagSelector label="Genres" options={genre} selectedIds={formData.genreIds}
                        onChange={(id) => handleTagSelection(id, 'genre')} />
                </div>

            </div> {/* End Kolom Kanan */}
          </div> {/* End Grid Layout */}

          {/* Submit Button */}
          <div className="mt-8 border-t pt-6 flex justify-end gap-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2 border bg-white rounded-md text-gray-700 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition flex items-center gap-2 disabled:bg-blue-400">
                {isSubmitting ? 'Creating...' : <><CheckCircle size={20}/> Create Book</>}
              </button>
          </div>

        </form>
      </div>
    </div>
  );
}