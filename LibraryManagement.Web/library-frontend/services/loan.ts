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

export const approveLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/approve/${loanId}`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error(await response.text());
  return await response.json();
};

export const rejectLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/reject/${loanId}`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) throw new Error(await response.text());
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

export const extendLoan = async (loanId: number) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/loans/${loanId}/extend`, {
    method: "PUT",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Gagal memperpanjang peminjaman." }));
    throw new Error(error.message);
  }
  return await response.json();
};