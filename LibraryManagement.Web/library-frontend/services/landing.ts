import { API_BASE_URL, getFullImageUrl } from "./base";
import type { LandingResponse, BookCardData } from "@/types/landing";

function normalizeBookCard(book: BookCardData): BookCardData {
  return {
    ...book,
    coverUrl: book.coverUrl ? getFullImageUrl(book.coverUrl) : undefined,
  };
}

function normalize(data: LandingResponse): LandingResponse {
  return {
    ...data,
    highlights: {
      editorPick: data.highlights.editorPick ? normalizeBookCard(data.highlights.editorPick) : null,
      trending: data.highlights.trending ? normalizeBookCard(data.highlights.trending) : null,
      newArrival: data.highlights.newArrival ? normalizeBookCard(data.highlights.newArrival) : null,
    },
    dailyPicks: data.dailyPicks.map(normalizeBookCard),
  };
}

export async function getLandingData(): Promise<LandingResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/public/landing`, {
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("Landing API returned", res.status);
      return null;
    }
    const data = (await res.json()) as LandingResponse;
    return normalize(data);
  } catch (err) {
    console.error("Failed to fetch landing data", err);
    return null;
  }
}
