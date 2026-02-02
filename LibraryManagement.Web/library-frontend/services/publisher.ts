import { OptionItem } from "@/types"; 
import { API_BASE_URL } from "./base";

export interface Publisher {
  id: number;
  name: string;
}

const URL = `${API_BASE_URL}/publisher`;

export const getAllPublishers = async (): Promise<Publisher[]> => {
  const res = await fetch(URL, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
};

// Fungsi Dropdown (Khusus untuk form buku)
export const getPublishersDropdown = async (): Promise<OptionItem[]> => {
  const res = await fetch(`${URL}/dropdown`);
  if (!res.ok) return [];
  return res.json();
};

export const createPublisher = async (formData: FormData) => {
  const data = {
    name: formData.get("name") as string
  };

  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), // Kirim sebagai JSON
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const getPublisherById = async (id: number): Promise<Publisher> => {
  const res = await fetch(`${URL}/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil data publisher");
  return res.json();
};  

export const updatePublisher = async (id: number, formData: FormData) => {
  const data = {
    id: id,
    name: formData.get("name") as string
  };

  const res = await fetch(`${URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
};

export const deletePublisher = async (id: number) => {
  const res = await fetch(`${URL}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Gagal menghapus publisher");
  return true;
};



