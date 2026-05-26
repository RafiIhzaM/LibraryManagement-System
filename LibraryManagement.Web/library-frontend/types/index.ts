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
  averageRating: number;
  reviewCount: number;
  isLocked?: boolean;
  isEditorPick?: boolean;
  editorPickUntil?: string | null;
}

export interface Review {
  id: number;
  userId: number;
  userName: string;
  bookId: number;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface FineItem {
  id: number;
  loanId: number;
  userId: number;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  bookTitle: string;
  amount: number;
  status: "Unpaid" | "Paid";
  createdAt: string;
  paidAt?: string;
}

export interface ExtensionRequestItem {
  id: number;
  loanId: number;
  photoUrl: string;
  status: "Pending" | "Approved" | "Rejected";
  rejectionReason?: string;
  createdAt: string;
  reviewedAt?: string;
  // Admin view extras
  bookTitle?: string;
  bookCoverUrl?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  dueDate?: string;
  extensionCount?: number;
}

export interface LoanItem {
  loanId: number;
  bookId: number;
  bookTitle: string;
  bookCoverUrl: string;
  borrowDate: string;
  dueDate: string | null;
  returnDate: string;
  status: string;
  extensionCount: number;
  postponedUntil?: string | null;
  postponedReason?: string | null;
  userIsPrivileged?: boolean;
  extensionRequests: ExtensionRequestItem[];
}

export interface QueueItem {
  id: number;
  bookId: number;
  bookTitle: string;
  bookCoverUrl: string;
  position: number;
  queueCount: number;
  estimatedWaitDays: number;
  expiresAt: string;
  createdAt: string;
  status: "Waiting" | "Converted" | "Expired";
  isPriority?: boolean;
}

export interface BookQueueStatus {
  availableStock: number;
  queueCount: number;
  isQueueFull: boolean;
  isUserQueued: boolean;
  userPosition: number | null;
  estimatedWaitDays: number | null;
  penaltyUntil: string | null;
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
  minRating?: number;
  availability?: 'available' | 'borrowed';
}

export interface AuthorParams {
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}