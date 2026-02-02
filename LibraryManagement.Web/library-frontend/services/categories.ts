import { OptionItem } from "@/types"; // Asumsi OptionItem dipindah ke global types
import { API_BASE_URL } from "./base";

const URL = `${API_BASE_URL}/categories`;

export const getAllCategories = async (): Promise<OptionItem[]> => {
  const res = await fetch(URL, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
};

// Fungsi Dropdown (Khusus untuk form buku)
export const getCategoriesDropdown = async (): Promise<OptionItem[]> => {
  const res = await fetch(`${URL}/dropdown`);
  if (!res.ok) return [];
  return res.json();
};

// ... Tambahkan createPublisher, updatePublisher, deletePublisher ...