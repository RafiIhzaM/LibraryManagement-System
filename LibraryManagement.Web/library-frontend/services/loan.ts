// services/loan.ts
import { API_BASE_URL } from "./base";

export const borrowBook = async (bookId: number) => {
  // Ambil token dari localStorage yang disimpan saat login
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Anda harus login terlebih dahulu.");
  }

  const response = await fetch(`${API_BASE_URL}/loans/borrow`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}` // Wajib untuk endpoint [Authorize]
    },
    body: JSON.stringify({ bookId: bookId }), // Sesuai dengan BorrowBookRequest DTO
  });

  // Karena endpoint bisa mengembalikan BadRequest (400) jika stok habis, kita tangkap errornya
  if (!response.ok) {
    let errorMessage = "Terjadi kesalahan sistem.";
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      errorMessage = await response.text();
    }
    throw new Error(errorMessage);
  }

  return await response.json(); // Mengembalikan LoanResponse DTO
};

export const getMyLoans = async () => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sesi Anda telah berakhir. Silakan login kembali.");

  const response = await fetch(`${API_BASE_URL}/loans/my-books`, {
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });

  if (!response.ok) throw new Error("Gagal mengambil daftar buku Anda.");
  return await response.json();
};

export const getAllLoans = async () => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/all`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Gagal mengambil data peminjaman.");
  return await response.json();
};

export const getLoansPaged = async (status: string, page = 1, pageSize = 10, search = "") => {
  const token = localStorage.getItem("token");
  const params = new URLSearchParams({
    status,
    page: String(page),
    pageSize: String(pageSize),
  });
  if (search.trim()) params.set("search", search.trim());
  const response = await fetch(`${API_BASE_URL}/loans/paged?${params}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Gagal mengambil data peminjaman.");
  return await response.json() as {
    items: any[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
  };
};

export const getLoansSummary = async () => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/summary`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Gagal mengambil ringkasan.");
  return await response.json() as {
    pending: number;
    postponed: number;
    active: number;
    returnedHistory: number;
    pendingExtensions: number;
    unpaidFines: number;
    queueUsers: number;
  };
};

export const approveLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/approve/${loanId}`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error(await response.text());
  return await response.json();
};

export const rejectLoan = async (loanId: number, reason: string) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/reject/${loanId}`, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ reason })
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const postponeLoan = async (loanId: number, days: number, reason: string) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/postpone/${loanId}`, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ days, reason })
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const releasePostponedToQueue = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/postpone/${loanId}/release-to-queue`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const cancelPendingLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/pending/${loanId}/cancel`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const cancelPostponedLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/postpone/${loanId}/cancel`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const getAllQueues = async () => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/queue/all`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error(await response.text());
  return await response.json() as Array<{
    bookId: number;
    bookTitle: string;
    bookCoverUrl: string;
    queueCount: number;
    entries: Array<{
      id: number;
      position: number;
      userId: number;
      userName: string;
      userEmail: string;
      isPriority: boolean;
      createdAt: string;
    }>;
  }>;
};

export const removeQueueByAdmin = async (queueId: number, reason: string) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/queue/${queueId}/by-admin`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ reason })
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const cancelQueueEntry = async (queueId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/queue/${queueId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const text = await response.text();
    try { throw new Error(JSON.parse(text).message ?? text); }
    catch { throw new Error(text); }
  }
  return await response.json();
};

export const markAsReturned = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/return/${loanId}`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error(await response.text());
  return await response.json();
};

// ===== Extension Request Flow =====

export const submitExtensionRequest = async (loanId: number, photo: File) => {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("photo", photo);

  const response = await fetch(`${API_BASE_URL}/loans/${loanId}/extension-request`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}` },
    body: formData,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal mengirim permintaan perpanjangan." }));
    throw new Error(error.message || "Gagal mengirim permintaan perpanjangan.");
  }
  return await response.json();
};

export const getPendingExtensions = async () => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/extensions/pending`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Gagal mengambil permintaan perpanjangan.");
  return await response.json();
};

export const approveExtension = async (requestId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/extensions/${requestId}/approve`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal menyetujui perpanjangan." }));
    throw new Error(error.message);
  }
  return await response.json();
};

// ===== Queue Flow =====

export const joinQueue = async (bookId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/queue/${bookId}`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal masuk antrian." }));
    throw new Error(error.message || "Gagal masuk antrian.");
  }
  return await response.json();
};

export const getBookQueueStatus = async (bookId: number) => {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}/loans/queue/status/${bookId}`, { headers });
  if (!response.ok) throw new Error("Gagal mengambil status antrian.");
  return await response.json();
};

export const getMyQueue = async () => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/my-queue`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Gagal mengambil data antrian.");
  return await response.json();
};

export const rejectExtension = async (requestId: number, reason: string) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/extensions/${requestId}/reject`, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ reason })
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal menolak perpanjangan." }));
    throw new Error(error.message);
  }
  return await response.json();
};