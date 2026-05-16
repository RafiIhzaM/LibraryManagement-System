import { API_BASE_URL } from "./base";

const headers = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export interface ManagedUser {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: string;
  status: string;
  isPrivileged: boolean;
  createdAt: string | null;
  penaltyUntil: string | null;
}

export interface UsersPagedResult {
  items: ManagedUser[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface UserActivity {
  userId: number;
  activeLoans: number;
  unpaidFines: number;
  pendingLoans: number;
  postponedLoans: number;
  queueEntries: number;
  canDeactivate: boolean;
}

export const getUsersPaged = async (params: {
  role?: string;
  status?: string;
  isPrivileged?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<UsersPagedResult> => {
  const q = new URLSearchParams();
  if (params.role) q.set("role", params.role);
  if (params.status) q.set("status", params.status);
  if (params.isPrivileged !== undefined) q.set("isPrivileged", String(params.isPrivileged));
  if (params.search) q.set("search", params.search.trim());
  q.set("page", String(params.page ?? 1));
  q.set("pageSize", String(params.pageSize ?? 20));

  const res = await fetch(`${API_BASE_URL}/superadmin/users?${q}`, { headers: headers() });
  if (!res.ok) throw new Error("Gagal memuat daftar pengguna.");
  return res.json();
};

export const getUserActivity = async (userId: number): Promise<UserActivity> => {
  const res = await fetch(`${API_BASE_URL}/superadmin/users/${userId}/activity`, { headers: headers() });
  if (!res.ok) throw new Error("Gagal memuat aktivitas pengguna.");
  return res.json();
};

export const toggleActive = async (userId: number): Promise<{ status: string; message: string }> => {
  const res = await fetch(`${API_BASE_URL}/superadmin/users/${userId}/toggle-active`, {
    method: "PUT",
    headers: headers(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? "Gagal mengubah status.");
  return data;
};

export const togglePrivileged = async (userId: number): Promise<{ isPrivileged: boolean; message: string }> => {
  const res = await fetch(`${API_BASE_URL}/superadmin/users/${userId}/toggle-privileged`, {
    method: "PUT",
    headers: headers(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? "Gagal mengubah status khusus.");
  return data;
};

export const createAdmin = async (req: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}): Promise<{ id: number; message: string }> => {
  const res = await fetch(`${API_BASE_URL}/superadmin/users/admin/create`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(req),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? "Gagal membuat admin baru.");
  return data;
};
