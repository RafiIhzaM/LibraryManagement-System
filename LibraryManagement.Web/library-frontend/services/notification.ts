import { API_BASE_URL } from "./base";
import type {
  NotificationListResponse,
  UnreadCountResponse,
  MarkAllResponse,
} from "@/types/notification";

const URL = `${API_BASE_URL}/notifications`;

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getNotifications = async (
  unreadOnly = false,
  page = 1,
  pageSize = 20
): Promise<NotificationListResponse> => {
  const query = new URLSearchParams({
    unreadOnly: String(unreadOnly),
    page: String(page),
    pageSize: String(pageSize),
  });
  const res = await fetch(`${URL}?${query.toString()}`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal memuat notifikasi: ${res.status}`);
  return res.json();
};

export const getUnreadCount = async (): Promise<UnreadCountResponse> => {
  const res = await fetch(`${URL}/unread-count`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal memuat unread count: ${res.status}`);
  return res.json();
};

export const markNotificationRead = async (id: number): Promise<void> => {
  const res = await fetch(`${URL}/${id}/read`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal mark read: ${res.status}`);
};

export const markAllNotificationsRead = async (): Promise<MarkAllResponse> => {
  const res = await fetch(`${URL}/read-all`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal mark all read: ${res.status}`);
  return res.json();
};
