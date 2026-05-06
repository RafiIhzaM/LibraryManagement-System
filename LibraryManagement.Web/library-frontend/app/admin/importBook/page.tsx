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

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [booksRes, authorsRes, pubRes, genreRes] = await Promise.all([
          getBooks({ pageSize: 10000, pageNumber: 1 }),
          getAllAuthors(),
          getAllPublishers(),
          getAllGenre()
        ]);

        const aMap = new Map();
        authorsRes.forEach((a: { name: string; id: number }) => aMap.set(a.name.toLowerCase().trim(), a.id));
        setAuthorMap(aMap);

        const pMap = new Map();
        pubRes.forEach((p: { name: string; id: number }) => pMap.set(p.name.toLowerCase().trim(), p.id));
        setPublisherMap(pMap);

        const gMap = new Map();
        genreRes.forEach((g: { name: string; id: number }) => gMap.set(g.name.toLowerCase().trim(), g.id));
        setGenreMap(gMap);

        const titles = new Set<string>(
            booksRes.items.map((b: { title: string }) => b.title.toLowerCase().trim())
        );
        setExistingTitles(titles);

        setLoading(false);
      } catch {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getCategoryId = (rawCategory: string): number => {
      if (!rawCategory) return 1;
      const upper = String(rawCategory).trim().toUpperCase();
      if (upper === "FIKSI" || upper === "FICTION") return 1;
      if (upper === "NON-FIKSI" || upper === "NON FIKSI" || upper === "NON-FICTION") return 2;
      return 1;
  };

  const getOrCreateSingleId = async (
    name: string,
    map: Map<string, number>,
    createFn: (formData: FormData) => Promise<any>,
    fieldName: string
  ): Promise<number | null> => {
      if (!name) return null;

      const cleanName = String(name).trim();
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
      } catch (error) {
          setLogs(prev => [...prev, `Gagal Create ${fieldName} "${cleanName}": ${error instanceof Error ? error.message : "Unknown error"}`]);
          return null;
      }
  };

  const getOrCreateListIds = async (
    rawString: string,
    map: Map<string, number>,
    createFn: (formData: FormData) => Promise<any>,
    fieldName: string
  ): Promise<number[]> => {
      if (!rawString) return [];

      const str = String(rawString);
      let names = str.split(/[&,]+/);

      const cleanNames = names
          .map(s => s.trim())
          .filter(s => s !== "" && s !== "-");

      const ids: number[] = [];

      for (const name of cleanNames) {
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
        const parsedData = XLSX.utils.sheet_to_json(sheet) as Record<string, unknown>[];

        const normalizedData = parsedData.map(row => {
            const newRow: Record<string, unknown> = {};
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

            if (existingTitles.has(titleStr)) {
                return false;
            }

            existingTitles.add(titleStr);

            return true;
        });

        if (cleanData.length < normalizedData.length) {
            setLogs(prev => [...prev, `Info: ${normalizedData.length - cleanData.length} buku duplikat dilewati.`]);
        }

        setFile(selectedFile);
        setExcelData(cleanData as any);
    };
    reader.readAsBinaryString(selectedFile);
  };

  const handleImport = async () => {
    setImporting(true);
    let successCount = 0;
    let failCount = 0;

    for (const row of excelData) {
      try {
        const authorIds = await getOrCreateListIds(row.Penulis, authorMap, createAuthor, "Author");
        const genreIds = await getOrCreateListIds(row.Genre, genreMap, createGenre, "Genre");
        const publisherId = await getOrCreateSingleId(row.Penerbit, publisherMap, createPublisher, "Publisher");

        if (authorIds.length === 0 || !publisherId) {
            setLogs(prev => [...prev, `Skip "${row.Judul}": Data Author/Publisher gagal diproses.`]);
            failCount++;
            continue;
        }

        const formData = new FormData();
        formData.append("Title", String(row.Judul));
        formData.append("Synopsis", `Bahasa: ${row.Bahasa}`);
        formData.append("Isbn", row.ISBN ? String(row.ISBN) : "-");
        formData.append("Languages", row.Bahasa || "Indonesia");

        const catId = getCategoryId(row.Kategori);
        formData.append("CategoryId", catId.toString());
        formData.append("PublisherId", publisherId.toString());

        authorIds.forEach(id => {
            formData.append("AuthorIds", id.toString());
        });

        genreIds.forEach(id => {
            formData.append("GenreIds", id.toString());
        });

        await createBook(formData);
        successCount++;

      } catch (err) {
        setLogs(prev => [...prev, `Gagal import buku "${row.Judul}": ${err instanceof Error ? err.message : "Unknown error"}`]);
        failCount++;
      }
    }

    setImporting(false);
    alert(`Import Selesai! Sukses: ${successCount}, Gagal: ${failCount}`);
    if(successCount > 0) window.location.href = "/admin/book";
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl font-bold font-serif text-[#C89B7B] mb-6">Import Buku dari Excel</h1>

      <div className="flex flex-col gap-4">
        <div
          onClick={() => document.getElementById("fileInput")?.click()}
          className="border-2 border-dashed border-zinc-700 bg-zinc-900 p-10 text-center rounded-2xl cursor-pointer hover:border-[#C89B7B] hover:bg-zinc-800 transition"
        >
          <input id="fileInput" type="file" className="hidden" accept=".xlsx,.csv" onChange={(e) => e.target.files && handleFile(e.target.files[0])} />
          <UploadCloud className="mx-auto text-[#C89B7B] mb-2" size={40} />
          <p className="font-semibold text-white">{file ? file.name : "Klik untuk upload file Excel"}</p>
          <p className="text-zinc-500 text-sm mt-1">Format: .xlsx atau .csv</p>
        </div>

        <div className="bg-black border border-zinc-800 text-green-400 p-4 rounded-2xl font-mono text-xs h-48 overflow-y-auto">
          {logs.length === 0 ? <span className="text-zinc-600">Menunggu proses...</span> : logs.map((l, i) => <div key={i}>{l}</div>)}
        </div>

        {excelData.length > 0 && (
          <button
            onClick={handleImport}
            disabled={importing}
            className="bg-[#C89B7B] text-black py-3 rounded-xl font-bold hover:bg-white disabled:bg-zinc-700 disabled:text-zinc-400 transition"
          >
            {importing ? "Sedang Memproses..." : `Mulai Import (${excelData.length} Buku)`}
          </button>
        )}
      </div>
    </div>
  );
}
