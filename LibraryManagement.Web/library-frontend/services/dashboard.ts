import { API_BASE_URL } from "./base";

export interface DashboardStats {
  totalBooks: number;
  totalAuthors: number;
  totalPublishers: number;
  totalGenres: number;
}

export const getDashboardStats = async (): Promise<DashboardStats> => {
  // Ensure your backend route matches this (api/dashboard/stats)
  const res = await fetch(`${API_BASE_URL}/dashboard/stats`, { 
    cache: "no-store" 
  });
  
  if (!res.ok) {
    throw new Error("Failed to fetch dashboard stats");
  }
  
  return res.json();
};