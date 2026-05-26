import { Book, PagedResult, BookParams } from "@/types"; // Pastikan path types benar
import { API_BASE_URL } from "./base";

const URL = `${API_BASE_URL}/book`; // http://localhost:5082/api/book

// --- HELPER UNTUK MENGAMBIL HEADER BESERTA TOKEN ---
// Fungsi ini akan mengambil token dari LocalStorage jika user sedang login
const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers: HeadersInit = {};
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  return headers;
};

export const getBooks = async (params?: BookParams): Promise<PagedResult<Book>> => {
  const query = new URLSearchParams();
  
  if (params) {
    if (params.search) query.append("Search", params.search);
    if (params.sortBy) query.append("SortBy", params.sortBy);
    if (params.sortOrder) query.append("SortOrder", params.sortOrder);
    if (params.pageNumber) query.append("PageNumber", params.pageNumber.toString());
    if (params.pageSize) query.append("PageSize", params.pageSize.toString());
    
    if (params.categories && params.categories.length > 0) {
      params.categories.forEach(cat => query.append("Categories", cat));
    }
    if (params.genres && params.genres.length > 0) {
      params.genres.forEach(genre => query.append("Genres", genre));
    }
    if (params.minRating && params.minRating > 0) {
      query.append("MinRating", params.minRating.toString());
    }
    if (params.availability) {
      query.append("Availability", params.availability);
    }
  }

  const finalUrl = `${URL}?${query.toString()}`;

  const res = await fetch(finalUrl, {
    cache: "no-store",
    // Opsional: Jika endpoint getBooks butuh login, buka komen di bawah ini
    // headers: getAuthHeaders() 
  });
  
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar buku: ${res.status}`);
  }
  return res.json();
};

export const getBookById = async (id: number): Promise<Book> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store", headers: getAuthHeaders() });
  if (!res.ok) {
    throw new Error(`Gagal memuat data buku: ${res.status}`);
  }
  return res.json();
};

export const createBook = async (data: FormData) => {
  const res = await fetch(URL, {
    method: "POST",
    body: data,
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message || "Gagal menyimpan buku.");
  }
  return res.json();
};

export const updateBook = async (id: number, data: FormData) => {
  const res = await fetch(`${URL}/${id}`, {
    method: "PUT",
    body: data,
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message || "Gagal mengupdate buku.");
  }
  return true;
};

export const toggleBookLock = async (id: number, isLocked: boolean) => {
  const res = await fetch(`${URL}/${id}/lock`, {
    method: "PUT",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ isLocked })
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message || "Gagal mengubah status kunci.");
  }
  return await res.json() as {
    message: string;
    isLocked: boolean;
    rejectedPendingCount: number;
    clearedQueueCount: number;
  };
};

export const deleteBook = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, { 
    method: "DELETE",
    headers: getAuthHeaders() // <-- SISIPKAN TOKEN DI SINI
  });
  
  if (!res.ok) throw new Error("Gagal menghapus buku");
  return true;
};