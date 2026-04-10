import { API_BASE_URL } from "./base";

export const getProfile = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE_URL}/users/profile`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal mengambil data profil");
  return res.json();
};

export const updateProfile = async (data: any) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE_URL}/users/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Gagal memperbarui profil");
  }
  return res.json();
};