export interface BookCardData {
  id: number;
  title: string;
  authorName: string;
  edition?: string;
  coverUrl?: string;
  categoryName: string;
  avgRating?: number;
  reviewCount: number;
  isAvailable: boolean;
}

export interface LandingStats {
  totalBooks: number;
  totalCategories: number;
  establishedYear: number;
}

export interface LandingHighlights {
  editorPick: BookCardData | null;
  trending: BookCardData | null;
  newArrival: BookCardData | null;
}

export interface LandingGenre {
  id: number;
  name: string;
  slug: string;
  bookCount: number;
}

export interface LandingResponse {
  stats: LandingStats;
  highlights: LandingHighlights;
  dailyPicks: BookCardData[];
  genres: LandingGenre[];
}
