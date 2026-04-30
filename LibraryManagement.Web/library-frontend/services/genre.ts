import { Genre, OptionItem } from "@/types";
import { API_BASE_URL } from "./base";

const URL = `${API_BASE_URL}/genre`;

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

// AllowAnonymous - no token needed
export const getAllGenre = async (): Promise<OptionItem[]> => {
  const res = await fetch(URL, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
};

// Fungsi Dropdown (Khusus untuk form buku - Admin only)
export const getGenreDropdown = async (): Promise<OptionItem[]> => {
  const res = await fetch(`${URL}/dropdown`, { headers: getAuthHeaders() });
  if (!res.ok) return [];
  return res.json();
};

export const createGenre = async (formData: FormData) => {
  const name = formData.get("name") as string;

  const payload = {
    name: name,
    slug: "" // Send empty string to bypass "Required" validation
  };

  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

// AllowAnonymous - no token needed
export const getGenreById = async (id: number): Promise<Genre> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil data genre");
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
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
};

export const deleteGenre = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal menghapus genre");
  return true;
};
