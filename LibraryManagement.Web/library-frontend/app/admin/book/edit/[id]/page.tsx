"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getBookById, updateBook, toggleBookLock } from "@/services/book";
import { API_BASE_URL, getFullImageUrl } from "@/services/base";
import { getPublishersDropdown } from "@/services/publisher";
import { getAuthorsDropdown } from "@/services/author";
import { getCategoriesDropdown } from "@/services/categories";
import { getGenreDropdown } from "@/services/genre";
import { OptionItem, BookImage } from "@/types/index";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import imageCompression from 'browser-image-compression';

import { X, UploadCloud, CheckCircle, Expand, Save, ImageIcon, ChevronDown, Check, Search, Lock, Unlock, BookOpen } from "lucide-react";

// --- Tag Selector ---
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
            <button type="button" onClick={() => onChange(item.id)} className="text-[#C89B7B] hover:text-white">
              <X size={14} />
            </button>
          </span>
        ))}
      </div>

      <div className="border border-zinc-700 rounded-xl overflow-hidden">
        <div className="flex items-center border-b border-zinc-700 px-3 bg-zinc-800">
            <Search size={16} className="text-zinc-500 mr-2"/>
            <input
                type="text"
                placeholder={`Cari ${label}...`}
                className="w-full py-2 outline-none text-sm bg-transparent text-white placeholder-zinc-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="text-zinc-500 hover:text-zinc-300">
                    <X size={14}/>
                </button>
            )}
        </div>

        <div className="h-40 overflow-y-auto bg-zinc-900 p-2">
            {filteredOptions.length === 0 ? (
                <p className="text-center text-zinc-500 text-xs py-4">
                    Tidak ditemukan &quot;{searchTerm}&quot;
                </p>
            ) : (
                filteredOptions.map((option) => (
                <label key={option.id} className="flex items-center space-x-2 cursor-pointer mb-1 hover:bg-zinc-800 p-2 rounded-lg transition">
                    <input type="checkbox" value={option.id}
                        checked={selectedIds.includes(option.id)}
                        onChange={() => onChange(option.id)}
                        className="w-4 h-4 text-[#C89B7B] rounded accent-[#C89B7B]" />
                    <span className="text-sm text-zinc-300 select-none">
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
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>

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

  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [publishers, setPublishers] = useState<OptionItem[]>([]);
  const [authors, setAuthors] = useState<OptionItem[]>([]);
  const [genre, setGenre] = useState<OptionItem[]>([]);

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

  const [existingImages, setExistingImages] = useState<{ id: number, imageUrl: string, isPrimary: boolean }[]>([]);
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const [showSynopsisModal, setShowSynopsisModal] = useState(false);
  const [tempSynopsis, setTempSynopsis] = useState("");

  const [isLocked, setIsLocked] = useState(false);
  const [isTogglingLock, setIsTogglingLock] = useState(false);

  const [isEditorPick, setIsEditorPick] = useState(false);
  const [editorPickUntil, setEditorPickUntil] = useState<string>("");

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
          authorIds: bookData.authors ? bookData.authors.map((a: OptionItem) => a.id) : [],
          genreIds: bookData.genres ? bookData.genres.map((g: OptionItem) => g.id) : [],
        });

        setIsLocked(bookData.isLocked === true);
        setIsEditorPick(bookData.isEditorPick === true);
        setEditorPickUntil(bookData.editorPickUntil ? String(bookData.editorPickUntil).slice(0, 10) : "");

        if (bookData.bookImages) {
          setExistingImages(bookData.bookImages.map((img: BookImage) => ({
              id: img.id,
              imageUrl: img.imageUrl,
              isPrimary: img.isPrimary || false
          })));
        }

      } catch {
        alert("Gagal mengambil data.");
        router.push("/admin/book");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [bookId, router]);

  const handleToggleLock = async () => {
    const nextLocked = !isLocked;
    const confirmText = nextLocked
      ? "Kunci buku ini sebagai koleksi baca di tempat?\n\nSemua peminjaman Pending akan otomatis ditolak, antrian dihapus, dan email pemberitahuan dikirim ke user terkait. TIDAK ada penalti yang dikenakan."
      : "Buka kunci buku ini? Buku akan kembali tersedia untuk dipinjam.";
    const ok = await Swal.fire({
      title: nextLocked ? "Kunci Buku?" : "Buka Kunci?",
      text: confirmText,
      icon: nextLocked ? "warning" : "question",
      showCancelButton: true,
      confirmButtonText: nextLocked ? "Ya, Kunci" : "Ya, Buka",
      cancelButtonText: "Batal",
      background: "#111111",
      color: "#fff",
      confirmButtonColor: nextLocked ? "#dc2626" : "#0369a1",
    });
    if (!ok.isConfirmed) return;

    setIsTogglingLock(true);
    try {
      const result = await toggleBookLock(bookId, nextLocked);
      setIsLocked(result.isLocked);
      toast.success(result.message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengubah status kunci.");
    } finally {
      setIsTogglingLock(false);
    }
  };

  const handleTagSelection = (id: number, type: 'author' | 'genre') => {
    setFormData(prev => {
      const list = type === 'author' ? prev.authorIds : prev.genreIds;
      const newList = list.includes(id)
        ? list.filter(item => item !== id)
        : [...list, id];
      return { ...prev, [type === 'author' ? 'authorIds' : 'genreIds']: newList };
    });
  };

  const handleSetPrimaryImage = (imageId: number) => {
    setExistingImages(prev => prev.map(img => ({
        ...img,
        isPrimary: img.id === imageId
    })));
  };

  const handleDeleteExistingImage = async (imageId: number) => {
    const result = await Swal.fire({
      title: "Hapus gambar ini?",
      text: "Gambar akan ditandai untuk dihapus saat Anda menyimpan perubahan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true
    });

    if (result.isConfirmed) {
      setDeletedImageIds(prev => [...prev, imageId]);
      setExistingImages(prev => prev.filter(img => img.id !== imageId));
      toast.success("Gambar dihapus dari daftar", { duration: 1000 });
    }
  };

  const MAX_IMAGES = 4;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);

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

        setNewFiles(prev => [...prev, ...compressedFiles]);

      } catch (error) {
        toast.dismiss(compressToast);
        toast.error("Terjadi kesalahan saat memproses gambar.");
      }
    }

    e.target.value = '';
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
    const result = await Swal.fire({
      title: "Simpan Perubahan?",
      text: "Pastikan data buku sudah sesuai sebelum disimpan.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#C89B7B",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Ya, Simpan!",
      cancelButtonText: "Batal",
      reverseButtons: true
    });

    if (!result.isConfirmed) {
      return;
    }

    if (!formData.categoryId || !formData.publisherId) {
        toast.error("Mohon pilih Category dan Publisher");
        return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading("Menyimpan perubahan...");

    try {
      const data = new FormData();
      data.append("Title", formData.title);
      data.append("Synopsis", formData.synopsis);
      data.append("Isbn", formData.isbn || "-");
      data.append("Edition", formData.edition || "");
      data.append("Languages", formData.languages || "Indonesia");
      data.append("CategoryId", (formData.categoryId || 0).toString());
      data.append("PublisherId", (formData.publisherId || 0).toString());

      formData.authorIds.forEach(id => data.append("AuthorIds", id.toString()));
      formData.genreIds.forEach(id => data.append("GenreIds", id.toString()));

      if (newFiles.length > 0) {
        newFiles.forEach(file => data.append("ImageFiles", file));
      }

      deletedImageIds.forEach(id => data.append("DeletedImageIds", id.toString()));

      const primaryImage = existingImages.find(img => img.isPrimary);
      if (primaryImage) {
          data.append("PrimaryImageId", primaryImage.id.toString());
      }

      data.append("IsEditorPick", isEditorPick.toString());
      if (isEditorPick && editorPickUntil) {
        data.append("EditorPickUntil", new Date(editorPickUntil).toISOString());
      }

      await updateBook(bookId, data);
      toast.success("Buku berhasil diupdate!", { id: toastId });

      setTimeout(() => {
        router.push("/admin/book");
      }, 1500);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan data.";
      toast.error(errorMessage, { id: toastId });

    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-20 text-zinc-500">Memuat data...</div>;

  return (
    <div className="flex justify-center py-4">

      {/* --- MODAL SINOPSIS --- */}
      {showSynopsisModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-[#111111] border border-zinc-800 rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b border-zinc-800">
                    <h3 className="text-lg font-bold text-white">Edit Sinopsis</h3>
                    <button onClick={() => setShowSynopsisModal(false)} className="text-zinc-400 hover:text-white"><X/></button>
                </div>
                <div className="p-4">
                    <textarea
                        className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white h-64 focus:ring-2 focus:ring-[#C89B7B] outline-none resize-none placeholder-zinc-500"
                        value={tempSynopsis}
                        onChange={(e) => setTempSynopsis(e.target.value)}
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
            <h2 className="text-2xl font-bold font-serif text-[#C89B7B]">Edit Buku: <span className="text-white">{formData.title}</span></h2>
            <button type="button" onClick={() => router.back()} className="text-zinc-400 hover:text-white flex items-center gap-1"><X size={20}/> Batal</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* --- KOLOM KIRI: IMAGE GALLERY --- */}
            <div className="md:col-span-1 space-y-6">
                <div>
                    <h3 className="font-bold text-white mb-4 flex items-center gap-2"><ImageIcon size={20} className="text-[#C89B7B]"/> Cover Buku</h3>

                    <div className="space-y-3 mb-4">
                        {existingImages.length === 0 && <p className="text-zinc-500 text-sm italic">Tidak ada gambar tersimpan.</p>}
                        {existingImages.map((img) => (
                            <div key={img.id} className={`relative border rounded-xl p-2 flex gap-3 items-center bg-zinc-900 ${img.isPrimary ? 'ring-2 ring-[#C89B7B] bg-[#C89B7B]/5' : 'border-zinc-700'}`}>
                                <img src={getFullImageUrl(img.imageUrl)} alt="Cover" className="w-16 h-20 object-cover rounded-lg border border-zinc-700" />

                                <div className="flex-1">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={img.isPrimary}
                                            onChange={() => handleSetPrimaryImage(img.id)}
                                            className="w-4 h-4 accent-[#C89B7B] rounded cursor-pointer"
                                        />
                                        <span className={`text-sm font-medium ${img.isPrimary ? 'text-[#C89B7B]' : 'text-zinc-400'}`}>
                                            {img.isPrimary ? 'Cover Utama' : 'Jadikan Cover Utama'}
                                        </span>
                                    </label>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteExistingImage(img.id)}
                                    className="absolute top-[-8px] right-[-8px] bg-red-500/10 text-red-400 p-1 rounded-full hover:bg-red-500/20 shadow-sm border border-red-500/20"
                                    title="Hapus Gambar Ini"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="border-2 border-dashed border-zinc-700 bg-zinc-900 p-4 text-center rounded-2xl hover:border-[#C89B7B] transition cursor-pointer relative">
                        <input type="file" multiple accept="image/*"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <UploadCloud className="mx-auto text-[#C89B7B] mb-2" size={30} />
                        <p className="text-sm font-semibold text-white">Upload Gambar Baru</p>
                        <p className="text-xs text-zinc-500">
                            Sisa slot: {4 - (existingImages.length + newFiles.length)} gambar
                        </p>
                    </div>

                    {newFiles.length > 0 && (
                        <div className="mt-2 flex justify-between items-center bg-[#C89B7B]/10 text-[#C89B7B] p-2 rounded-xl text-sm">
                            <span>{newFiles.length} gambar baru siap diupload</span>
                            <button
                              type="button"
                              onClick={() => setNewFiles([])}
                              className="text-red-400 hover:text-red-300 hover:underline font-semibold"
                            >
                                Batal
                            </button>
                        </div>
                    )}
                </div>
            </div>


            {/* --- KOLOM KANAN: FORM FIELDS --- */}
            <div className="md:col-span-2 space-y-6">

                {/* Lock Buku Section */}
                <div className={`rounded-2xl p-4 border ${isLocked ? "bg-sky-500/10 border-sky-500/40" : "bg-zinc-900/60 border-zinc-700"}`}>
                  <div className="flex items-start gap-3">
                    <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${isLocked ? "bg-sky-500/20 text-sky-300" : "bg-zinc-800 text-zinc-400"}`}>
                      {isLocked ? <Lock size={18} /> : <BookOpen size={18} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold ${isLocked ? "text-sky-300" : "text-white"}`}>
                        {isLocked ? "Status: Terkunci (Baca di Tempat)" : "Status: Tersedia untuk Dipinjam"}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        {isLocked
                          ? "Buku ini hanya dapat dibaca di perpustakaan. Customer tidak bisa meminjam pulang atau masuk antrian."
                          : "Kunci buku jika ingin menjadikannya koleksi khusus baca di tempat (mis. buku langka / edisi terbatas)."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleLock}
                      disabled={isTogglingLock}
                      className={`shrink-0 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                        isLocked
                          ? "bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                          : "bg-red-500 text-white hover:bg-red-600"
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isTogglingLock ? (
                        "Memproses..."
                      ) : isLocked ? (
                        <><Unlock size={14} /> Buka Kunci</>
                      ) : (
                        <><Lock size={14} /> Lock Buku</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Editor Pick Section */}
                <div className={`rounded-2xl p-4 border ${isEditorPick ? "bg-[#C89B7B]/10 border-[#C89B7B]/40" : "bg-zinc-900/60 border-zinc-700"}`}>
                  <div className="flex items-start gap-3">
                    <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${isEditorPick ? "bg-[#C89B7B]/20 text-[#C89B7B]" : "bg-zinc-800 text-zinc-400"}`}>
                      ★
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isEditorPick}
                          onChange={(e) => setIsEditorPick(e.target.checked)}
                          className="w-4 h-4 accent-[#C89B7B]"
                        />
                        <span className={`text-sm font-bold ${isEditorPick ? "text-[#C89B7B]" : "text-white"}`}>
                          Tandai sebagai Editor Pick
                        </span>
                      </label>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        Buku ini akan ditampilkan di slot &quot;Edisi Pekan Ini&quot; pada halaman utama.
                      </p>
                      {isEditorPick && (
                        <div className="mt-3">
                          <label className="block text-xs text-zinc-400 mb-1">Berlaku hingga (opsional)</label>
                          <input
                            type="date"
                            value={editorPickUntil}
                            onChange={(e) => setEditorPickUntil(e.target.value)}
                            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-[#C89B7B] outline-none"
                          />
                          <p className="text-[10px] text-zinc-500 mt-1">Kosongkan untuk berlaku tanpa batas waktu.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Title */}
                <div>
                   <label className="block text-sm font-medium text-zinc-300 mb-1">Judul <span className="text-red-400">*</span></label>
                   <input required type="text" className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none"
                     value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
                </div>

                {/* Synopsis */}
                <div>
                   <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-zinc-300">Sinopsis</label>
                        <button type="button" onClick={openSynopsisModal} className="text-[#C89B7B] text-sm flex items-center gap-1 hover:underline font-medium">
                            <Expand size={16} /> Buka Editor
                        </button>
                   </div>
                   <div className="relative">
                        <textarea readOnly className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-zinc-400 h-32 cursor-not-allowed resize-none"
                            value={formData.synopsis ? formData.synopsis : "Tidak ada sinopsis."}
                        />
                   </div>
                   <p className="text-xs text-zinc-500 mt-1">Klik &quot;Buka Editor&quot; untuk mengubah isi sinopsis.</p>
                </div>

                {/* ISBN, Edition, Lang */}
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

                {/* DROPDOWNS */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-1">Kategori <span className="text-red-400">*</span></label>
                    <select className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-xl text-white focus:ring-[#C89B7B] outline-none"
                      value={formData.categoryId}
                      onChange={(e) => setFormData({...formData, categoryId: Number(e.target.value)})}>
                      <option value={0}>-- Pilih Kategori --</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                 <div>
                    <SearchableDropdown
                      label="Penerbit"
                      options={publishers}
                      selectedId={formData.publisherId}
                      onChange={(id) => setFormData({ ...formData, publisherId: id })}
                      placeholder="-- Pilih Penerbit --"
                    />
                  </div>
                </div>

                {/* MULTI-SELECT TAGS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-zinc-800 pt-6">
                    <TagSelector
                        label="Penulis"
                        options={authors}
                        selectedIds={formData.authorIds}
                        onChange={(id) => handleTagSelection(id, 'author')}
                    />
                     <TagSelector
                        label="Genre"
                        options={genre}
                        selectedIds={formData.genreIds}
                        onChange={(id) => handleTagSelection(id, 'genre')}
                    />
                </div>

            </div>
          </div>

          {/* Submit */}
          <div className="mt-8 border-t border-zinc-800 pt-6 flex justify-end gap-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2.5 border border-zinc-700 rounded-xl text-zinc-300 hover:bg-zinc-800 transition">
                Batal
              </button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-[#C89B7B] text-black rounded-xl hover:bg-white transition flex items-center gap-2 font-semibold disabled:bg-zinc-700 disabled:text-zinc-400">
                {isSubmitting ? 'Menyimpan...' : <><CheckCircle size={20}/> Update Buku</>}
              </button>
          </div>

        </form>
      </div>
    </div>
  );
}
