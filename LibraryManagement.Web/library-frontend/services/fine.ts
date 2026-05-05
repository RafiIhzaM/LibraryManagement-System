import { API_BASE_URL } from "./base";
import { FineItem } from "@/types";

export const getMyFines = async (): Promise<FineItem[]> => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sesi Anda telah berakhir. Silakan login kembali.");

  const response = await fetch(`${API_BASE_URL}/fines/my-fines`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error("Gagal mengambil data tagihan denda.");
  return await response.json();
};

export const getAllFines = async (status?: string): Promise<FineItem[]> => {
  const token = localStorage.getItem("token");
  const url = status
    ? `${API_BASE_URL}/fines/all?status=${status}`
    : `${API_BASE_URL}/fines/all`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error("Gagal mengambil data denda.");
  return await response.json();
};

export const markFineAsPaid = async (fineId: number): Promise<void> => {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}/fines/pay/${fineId}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal memperbarui status denda." }));
    throw new Error(error.message);
  }
};

export const formatRupiah = (amount: number): string => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
};
