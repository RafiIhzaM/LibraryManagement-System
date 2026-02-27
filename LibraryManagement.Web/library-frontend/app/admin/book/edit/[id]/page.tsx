"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getBookById, updateBook } from "@/services/book";
import { getPublishersDropdown } from "@/services/publisher";
import { getAuthorsDropdown } from "@/services/author";
import { getCategoriesDropdown } from "@/services/categories";
import { getGenreDropdown } from "@/services/genre";
import { OptionItem } from "@/types/index";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import imageCompression from 'browser-image-compression';

// Import Icons
import { X, UploadCloud, CheckCircle, Expand, Save, Trash2, ImageIcon, ChevronDown, Check, Search } from "lucide-react";

// --- KOMPONEN PEMBANTU: Tag Selector (Chips + Checkboxes) ---
interface TagSelectorProps {
  label: string;
  options: OptionItem[];
  selectedIds: number[];
  onChange: (id: number) => void;
}

interface SearchableDropdownProps {
  label: string;
  options: OptionItem[];
  selectedId: number;
  onChange: (id: number) => void;
  placeholder?: string;
}

const TagSelector = ({ label, options, selectedIds, onChange }: TagSelectorProps) => {
  // 1. State untuk menyimpan keyword pencarian
  const [searchTerm, setSearchTerm] = useState("");

  // 2. Logic Filter: Filter options berdasarkan nama yang diketik
  const filteredOptions = options.filter((opt) => 
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Ambil item yang sudah dipilih untuk ditampilkan di Chips
  const selectedItems = options.filter(opt => selectedIds.includes(opt.id));

  return (
    <div>
      <label className="block text-sm font-medium text-gray-900 mb-2">{label}</label>
      
      {/* AREA 1: CHIPS (Item yang terpilih) - Tetap muncul walau di-search */}
      <div className="flex flex-wrap gap-2 mb-3 p-2 border rounded-md bg-gray-50 min-h-[45px]">
        {selectedItems.length === 0 && <span className="text-gray-400 text-sm flex items-center h-full">Belum ada yang dipilih</span>}
        {selectedItems.map(item => (
          <span key={item.id} className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full animate-fadeIn">
            {item.name}
            <button type="button" onClick={() => onChange(item.id)} className="text-blue-600 hover:text-blue-900">
              <X size={14} />
            </button>
          </span>
        ))}
      </div>

      {/* AREA 2: SEARCH BAR & LIST */}
      <div className="border rounded-md overflow-hidden">
        
        {/* Input Search */}
        <div className="flex items-center border-b px-3 bg-white">
            <Search size={16} className="text-gray-400 mr-2"/>
            <input 
                type="text" 
                placeholder={`Cari ${label}...`} 
                className="w-full py-2 outline-none text-sm text-gray-700"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="text-gray-400 hover:text-gray-600">
                    <X size={14}/>
                </button>
            )}
        </div>

        {/* Daftar Checkbox (Scrollable) */}
        <div className="h-40 overflow-y-auto bg-white p-2">
            {filteredOptions.length === 0 ? (
                <p className="text-center text-gray-400 text-xs py-4">
                    Tidak ditemukan "{searchTerm}"
                </p>
            ) : (
                filteredOptions.map((option) => (
                <label key={option.id} className="flex items-center space-x-2 cursor-pointer mb-1 hover:bg-blue-50 p-2 rounded transition">
                    <input type="checkbox" value={option.id}
                        checked={selectedIds.includes(option.id)}
                        onChange={() => onChange(option.id)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                    <span className="text-sm text-gray-700 select-none">
                        {/* Highlight text logic (Optional simple highlighting) */}
                        {option.name}
                    </span>
                </label>
                ))
            )}
        </div>
      </div>
    </div>
  );
};

const SearchableDropdown = ({ label, options, selectedId, onChange, placeholder = "-- Select --" }: SearchableDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // 1. Logic Sorting: Urutkan A-Z berdasarkan nama
  const sortedOptions = [...options].sort((a, b) => a.name.localeCompare(b.name));

  // 2. Logic Filter: Cari berdasarkan search term
  const filteredOptions = sortedOptions.filter((opt) =>
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Cari nama item yang sedang terpilih untuk ditampilkan di tombol
  const selectedItem = options.find((opt) => opt.id === selectedId);

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-900 mb-1">
        {label} <span className="text-red-500">*</span>
      </label>

      {/* TRIGGER BUTTON (Tampilan seperti Input) */}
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

      {/* DROPDOWN MENU (Muncul saat isOpen = true) */}
      {isOpen && (
        <>
          {/* Overlay transparan untuk menutup dropdown saat klik di luar */}
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>

          <div className="absolute z-20 mt-1 w-full bg-white border rounded shadow-xl max-h-60 overflow-hidden flex flex-col animate-fadeIn">
            
            {/* Search Box Sticky di Atas */}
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

            {/* List Items */}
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
                      setSearchTerm(""); // Reset search setelah memilih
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
        </>
      )}
    </div>
  );
};


// --- KOMPONEN UTAMA PAGE ---
export default function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const bookId = Number(resolvedParams.id);
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Master Data States
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  const [genre, setGenre] = useState<OptionItem[]>([]);

  // Form States
  const [formData, setFormData] = useState({
    title: "",
    synopsis: "",
    isbn: "",
    edition: "",
    languages: "",
    categoryId: 0,
    publisherId: 0,
    authorIds: [] as number[],
    genreIds: [] as number[],
  });

  // Image States
  // Menyimpan daftar gambar yang sudah ada di DB
  const [existingImages, setExistingImages] = useState<{ id: number, imageUrl: string, isPrimary: boolean }[]>([]);
  // Menyimpan ID gambar yang dihapus user
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
  // Menyimpan file baru yang diupload
  const [newFiles, setNewFiles] = useState<File[]>([]);

  // Synopsis Modal States
  const [showSynopsisModal, setShowSynopsisModal] = useState(false);
  const [tempSynopsis, setTempSynopsis] = useState("");

  // LOAD DATA
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const [bookData, catData, pubData, authData, genData] = await Promise.all([
          getBookById(bookId),
          getCategoriesDropdown(),
          getPublishersDropdown(),
          getAuthorsDropdown(),
          getGenreDropdown()
        ]);

        setCategories(catData);
        setPublishers(pubData);
        setAuthors(authData);
        setGenre(genData);

        setFormData({
          title: bookData.title,
          synopsis: bookData.synopsis || "",
          isbn: bookData.isbn,
          edition: bookData.edition || "",
          languages: bookData.languages || "",
          categoryId: bookData.categoryId || 0,
          publisherId: bookData.publisherId || 0,
          authorIds: bookData.authors ? bookData.authors.map((a: any) => a.id) : [],
          genreIds: bookData.genres ? bookData.genres.map((g: any) => g.id) : [],
        });

        // Load existing images
        if (bookData.bookImages) {
          setExistingImages(bookData.bookImages.map((img: any) => ({
              id: img.id,
              imageUrl: img.imageUrl,
              isPrimary: img.isPrimary || false
          })));
        }

      } catch (error) {
        console.error(error);
        alert("Gagal mengambil data.");
        router.push("/admin/book");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [bookId, router]);

  // HANDLERS

  // Handler Tag/Checkbox (Reusable)
  const handleTagSelection = (id: number, type: 'author' | 'genre') => {
    setFormData(prev => {
      const list = type === 'author' ? prev.authorIds : prev.genreIds;
      const newList = list.includes(id) 
        ? list.filter(item => item !== id) // Remove
        : [...list, id]; // Add
      return { ...prev, [type === 'author' ? 'authorIds' : 'genreIds']: newList };
    });
  };

  // Handler Image: Set Primary
  const handleSetPrimaryImage = (imageId: number) => {
    setExistingImages(prev => prev.map(img => ({
        ...img,
        isPrimary: img.id === imageId // Hanya ID yang diklik jadi true, sisanya false
    })));
  };

  // Handler Image: Delete Existing
  const handleDeleteExistingImage = async (imageId: number) => {
    const result = await Swal.fire({
      title: "Hapus gambar ini?",
      text: "Gambar akan ditandai untuk dihapus saat Anda menyimpan perubahan.",
      icon: "warning", // Icon peringatan (tanda seru)
      showCancelButton: true,
      confirmButtonColor: "#ef4444", // Warna merah (karena ini aksi destruktif/hapus)
      cancelButtonColor: "#6b7280", // Warna abu-abu untuk batal
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true // Tombol Batal di kiri, Hapus di kanan
    });

    if (result.isConfirmed) { 
      setDeletedImageIds(prev => [...prev, imageId]); // Masukkan ke daftar hapus
      setExistingImages(prev => prev.filter(img => img.id !== imageId)); // Hapus dari tampilan
      toast.success("Gambar dihapus dari daftar", { duration: 1000 });
    }
  };

  const MAX_IMAGES = 4;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      
      // 1. Hitung sisa slot (Total gambar yang sudah ada + gambar baru)
      const currentTotal = existingImages.length + newFiles.length;
      const availableSlots = MAX_IMAGES - currentTotal; 

      if (availableSlots <= 0) {
        toast.error(`Total maksimal gambar adalah ${MAX_IMAGES}!`);
        e.target.value = ''; 
        return;
      }

      const allowedFiles = selectedFiles.slice(0, availableSlots);
      if (selectedFiles.length > availableSlots) {
        toast.error(`Hanya ${availableSlots} gambar yang ditambahkan. Maksimal ${MAX_IMAGES} gambar!`);
      }

      // 2. Siapkan opsi kompresi
      const options = {
        maxSizeMB: 0.3,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
        fileType: "image/webp"
      };

      const compressToast = toast.loading("Memproses gambar...");

      try {
        // 3. Kompresi berjalan paralel
        const compressedFiles = await Promise.all(
          allowedFiles.map(async (file) => {
            try {
              const compressedBlob = await imageCompression(file, options);
              return new File([compressedBlob], file.name, { 
                type: compressedBlob.type, 
                lastModified: Date.now() 
              });
            } catch (error) {
              console.error("Gagal kompres file:", file.name, error);
              return file; 
            }
          })
        );

        toast.dismiss(compressToast);

        // 4. FIX: Gunakan setNewFiles (karena ini halaman Edit)
        setNewFiles(prev => [...prev, ...compressedFiles]);
        
        // Catatan: setImagePreviews dihapus dari sini karena di UI EditBook
        // kita hanya menampilkan teks "{X} gambar baru siap diupload"

      } catch (error) {
        toast.dismiss(compressToast);
        toast.error("Terjadi kesalahan saat memproses gambar.");
      }
    }
    
    // Reset input agar bisa memilih file yang sama lagi
    e.target.value = ''; 
  };

  // Handler Synopsis Modal
  const openSynopsisModal = () => {
    setTempSynopsis(formData.synopsis); // Copy data saat ini ke temp
    setShowSynopsisModal(true);
  };

  const saveSynopsisModal = () => {
    setFormData({ ...formData, synopsis: tempSynopsis }); // Simpan temp ke main state
    setShowSynopsisModal(false);
  };


  // SUBMIT
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await Swal.fire({
      title: "Simpan Perubahan?",
      text: "Pastikan data buku sudah sesuai sebelum disimpan.",
      icon: "question", // Bisa "warning", "info", "success", "error", "question"
      showCancelButton: true,
      confirmButtonColor: "#2563eb", // Warna biru (sesuaikan dengan tema Tailwind Anda)
      cancelButtonColor: "#ef4444", // Warna merah
      confirmButtonText: "Ya, Simpan!",
      cancelButtonText: "Batal",
      reverseButtons: true // Membalik posisi tombol Yes & No agar UX lebih baik
    });

    if (!result.isConfirmed) {
      return; 
    }

    if (!formData.categoryId || !formData.publisherId) {
        toast.error("Mohon pilih Category dan Publisher"); // Pengganti alert
        return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading("Menyimpan perubahan...");

    try {
      const data = new FormData();
      // Append Basic Data
      data.append("Title", formData.title); 
      data.append("Synopsis", formData.synopsis);
      data.append("Isbn", formData.isbn || "-");
      data.append("Edition", formData.edition || "");
      data.append("Languages", formData.languages || "Indonesia");
      data.append("CategoryId", (formData.categoryId || 0).toString());
      data.append("PublisherId", (formData.publisherId || 0).toString());

      // Append Array IDs (Authors & Genres)
      formData.authorIds.forEach(id => data.append("AuthorIds", id.toString()));
      formData.genreIds.forEach(id => data.append("GenreIds", id.toString()));

      // --- APPEND IMAGE CHANGES ---

      // 1. Gambar Baru
      if (newFiles.length > 0) {
        newFiles.forEach(file => data.append("ImageFiles", file));
      }

      // 2. Gambar yang Dihapus (Kirim list ID ke backend untuk dihapus di DB)
      deletedImageIds.forEach(id => data.append("DeletedImageIds", id.toString()));

      // 3. Set Primary Cover Baru
      // Cari gambar mana yang ditandai isPrimary di state
      const primaryImage = existingImages.find(img => img.isPrimary);
      if (primaryImage) {
          // Kirim ID gambar yang jadi cover utama
          data.append("PrimaryImageId", primaryImage.id.toString());
      }

      await updateBook(bookId, data);
      toast.success("Buku berhasil diupdate!", { id: toastId });

      setTimeout(() => {
        router.push("/admin/book");
      }, 1500);

    } catch (error: any) {
      console.error(error);
      const errorMessage = error.message || "Terjadi kesalahan saat menyimpan data.";
      toast.error(errorMessage, { id: toastId });
      
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading data...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
        
      {/* --- MODAL SINOPSIS --- */}
      {showSynopsisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-800">Edit Full Synopsis</h3>
                    <button onClick={() => setShowSynopsisModal(false)} className="text-gray-500 hover:text-gray-700"><X/></button>
                </div>
                <div className="p-4">
                    <textarea 
                        className="w-full border p-3 rounded-md text-gray-900 h-64 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                        value={tempSynopsis}
                        onChange={(e) => setTempSynopsis(e.target.value)}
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
            <h2 className="text-2xl font-bold text-gray-800">Edit Book: <span className="text-blue-600">{formData.title}</span></h2>
            <button type="button" onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 flex items-center gap-1"><X size={20}/> Cancel</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          {/* GRID LAYOUT: KIRI (Gambar) - KANAN (Form) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* --- KOLOM KIRI: IMAGE GALLERY --- */}
            <div className="md:col-span-1 space-y-6">
                <div>
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><ImageIcon size={20}/> Book Covers</h3>
                    
                    {/* Daftar Gambar Existing */}
                    <div className="space-y-3 mb-4">
                        {existingImages.length === 0 && <p className="text-gray-400 text-sm italic">Tidak ada gambar tersimpan.</p>}
                        {existingImages.map((img) => (
                            <div key={img.id} className={`relative border rounded-lg p-2 flex gap-3 items-center bg-gray-50 ${img.isPrimary ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}>
                                {/* Gambar Thumbnail */}
                                <img src={img.imageUrl} alt="Cover" className="w-16 h-20 object-cover rounded border" />
                                
                                <div className="flex-1">
                                    {/* Checkbox Set Primary */}
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input 
                                            type="checkbox" 
                                            checked={img.isPrimary} 
                                            onChange={() => handleSetPrimaryImage(img.id)}
                                            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                                        />
                                        <span className={`text-sm font-medium ${img.isPrimary ? 'text-blue-700' : 'text-gray-600'}`}>
                                            {img.isPrimary ? 'Main Cover' : 'Set as Main Cover'}
                                        </span>
                                    </label>
                                </div>

                                {/* Tombol Delete Image (Pojok Kanan Atas) */}
                                <button 
                                    type="button"
                                    onClick={() => handleDeleteExistingImage(img.id)}
                                    className="absolute top-[-8px] right-[-8px] bg-red-100 text-red-600 p-1 rounded-full hover:bg-red-200 shadow-sm"
                                    title="Hapus Gambar Ini"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Upload New Image */}
                    <div className="border-2 border-dashed border-blue-300 bg-blue-50 p-4 text-center rounded-lg hover:bg-blue-100 transition cursor-pointer relative">
                        <input type="file" multiple accept="image/*"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                        />
                        <UploadCloud className="mx-auto text-blue-500 mb-2" size={30} />
                        <p className="text-sm font-semibold text-blue-700">Upload New Images</p>
                        <p className="text-xs text-blue-500">
                            Sisa slot: {4 - (existingImages.length + newFiles.length)} gambar
                        </p>
                    </div>

                    {/* Tampilkan jumlah file baru dan tombol batal */}
                    {newFiles.length > 0 && (
                        <div className="mt-2 flex justify-between items-center bg-blue-100 text-blue-800 p-2 rounded text-sm">
                            <span>{newFiles.length} gambar baru siap diupload</span>
                            <button 
                              type="button" 
                              onClick={() => setNewFiles([])} 
                              className="text-red-600 hover:text-red-800 hover:underline font-semibold"
                            >
                                Batal
                            </button>
                        </div>
                    )}
                </div>
            </div>


            {/* --- KOLOM KANAN: FORM FIELDS --- */}
            <div className="md:col-span-2 space-y-6">
                
                {/* Title */}
                <div>
                   <label className="block text-sm font-medium text-gray-900 mb-1">Title <span className="text-red-500">*</span></label>
                   <input required type="text" className="w-full border p-2 rounded text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                     value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
                </div>

                {/* Synopsis dengan Tombol Pop-up */}
                <div>
                   <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-gray-900">Synopsis</label>
                        <button type="button" onClick={openSynopsisModal} className="text-blue-600 text-sm flex items-center gap-1 hover:underline font-medium">
                            <Expand size={16} /> Open Editor
                        </button>
                   </div>
                   <div className="relative">
                        {/* Textarea ReadOnly */}
                        <textarea readOnly className="w-full border p-3 rounded text-gray-600 h-32 bg-gray-50 cursor-not-allowed resize-none"
                            value={formData.synopsis ? formData.synopsis : "Tidak ada sinopsis."} 
                        />
                        {/* Overlay agar terlihat seperti disabled tapi bisa diklik tombolnya */}
                         <div className="absolute inset-0 bg-transparent pointer-events-none shadow-inner rounded"></div>
                   </div>
                   <p className="text-xs text-gray-500 mt-1">Klik "Open Editor" untuk mengubah isi sinopsis.</p>
                </div>

                {/* ISBN, Edition, Lang */}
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

                {/* DROPDOWNS (Category & Publisher) */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1">Category <span className="text-red-500">*</span></label>
                    <select className="w-full border p-2 rounded text-gray-900 bg-white focus:ring-blue-500 outline-none"
                      value={formData.categoryId}
                      onChange={(e) => setFormData({...formData, categoryId: Number(e.target.value)})}>
                      <option value={0}>-- Select Category --</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                 <div>
                    <SearchableDropdown
                      label="Publisher"
                      options={publishers} // Data publisher dari API
                      selectedId={formData.publisherId} // State ID yang dipilih
                      onChange={(id) => setFormData({ ...formData, publisherId: id })} // Update state
                      placeholder="-- Pilih Publisher --"
                    />
                  </div>
                </div>

                {/* MULTI-SELECT TAGS (Authors & Genres) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-6">
                    {/* Menggunakan Komponen TagSelector */}
                    <TagSelector 
                        label="Authors"
                        options={authors}
                        selectedIds={formData.authorIds}
                        onChange={(id) => handleTagSelection(id, 'author')}
                    />
                     <TagSelector 
                        label="Genres"
                        options={genre}
                        selectedIds={formData.genreIds}
                        onChange={(id) => handleTagSelection(id, 'genre')}
                    />
                </div>

            </div> {/* End Kolom Kanan */}
          </div> {/* End Grid Layout */}

          {/* Submit Button Section */}
          <div className="mt-8 border-t pt-6 flex justify-end gap-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2 border bg-white rounded-md text-gray-700 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition flex items-center gap-2 disabled:bg-blue-400">
                {isSubmitting ? 'Saving...' : <><CheckCircle size={20}/> Update Book</>}
              </button>
          </div>

        </form>
      </div>
    </div>
  );
}