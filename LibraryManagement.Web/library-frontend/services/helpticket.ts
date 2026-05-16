import { API_BASE_URL } from "./base";

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface TicketMessageItem {
  id: number;
  senderId: number;
  senderName: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export interface HelpTicketDetail {
  id: number;
  userId: number;
  customerName: string;
  subject: string;
  status: string;
  assignedAdminId: number | null;
  assignedAdminName: string | null;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessageItem[];
}

export interface HelpTicketListItem {
  id: number;
  subject: string;
  status: string;
  customerName: string;
  assignedAdminId: number | null;
  assignedAdminName: string | null;
  createdAt: string;
  updatedAt: string;
}

export const createTicket = async (subject: string, message: string): Promise<{ id: number }> => {
  const res = await fetch(`${API_BASE_URL}/tickets`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ subject, message }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(err.message || "Gagal membuat tiket.");
  }
  return res.json();
};

export const getMyTickets = async (): Promise<HelpTicketListItem[]> => {
  const res = await fetch(`${API_BASE_URL}/tickets/my`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal memuat tiket.");
  return res.json();
};

export const getTicketDetail = async (id: number): Promise<HelpTicketDetail> => {
  const res = await fetch(`${API_BASE_URL}/tickets/${id}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Tiket tidak ditemukan.");
  return res.json();
};

export const getNewMessages = async (id: number, since: string): Promise<TicketMessageItem[]> => {
  const res = await fetch(
    `${API_BASE_URL}/tickets/${id}/messages?since=${encodeURIComponent(since)}`,
    { headers: getAuthHeaders() }
  );
  if (!res.ok) throw new Error("Gagal memuat pesan.");
  return res.json();
};

export const sendMessage = async (id: number, message: string): Promise<TicketMessageItem> => {
  const res = await fetch(`${API_BASE_URL}/tickets/${id}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(err.message || "Gagal mengirim pesan.");
  }
  return res.json();
};

export const getAllTickets = async (): Promise<HelpTicketListItem[]> => {
  const res = await fetch(`${API_BASE_URL}/tickets/admin/all`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Gagal memuat tiket.");
  return res.json();
};

export const getUnreadCount = async (): Promise<number> => {
  const res = await fetch(`${API_BASE_URL}/tickets/admin/unread-count`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) return 0;
  const data = await res.json() as { count: number };
  return data.count;
};

export const getCustomerUnreadCount = async (): Promise<number> => {
  const res = await fetch(`${API_BASE_URL}/tickets/my/unread-count`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) return 0;
  const data = await res.json() as { count: number };
  return data.count;
};

export const markCustomerRead = async (): Promise<void> => {
  await fetch(`${API_BASE_URL}/tickets/my/mark-read`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
};

export const closeTicket = async (id: number): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/tickets/${id}/close`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(err.message || "Gagal menutup tiket.");
  }
};
