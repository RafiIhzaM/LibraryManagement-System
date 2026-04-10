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
  }

  // FIX: Gunakan variabel finalUrl yang sudah dibuat agar tidak redundan
  const finalUrl = `${URL}?${query.toString()}`;
  console.log("🔥 URL YANG DIKIRIM KE BACKEND:", finalUrl);

  const res = await fetch(finalUrl, { 
    cache: "no-store",
    // Opsional: Jika endpoint getBooks butuh login, buka komen di bawah ini
    // headers: getAuthHeaders() 
  });
  
  if (!res.ok) {
    // Ambil pesan error asli dari backend
    const errText = await res.text();
    console.error("Backend Error:", errText); 
    throw new Error(`Gagal fetch books: ${res.status}`);
  }
  return res.json();
};

export const getBookById = async (id: number): Promise<Book> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) {
    // Ambil pesan error asli dari backend
    const errText = await res.text();
    console.error("Backend Error:", errText); 
    throw new Error(`Gagal fetch books: ${res.status}`);
  }
  return res.json();
};

export const createBook = async (data: FormData) => {
  const res = await fetch(URL, { 
    method: "POST", 
    body: data,
    headers: getAuthHeaders() // <-- SISIPKAN TOKEN DI SINI
  });
  
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const updateBook = async (id: number, data: FormData) => {
  const res = await fetch(`${URL}/${id}`, { 
    method: "PUT", 
    body: data,
    headers: getAuthHeaders() // <-- SISIPKAN TOKEN DI SINI
  });
  
  if (!res.ok) throw new Error(await res.text());
  return true;
};

export const deleteBook = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, { 
    method: "DELETE",
    headers: getAuthHeaders() // <-- SISIPKAN TOKEN DI SINI
  });
  
  if (!res.ok) throw new Error("Gagal delete book");
  return true;
};