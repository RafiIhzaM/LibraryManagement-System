import { API_BASE_URL } from "./base";
import { OptionItem, AuthorParams, PagedResult } from "@/types/index";

export interface Author {
  id: number;
  name: string;
  nationality?: string;
  profile?: string;
  CoverImageUrl?: string;
}

const URL = `${API_BASE_URL}/author`; // Pastikan route backend: api/author

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

// 1. GET ALL (AllowAnonymous - no token needed)
export const getAllAuthors = async (): Promise<Author[]> => {
  const res = await fetch(URL, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  // Mapping field backend -> frontend
  return data.map((item: Record<string, unknown>) => ({
    id: item.id,
    name: item.name || item.authorname,
    nationality: item.nationality,
    profile: item.profile,
    imageUrl: item.coverImageUrl
  }));
};

export const getAuthorsPaged = async (params?: AuthorParams): Promise<PagedResult<Author>> => {
  const query = new URLSearchParams();

  if (params) {
    if (params.search) query.append("Search", params.search);
    if (params.pageNumber) query.append("PageNumber", params.pageNumber.toString());
    if (params.pageSize) query.append("PageSize", params.pageSize.toString());
  }

  const res = await fetch(`${API_BASE_URL}/author/paged?${query.toString()}`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal memuat daftar penulis");
  
  const data = await res.json();
  
  // Kita mapping ulang items-nya
  const mappedItems = data.items.map((item: Record<string, unknown>) => ({
    id: item.id,
    name: item.authorname || item.name, // Ambil authorname dari backend, simpan ke name
    nationality: item.nationality,
    profile: item.profile,
    CoverImageUrl: item.coverImageUrl || item.CoverImageUrl // Jaga-jaga case sensitivity
  }));

  // Kembalikan struktur PagedResult dengan items yang sudah di-mapping
  return {
    ...data,
    items: mappedItems
  };
};

// 2. GET BY ID (AllowAnonymous - no token needed)
export const getAuthorById = async (id: number): Promise<Author> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat data penulis");
  
  const item = await res.json(); // "item" has all the data here (nationality, profile, etc.)
  
  // FIX: Map ALL fields from backend "item" to your frontend "Author" interface
  return {
    id: item.id,
    name: item.name || item.authorname, 
    nationality: item.nationality,       // <--- ADD THIS
    profile: item.profile,               // <--- ADD THIS
    CoverImageUrl: item.coverImageUrl    // <--- ADD THIS (Map backend 'coverImageUrl' to frontend 'CoverImageUrl')
  };
};

// 3. CREATE
export const createAuthor = async (formData: FormData) => {
  const res = await fetch(URL, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

// 4. UPDATE
export const updateAuthor = async (id: number, formData: FormData) => {
  const res = await fetch(`${URL}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
};

// 5. DELETE
export const deleteAuthor = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal menghapus penulis");
  return true;
};

// 6. DROPDOWN
export const getAuthorsDropdown = async (): Promise<OptionItem[]> => {
  const res = await fetch(`${URL}/dropdown`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) return [];
  return res.json();
};