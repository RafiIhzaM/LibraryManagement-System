import { API_BASE_URL } from "./base";

const getAuthHeaders = (): Record<string, string> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface DashboardStats {
  totalBooks: number;
  totalAuthors: number;
  totalPublishers: number;
  totalGenres: number;
}

export interface TopBorrowedItem {
  id: number;
  title: string;
  authorName: string;
  mainCoverUrl: string | null;
  totalBorrows: number;
}

export interface TopRatedItem {
  id: number;
  title: string;
  authorName: string;
  mainCoverUrl: string | null;
  averageRating: number;
  reviewCount: number;
}

export interface TopBooksData {
  topBorrowed: TopBorrowedItem[];
  topRated: TopRatedItem[];
}

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const res = await fetch(`${API_BASE_URL}/dashboard/stats`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal memuat data dashboard");
  return res.json();
};

export type TopBooksPeriod = "1m" | "3m" | "all";

export const getTopBooks = async (period: TopBooksPeriod = "all"): Promise<TopBooksData> => {
  const res = await fetch(`${API_BASE_URL}/dashboard/top-books?period=${period}`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal memuat data top buku");
  return res.json();
};