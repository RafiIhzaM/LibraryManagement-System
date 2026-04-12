import { API_BASE_URL } from "./base";

export const toggleFavorite = async (bookId: number) => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Anda harus login.");

  const res = await fetch(`${API_BASE_URL}/favorites/toggle`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ bookId })
  });
  if (!res.ok) throw new Error("Gagal memperbarui favorit.");
  return res.json();
};

export const checkIsFavorite = async (bookId: number) => {
  const token = localStorage.getItem("token");
  if (!token) return false;

  const res = await fetch(`${API_BASE_URL}/favorites/check/${bookId}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) return false;
  const data = await res.json();
  return data.isFavorite;
};

export const getMyFavorites = async () => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sesi Anda telah berakhir. Silakan login kembali.");

  const res = await fetch(`${API_BASE_URL}/favorites/my-favorites`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal mengambil data favorit.");
  return res.json();
};