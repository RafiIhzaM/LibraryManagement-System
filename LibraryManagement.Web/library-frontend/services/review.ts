import { API_BASE_URL } from "./base";

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface ReviewResponse {
  id: number;
  userId: number;
  userName: string;
  bookId: number;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ReviewPagedResponse {
  items: ReviewResponse[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export const submitReview = async (
  bookId: number,
  rating: number,
  comment?: string
): Promise<ReviewResponse> => {
  const res = await fetch(`${API_BASE_URL}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() } as any,
    body: JSON.stringify({ bookId, rating, comment }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal menyimpan ulasan.");
  }
  return res.json();
};

export const getBookReviews = async (
  bookId: number,
  page = 1,
  pageSize = 10
): Promise<ReviewPagedResponse> => {
  const res = await fetch(
    `${API_BASE_URL}/reviews/book/${bookId}?page=${page}&pageSize=${pageSize}`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error("Gagal memuat ulasan.");
  return res.json();
};

export const getMyReview = async (bookId: number): Promise<ReviewResponse | null> => {
  const res = await fetch(`${API_BASE_URL}/reviews/my-review/${bookId}`, {
    headers: getAuthHeaders() as any,
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Gagal memuat ulasan Anda.");
  return res.json();
};
