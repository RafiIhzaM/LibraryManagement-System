import { Genre, OptionItem } from "@/types"; 
import { API_BASE_URL } from "./base";

const URL = `${API_BASE_URL}/genre`;

export const getAllGenre = async (): Promise<OptionItem[]> => {
  const res = await fetch(URL, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
};

// Fungsi Dropdown (Khusus untuk form buku)
export const getGenreDropdown = async (): Promise<OptionItem[]> => {
  const res = await fetch(`${URL}/dropdown`);
  if (!res.ok) return [];
  return res.json();
};

// Ubah parameter jadi FormData
export const createGenre = async (formData: FormData) => {
  // 1. Ambil nama dari FormData
  const name = formData.get("name") as string;

  // 2. Siapkan Payload JSON (termasuk trik bypass Slug)
  const payload = {
    name: name,
    slug: "" // Send empty string to bypass "Required" validation
  };

  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), // Kirim sebagai JSON
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const getGenreById = async (id: number): Promise<Genre> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil data publisher");
  return res.json();
};  

export const updateGenre = async (id: number, formData: FormData) => {
  const name = formData.get("name") as string;
  
  const payload = {
    id: id,
    name: name,
    slug: "" // Bypass validasi slug backend
  };

  const res = await fetch(`${URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
};

export const deleteGenre = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Gagal menghapus publisher");
  return true;
};
