import { API_BASE_URL } from "./base";

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface ReviewReplyResponse {
  id: number;
  reviewId: number;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
  updatedAt?: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  likeCount: number;
  hasLiked: boolean;
  isHidden: boolean;
}

export interface ReviewResponse {
  id: number;
  userId: number;
  userName: string;
  bookId: number;
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt?: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  isHidden: boolean;
  likeCount: number;
  hasLiked: boolean;
  replies: ReviewReplyResponse[];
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

export type ReviewSort = "newest" | "top";

export const getBookReviews = async (
  bookId: number,
  page = 1,
  pageSize = 10,
  sort: ReviewSort = "newest"
): Promise<ReviewPagedResponse> => {
  const res = await fetch(
    `${API_BASE_URL}/reviews/book/${bookId}?page=${page}&pageSize=${pageSize}&sort=${sort}`,
    { cache: "no-store", headers: getAuthHeaders() as any }
  );
  if (!res.ok) throw new Error("Gagal memuat ulasan.");
  return res.json();
};

export const getMyReview = async (bookId: number): Promise<ReviewResponse | null> => {
  const res = await fetch(`${API_BASE_URL}/reviews/my-review/${bookId}`, {
    headers: getAuthHeaders() as any,
  });
  if (!res.ok) return null;
  return res.json();
};

export const createReply = async (
  reviewId: number,
  content: string
): Promise<ReviewReplyResponse> => {
  const res = await fetch(`${API_BASE_URL}/reviews/${reviewId}/replies`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() } as any,
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal membuat balasan.");
  }
  return res.json();
};

export const updateReply = async (
  replyId: number,
  content: string
): Promise<ReviewReplyResponse> => {
  const res = await fetch(`${API_BASE_URL}/reviews/replies/${replyId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() } as any,
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal mengedit balasan.");
  }
  return res.json();
};

export const toggleReviewLike = async (
  reviewId: number
): Promise<{ liked: boolean; totalLikes: number }> => {
  const res = await fetch(`${API_BASE_URL}/reviews/${reviewId}/like`, {
    method: "POST",
    headers: getAuthHeaders() as any,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal menyukai ulasan.");
  }
  return res.json();
};

export const toggleReplyLike = async (
  replyId: number
): Promise<{ liked: boolean; totalLikes: number }> => {
  const res = await fetch(`${API_BASE_URL}/reviews/replies/${replyId}/like`, {
    method: "POST",
    headers: getAuthHeaders() as any,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal menyukai balasan.");
  }
  return res.json();
};
