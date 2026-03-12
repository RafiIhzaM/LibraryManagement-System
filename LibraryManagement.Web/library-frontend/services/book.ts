import { Book, PagedResult, BookParams } from "@/types"; // Pastikan path types benar
import { API_BASE_URL } from "./base";

const URL = `${API_BASE_URL}/book`; // http://localhost:5082/api/book

export const getBooks = async (params?: BookParams): Promise<PagedResult<Book>> => {
  // Convert object params ke Query String (misal: ?pageNumber=1&search=Harry)
  const query = new URLSearchParams();
  
  if (params) {
    if (params.search) query.append("Search", params.search);
    if (params.sortBy) query.append("SortBy", params.sortBy);
    if (params.sortOrder) query.append("SortOrder", params.sortOrder);
    if (params.pageNumber) query.append("PageNumber", params.pageNumber.toString());
    if (params.pageSize) query.append("PageSize", params.pageSize.toString());
    
    // --- TAMBAHAN BARU: Tangkap array dari filter ---
    if (params.categories && params.categories.length > 0) {
      params.categories.forEach(cat => query.append("Categories", cat));
    }
    if (params.genres && params.genres.length > 0) {
      params.genres.forEach(genre => query.append("Genres", genre));
    }
  }

  const finalUrl = `${API_BASE_URL}/book?${query.toString()}`;
  console.log("🔥 URL YANG DIKIRIM KE BACKEND:", finalUrl);

  const res = await fetch(`${API_BASE_URL}/book?${query.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal fetch books");
  return res.json();
};

export const getBookById = async (id: number): Promise<Book> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal fetch detail book");
  return res.json();
};

export const createBook = async (data: FormData) => {
  const res = await fetch(URL, { method: "POST", body: data });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const updateBook = async (id: number, data: FormData) => {
  const res = await fetch(`${URL}/${id}`, { method: "PUT", body: data });
  if (!res.ok) throw new Error(await res.text());
  return true;
};

export const deleteBook = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Gagal delete book");
  return true;
};