import { API_BASE_URL } from "./base";

export interface DashboardStats {
  totalBooks: number;
  totalAuthors: number;
  totalPublishers: number;
  totalGenres: number;
}

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const res = await fetch(`${API_BASE_URL}/dashboard/stats`, {
    cache: "no-store",
    headers: token ? { "Authorization": `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new Error("Gagal memuat data dashboard");
  }

  return res.json();
};