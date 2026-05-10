import { API_BASE_URL } from "./base";

export interface BookRecommendation {
  id: number;
  title: string;
  authorName: string;
  averageRating: number;
  reviewCount: number;
  mainCoverUrl: string | null;
}

export async function getSimilarBooks(bookId: number): Promise<BookRecommendation[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/book/${bookId}/similar`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getPersonalRecommendations(): Promise<BookRecommendation[]> {
  try {
    const token = localStorage.getItem("token");
    if (!token) return [];
    const res = await fetch(`${API_BASE_URL}/book/recommendations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
