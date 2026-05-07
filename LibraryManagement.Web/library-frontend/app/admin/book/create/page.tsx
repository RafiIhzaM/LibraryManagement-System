"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBook } from "@/services/book";
import { getPublishersDropdown } from "@/services/publisher";
import { getAuthorsDropdown } from "@/services/author";
import { getCategoriesDropdown } from "@/services/categories";
import { getGenreDropdown } from "@/services/genre";
import { OptionItem } from "@/types/index";
import toast from "react-hot-toast";
import imageCompression from 'browser-image-compression';
import { X, UploadCloud, CheckCircle, Expand, Save, ImageIcon, Search, ChevronDown, Check } from "lucide-react";

// --- Searchable Dropdown ---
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
      <label className="block text-sm font-medium text-zinc-300 mb-1">
        {label} <span className="text-red-400">*</span>
      </label>
      {isOpen && <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-left flex justify-between items-center focus:ring-2 focus:ring-[#C89B7B] outline-none"
      >
        <span className={selectedItem ? "text-white" : "text-zinc-500"}>
          {selectedItem ? selectedItem.name : placeholder}
        </span>
        <ChevronDown size={16} className="text-zinc-500" />
      </button>

      {isOpen && (
        <div className="absolute z-20 mt-1 w-full bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl max-h-60 overflow-hidden flex flex-col">
          <div className="p-2 border-b border-zinc-700 sticky top-0 bg-zinc-800">
            <div className="flex items-center bg-zinc-900 border border-zinc-700 rounded-lg px-2">
              <Search size={14} className="text-zinc-500 mr-2" />
              <input
                type="text"
                autoFocus
                placeholder="Cari..."
                className="w-full py-1.5 text-sm outline-none bg-transparent text-white placeholder-zinc-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-sm text-zinc-500">Tidak ditemukan.</div>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => {
                    onChange(option.id);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-zinc-800 flex items-center justify-between ${
                    selectedId === option.id ? "bg-zinc-800 text-[#C89B7B] font-medium" : "text-zinc-300"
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

// --- Tag Selector ---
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
      <label className="block text-sm font-medium text-zinc-300 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2 mb-3 p-2 border border-zinc-700 rounded-xl bg-zinc-900 min-h-[45px]">
        {selectedItems.length === 0 && <span className="text-zinc-500 text-sm flex items-center h-full">Belum ada yang dipilih</span>}
        {selectedItems.map(item => (
          <span key={item.id} className="inline-flex items-center gap-1 bg-[#C89B7B]/10 text-[#C89B7B] text-sm px-3 py-1 rounded-full">
            {item.name}
            <button type="button" onClick={() => onChange(item.id)} className="text-[#C89B7B] hover:text-white"><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="border border-zinc-700 rounded-xl overflow-hidden">
        <div className="flex items-center border-b border-zinc-700 px-3 bg-zinc-800">
            <Search size={16} className="text-zinc-500 mr-2"/>
            <input type="text" placeholder={`Cari ${label}...`} className="w-full py-2 outline-none text-sm bg-transparent text-white placeholder-zinc-500"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
             {searchTerm && <button onClick={() => setSearchTerm("")} className="text-zinc-500 hover:text-zinc-300"><X size={14}/></button>}
        </div>
        <div className="h-40 overflow-y-auto bg-zinc-900 p-2">
            {filteredOptions.length === 0 ? <p className="text-center text-zinc-500 text-xs py-4">Kosong</p> :
                filteredOptions.map((option) => (
                <label key={option.id} className="flex items-center space-x-2 cursor-pointer mb-1 hover:bg-zinc-800 p-2 rounded-lg transition">
                    <input type="checkbox" checked={selectedIds.includes(option.id)} onChange={() => onChange(option.id)} className="w-4 h-4 text-[#C89B7B] rounded accent-[#C89B7B]" />
                    <span className="text-sm text-zinc-300 select-none">{option.name}</span>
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

  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  const [genre, setGenre] = useState<OptionItem[]>([]);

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

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [primaryIndex, setPrimaryIndex] = useState<number>(0);

  const [showSynopsisModal, setShowSynopsisModal] = useState(false);
  const [tempSynopsis, setTempSynopsis] = useState("");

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
      } catch {
        // error handled silently
      }
    };
    fetchMasters();
  }, []);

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

      const options = {
        maxSizeMB: 0.3,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
        fileType: "image/webp"
      };

      const compressToast = toast.loading("Memproses gambar...");

      try {
        const compressedFiles = await Promise.all(
          allowedFiles.map(async (file) => {
            try {
              const compressedBlob = await imageCompression(file, options);
              return new File([compressedBlob], file.name, {
                type: compressedBlob.type,
                lastModified: Date.now()
              });
            } catch {
              return file;
            }
          })
        );

        toast.dismiss(compressToast);

        setImageFiles(prev => [...prev, ...compressedFiles]);

        const newPreviews = compressedFiles.map(file => URL.createObjectURL(file));
        setImagePreviews(prev => [...prev, ...newPreviews]);

      } catch (error) {
        toast.dismiss(compressToast);
        toast.error("Terjadi kesalahan saat memproses gambar.");
      }
    }

    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => {
        URL.revokeObjectURL(prev[index]);
        return prev.filter((_, i) => i !== index);
    });
    setPrimaryIndex(prev => {
        if (index === prev) return 0;
        if (index < prev) return prev - 1;
        return prev;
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
        toast.error("Mohon pilih Category dan Publisher");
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

      const orderedFiles = primaryIndex > 0 && primaryIndex < imageFiles.length
          ? [imageFiles[primaryIndex], ...imageFiles.filter((_, i) => i !== primaryIndex)]
          : imageFiles;
      orderedFiles.forEach(file => data.append("ImageFiles", file));

      await createBook(data);

      toast.success("Buku berhasil disimpan!", { id: loadingToast });
      setTimeout(() => {
          router.push("/admin/book");
      }, 1500);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan buku.", { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center py-4">

      {/* --- MODAL SINOPSIS --- */}
      {showSynopsisModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-[#111111] border border-zinc-800 rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b border-zinc-800">
                    <h3 className="text-lg font-bold text-white">Tulis Sinopsis</h3>
                    <button onClick={() => setShowSynopsisModal(false)} className="text-zinc-400 hover:text-white"><X/></button>
                </div>
                <div className="p-4">
                    <textarea
                        className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white h-64 focus:ring-2 focus:ring-[#C89B7B] outline-none resize-none placeholder-zinc-500"
                        value={tempSynopsis} onChange={(e) => setTempSynopsis(e.target.value)}
                        placeholder="Tulis sinopsis lengkap di sini..."
                    />
                </div>
                <div className="p-4 border-t border-zinc-800 flex justify-end gap-2">
                    <button onClick={() => setShowSynopsisModal(false)} className="px-4 py-2 border border-zinc-700 rounded-xl text-zinc-300 hover:bg-zinc-800">Batal</button>
                    <button onClick={saveSynopsisModal} className="px-4 py-2 bg-[#C89B7B] text-black rounded-xl hover:bg-white font-semibold flex items-center gap-2">
                        <Save size={18}/> Simpan
                    </button>
                </div>
            </div>
        </div>
      )}

      <div className="bg-[#111111] border border-zinc-800 p-8 rounded-2xl w-full max-w-6xl">
        <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
            <h2 className="text-2xl font-bold font-serif text-[#C89B7B]">Tambah Buku Baru</h2>
            <button type="button" onClick={() => router.back()} className="text-zinc-400 hover:text-white flex items-center gap-1"><X size={20}/> Batal</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* --- KOLOM KIRI: IMAGE UPLOAD --- */}
            <div className="md:col-span-1 space-y-6">
                <div>
                    <h3 className="font-bold text-white mb-4 flex items-center gap-2"><ImageIcon size={20} className="text-[#C89B7B]"/> Cover Buku</h3>

                   <div className="border-2 border-dashed border-zinc-700 bg-zinc-900 p-6 text-center rounded-2xl hover:border-[#C89B7B] transition cursor-pointer relative mb-4">
                        <input type="file" multiple accept="image/*" onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                        <UploadCloud className="mx-auto text-[#C89B7B] mb-2" size={30} />
                        <p className="text-sm font-semibold text-white">Klik untuk Upload</p>
                        <p className="text-xs text-zinc-500">
                            Sisa slot: {4 - imageFiles.length} gambar
                        </p>
                    </div>

                    {imagePreviews.length > 0 && (
                        <p className="text-xs text-zinc-500 mb-2">Klik gambar untuk dijadikan Cover Utama.</p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                        {imagePreviews.map((src, index) => {
                            const isPrimary = index === primaryIndex;
                            return (
                                <div
                                    key={index}
                                    onClick={() => setPrimaryIndex(index)}
                                    className={`relative group border rounded-xl overflow-hidden h-32 bg-zinc-900 cursor-pointer transition ${isPrimary ? 'border-[#C89B7B] ring-2 ring-[#C89B7B]' : 'border-zinc-700 hover:border-zinc-500'}`}
                                >
                                    <img src={src} alt="Preview" className="w-full h-full object-cover" />
                                    <div className={`absolute top-1 left-1 w-5 h-5 rounded-full flex items-center justify-center border-2 ${isPrimary ? 'bg-[#C89B7B] border-[#C89B7B]' : 'bg-black/40 border-white/70'}`}>
                                        {isPrimary && <Check size={12} className="text-black" strokeWidth={3} />}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); removeImage(index); }}
                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                                    >
                                        <X size={12}/>
                                    </button>
                                    {isPrimary && <span className="absolute bottom-0 left-0 right-0 bg-[#C89B7B] text-black text-[10px] text-center py-0.5 font-semibold">Cover Utama</span>}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>


            {/* --- KOLOM KANAN: FORM FIELDS --- */}
            <div className="md:col-span-2 space-y-6">

                {/* Title */}
                <div>
                   <label className="block text-sm font-medium text-zinc-300 mb-1">Judul <span className="text-red-400">*</span></label>
                   <input required type="text" className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
                     value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="Masukkan Judul Buku" />
                </div>

                {/* Synopsis */}
                <div>
                   <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-zinc-300">Sinopsis</label>
                        <button type="button" onClick={openSynopsisModal} className="text-[#C89B7B] text-sm flex items-center gap-1 hover:underline font-medium">
                            <Expand size={16} /> Buka Editor
                        </button>
                   </div>
                   <textarea readOnly className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-zinc-400 h-32 cursor-not-allowed resize-none"
                        value={formData.synopsis} placeholder="Klik Buka Editor untuk mengisi sinopsis..." />
                </div>

                {/* Grid 3 Kolom */}
                <div className="grid grid-cols-3 gap-4">
                   <div>
                       <label className="block text-sm font-medium text-zinc-300 mb-1">ISBN</label>
                       <input className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-[#C89B7B] outline-none"
                         value={formData.isbn} onChange={e => setFormData({...formData, isbn: e.target.value})} />
                   </div>
                   <div>
                       <label className="block text-sm font-medium text-zinc-300 mb-1">Edisi</label>
                       <input className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-[#C89B7B] outline-none"
                         value={formData.edition} onChange={e => setFormData({...formData, edition: e.target.value})} />
                   </div>
                   <div>
                       <label className="block text-sm font-medium text-zinc-300 mb-1">Bahasa</label>
                       <input className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-[#C89B7B] outline-none"
                         value={formData.languages} onChange={e => setFormData({...formData, languages: e.target.value})} />
                   </div>
                 </div>

                {/* Dropdowns */}
                <div className="grid grid-cols-2 gap-6">
                  <SearchableDropdown label="Kategori" options={categories} selectedId={formData.categoryId}
                    onChange={(id) => setFormData({...formData, categoryId: id})} placeholder="-- Pilih Kategori --" />
                  <SearchableDropdown label="Penerbit" options={publishers} selectedId={formData.publisherId}
                    onChange={(id) => setFormData({...formData, publisherId: id})} placeholder="-- Pilih Penerbit --" />
                </div>

                {/* Tag Selectors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-zinc-800 pt-6">
                    <TagSelector label="Penulis" options={authors} selectedIds={formData.authorIds}
                        onChange={(id) => handleTagSelection(id, 'author')} />
                    <TagSelector label="Genre" options={genre} selectedIds={formData.genreIds}
                        onChange={(id) => handleTagSelection(id, 'genre')} />
                </div>

            </div>
          </div>

          {/* Submit */}
          <div className="mt-8 border-t border-zinc-800 pt-6 flex justify-end gap-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2.5 border border-zinc-700 rounded-xl text-zinc-300 hover:bg-zinc-800 transition">
                Batal
              </button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-[#C89B7B] text-black rounded-xl hover:bg-white transition flex items-center gap-2 font-semibold disabled:bg-zinc-700 disabled:text-zinc-400">
                {isSubmitting ? 'Menyimpan...' : <><CheckCircle size={20}/> Simpan Buku</>}
              </button>
          </div>

        </form>
      </div>
    </div>
  );
}
