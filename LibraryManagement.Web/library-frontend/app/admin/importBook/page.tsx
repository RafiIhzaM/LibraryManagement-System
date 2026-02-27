"use client";

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import { UploadCloud, FileSpreadsheet, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { getBooks, createBook } from "@/services/book"; 
import { getAllAuthors, createAuthor } from "@/services/author";
import { getAllPublishers, createPublisher } from "@/services/publisher"; 
import { getAllGenre, createGenre } from "@/services/genre";

interface ExcelRow {
  NO: number;
  Judul: string;
  Penulis: string;
  Penerbit: string;
  Kategori: string;
  Genre: string;
  Bahasa: string;
  ISBN?: string;
}

export default function ImportBookPage() {
  const [file, setFile] = useState<File | null>(null);
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  
  const [authorMap, setAuthorMap] = useState<Map<string, number>>(new Map());
  const [publisherMap, setPublisherMap] = useState<Map<string, number>>(new Map());
  const [genreMap, setGenreMap] = useState<Map<string, number>>(new Map());
  const [existingTitles, setExistingTitles] = useState<Set<string>>(new Set());

  // 1. Fetch Data Awal
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [booksRes, authorsRes, pubRes, genreRes] = await Promise.all([
          // FIX 1: Minta pageSize besar agar semua judul terambil untuk validasi duplikat
          getBooks({ pageSize: 10000, pageNumber: 1 }), 
          getAllAuthors(),
          getAllPublishers(),
          getAllGenre()
        ]);

        const aMap = new Map();
        authorsRes.forEach((a: any) => aMap.set(a.name.toLowerCase().trim(), a.id));
        setAuthorMap(aMap);

        const pMap = new Map();
        pubRes.forEach((p: any) => pMap.set(p.name.toLowerCase().trim(), p.id));
        setPublisherMap(pMap);

        const gMap = new Map();
        genreRes.forEach((g: any) => gMap.set(g.name.toLowerCase().trim(), g.id));
        setGenreMap(gMap);

        // FIX 2: Akses properti .items karena booksRes sekarang adalah PagedResult
        // FIX 3: Tambahkan <string> pada Set untuk mengatasi error type 'unknown'
        const titles = new Set<string>(
            booksRes.items.map((b: any) => b.title.toLowerCase().trim())
        );
        setExistingTitles(titles);

        setLoading(false);
      } catch (err) {
        console.error("Gagal load data master", err);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- LOGIC BARU 1: Mapping String Kategori ke ID Integer ---
  const getCategoryId = (rawCategory: string): number => {
      if (!rawCategory) return 1; // Default Fiction jika kosong
      const upper = String(rawCategory).trim().toUpperCase();
      
      // Sesuaikan dengan ID di Database Anda (1=Fiction, 2=Non-Fiction)
      if (upper === "FIKSI" || upper === "FICTION") return 1;
      if (upper === "NON-FIKSI" || upper === "NON FIKSI" || upper === "NON-FICTION") return 2;
      
      return 1; // Fallback default
  };

  // --- LOGIC BARU 2: Find or Create Single ID ---
  const getOrCreateSingleId = async (
    name: string, 
    map: Map<string, number>, 
    createFn: (formData: FormData) => Promise<any>,
    fieldName: string
  ): Promise<number | null> => {
      // FIX: Cek jika name kosong/undefined
      if (!name) return null; 

      const cleanName = String(name).trim(); // Paksa convert String dulu
      if (cleanName === "") return null;

      const key = cleanName.toLowerCase();
      if (map.has(key)) return map.get(key)!;

      try {
          setLogs(prev => [...prev, `Info: Membuat ${fieldName} baru: "${cleanName}"`]);
          const formData = new FormData();
          if (fieldName === "Author") formData.append("authorname", cleanName);
          else formData.append("name", cleanName); 

          const newData = await createFn(formData);
          map.set(key, newData.id);
          return newData.id;
      } catch (error: any) {
          setLogs(prev => [...prev, `Gagal Create ${fieldName} "${cleanName}": ${error.message}`]);
          return null;
      }
  };

  // --- Handle Multi Value (Pemisah Koma ATAU Dan) ---
  const getOrCreateListIds = async (
    rawString: string,
    map: Map<string, number>,
    createFn: (formData: FormData) => Promise<any>,
    fieldName: string
  ): Promise<number[]> => {
      // 1. Safety Check: Pastikan tidak null/undefined
      if (!rawString) return [];

      const str = String(rawString);

      let names = str.split(/[&,]+/);

      // 4. Bersihkan spasi (Trim) & Hapus string kosong
      const cleanNames = names
          .map(s => s.trim())
          .filter(s => s !== "" && s !== "-"); 
      
      const ids: number[] = [];

      for (const name of cleanNames) {
          // Panggil fungsi create single ID untuk setiap nama yang sudah dipecah
          const id = await getOrCreateSingleId(name, map, createFn, fieldName);
          if (id) ids.push(id);
      }
      return ids;
  };

  const handleFile = (selectedFile: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: "binary" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const parsedData = XLSX.utils.sheet_to_json(sheet) as any[];

        const normalizedData = parsedData.map(row => {
            const newRow: any = {};
            Object.keys(row).forEach(key => {
                let cleanKey = key.trim();
                if (cleanKey.toUpperCase() === "JUDUL" || cleanKey.toUpperCase() === "JUDUL BUKU") cleanKey = "Judul";
                if (cleanKey.toUpperCase() === "PENULIS") cleanKey = "Penulis";
                if (cleanKey.toUpperCase() === "PENERBIT") cleanKey = "Penerbit";
                if (cleanKey.toUpperCase() === "GENRE") cleanKey = "Genre";
                if (cleanKey.toUpperCase() === "KATEGORI") cleanKey = "Kategori";
                if (cleanKey.toUpperCase() === "BAHASA") cleanKey = "Bahasa";
                if (cleanKey.toUpperCase() === "ISBN") cleanKey = "ISBN";
                newRow[cleanKey] = row[key];
            });
            return newRow;
        });

        const cleanData = normalizedData.filter(row => {
            if (!row.Judul) return false;
            
            const titleStr = String(row.Judul).toLowerCase().trim();
            
            // 1. Cek apakah judul ini SUDAH ADA di database atau di baris excel sebelumnya
            if (existingTitles.has(titleStr)) {
                return false; // Skip, ini adalah duplikat
            }

            // 2. Jika lolos (belum ada), MASUKKAN judul ini ke dalam Set.
            // Ini sangat penting agar jika di dalam 1 file Excel ada 2 baris 
            // dengan judul yang sama, baris kedua akan otomatis ditolak.
            existingTitles.add(titleStr);
            
            return true;
        });
        
        if (cleanData.length < normalizedData.length) {
            setLogs(prev => [...prev, `Info: ${normalizedData.length - cleanData.length} buku duplikat dilewati.`]);
        }
        
        setFile(selectedFile);
        setExcelData(cleanData);
    };
    reader.readAsBinaryString(selectedFile);
  };

  const handleImport = async () => {
    setImporting(true);
    let successCount = 0;
    let failCount = 0;

    for (const row of excelData) {
      try {
        // A. AUTHORS (Multi Value)
        // Akan memecah "Barbara, Terry" menjadi List ID [92, 93]
        const authorIds = await getOrCreateListIds(row.Penulis, authorMap, createAuthor, "Author");
        
        // B. GENRES (Multi Value)
        const genreIds = await getOrCreateListIds(row.Genre, genreMap, createGenre, "Genre");

        // C. PUBLISHER (Single Value - Karena Backend Book hanya punya 1 PublisherId)
        // Jika di excel ada koma, kita ambil yang pertama saja atau anggap satu nama perusahaan.
        // Hati-hati memecah publisher pakai koma, karena ada nama PT "Little, Brown" (Koma bagian dari nama).
        const publisherId = await getOrCreateSingleId(row.Penerbit, publisherMap, createPublisher, "Publisher");

        if (authorIds.length === 0 || !publisherId) {
            setLogs(prev => [...prev, `Skip "${row.Judul}": Data Author/Publisher gagal diproses.`]);
            failCount++;
            continue; 
        }

        // --- STEP: CREATE BOOK ---
        const formData = new FormData();
        formData.append("Title", String(row.Judul));
        formData.append("Synopsis", `Bahasa: ${row.Bahasa}`);
        formData.append("Isbn", row.ISBN ? String(row.ISBN) : "-");
        formData.append("Languages", row.Bahasa || "Indonesia");
        
        // FIX CATEGORY ID (Kirim Angka 1 atau 2)
        const catId = getCategoryId(row.Kategori);
        formData.append("CategoryId", catId.toString());

        // Single Publisher ID
        formData.append("PublisherId", publisherId.toString());

        // FIX MULTI AUTHORS (Kirim list int ke backend)
        // Di ASP.NET Core, cara kirim list via FormData adalah append key yang sama berulang kali
        authorIds.forEach(id => {
            formData.append("AuthorIds", id.toString());
        });

        // FIX MULTI GENRES
        genreIds.forEach(id => {
            formData.append("GenreIds", id.toString());
        });

        await createBook(formData);
        successCount++;

      } catch (err: any) {
        setLogs(prev => [...prev, `Error Book "${row.Judul}": ${err.message}`]);
        failCount++;
      }
    }

    setImporting(false);
    alert(`Import Selesai! Sukses: ${successCount}, Gagal: ${failCount}`);
    if(successCount > 0) window.location.href = "/book";
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
       <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold">Import Buku dari Excel</h1>
          
          <div 
            onClick={() => document.getElementById("fileInput")?.click()}
            className="border-2 border-dashed border-blue-300 bg-blue-50 p-10 text-center rounded-xl cursor-pointer hover:bg-blue-100 transition"
          >
             <input id="fileInput" type="file" className="hidden" accept=".xlsx,.csv" onChange={(e) => e.target.files && handleFile(e.target.files[0])} />
             <UploadCloud className="mx-auto text-blue-500 mb-2" size={40} />
             <p className="font-semibold">{file ? file.name : "Klik untuk upload Excel"}</p>
          </div>

          <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-xs h-48 overflow-y-auto shadow-inner">
             {logs.length === 0 ? "Menunggu proses..." : logs.map((l, i) => <div key={i}>{l}</div>)}
          </div>

          {excelData.length > 0 && (
             <button 
                onClick={handleImport} 
                disabled={importing}
                className="bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 disabled:bg-gray-400"
             >
                {importing ? "Sedang Memproses..." : `Mulai Import (${excelData.length} Buku)`}
             </button>
          )}
       </div>
    </div>
  );
}