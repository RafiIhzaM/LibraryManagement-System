export interface Genre {
  id: number;
  name: string;
  slug: string;
}

export interface Author {
  id: number;
  name: string;        
  nationality: string; 
  coverImageUrl: string; 
}

export interface BookImage {
  id: number;
  imageUrl: string;
  isPrimary: boolean;
}

export interface Book {
  id: number;
  title: string;
  synopsis: string;
  isbn: string;
  edition: string;
  languages: string;
  categoryId: number; 
  publisherId: number;
  categoryName: string;
  publisherName: string;
  authors: OptionItem[]; 
  genres: OptionItem[];
  mainCoverUrl: string;
  bookImages: BookImage[];
}

export interface OptionItem {
  id: number;
  name: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface BookParams {
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  pageNumber?: number;
  pageSize?: number;
  categories?: string[];
  genres?: string[];
}

export interface AuthorParams {
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}