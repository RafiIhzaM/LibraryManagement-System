import Image from 'next/image';
import Link from 'next/link';
import type { BookCardData } from '@/types/landing';

const FALLBACK_COVER = '/images/booknotfound.jpg';

interface Props {
  book: BookCardData;
  href?: string;
  badge?: string;
  showStatus?: boolean;
  className?: string;
}

export default function BookCard({
  book,
  href,
  badge,
  showStatus = false,
  className = '',
}: Props) {
  const linkHref = href ?? `/koleksi/${book.id}`;
  const rating = book.avgRating ?? 0;
  const filled = Math.round(rating);
  const stars = '★'.repeat(filled) + '☆'.repeat(5 - filled);

  return (
    <Link href={linkHref} className={`group block ${className}`}>
      <div className="relative aspect-[2/3] border border-hairline bg-bg-3 overflow-hidden transition-colors duration-300 group-hover:border-accent">
        <Image
          src={book.coverUrl || FALLBACK_COVER}
          alt={book.title}
          fill
          sizes="(min-width: 768px) 25vw, 50vw"
          className="object-cover"
        />
        {badge && (
          <span className="absolute top-2.5 left-2.5 px-2 py-1 bg-bg/85 backdrop-blur-sm font-mono text-[8px] tracking-[1.5px] text-accent uppercase">
            {badge}
          </span>
        )}
        {showStatus && (
          <span
            className={`absolute bottom-2.5 right-2.5 px-2 py-1 bg-bg/85 backdrop-blur-sm font-mono text-[8px] tracking-[1.5px] uppercase ${
              book.isAvailable ? 'text-status-available' : 'text-status-out'
            }`}
          >
            {book.isAvailable ? 'Tersedia' : 'Dipinjam'}
          </span>
        )}
      </div>
      <div className="mt-3.5">
        <div className="font-mono text-[9px] tracking-[1.5px] text-accent uppercase mb-1.5">
          {book.categoryName}
        </div>
        <div className="font-serif text-base leading-tight text-ink font-medium mb-1">
          {book.title}
        </div>
        <div className="text-[11.5px] text-ink-3">{book.authorName}</div>
        {book.avgRating !== undefined && book.reviewCount > 0 && (
          <div className="mt-2.5 flex justify-between items-center">
            <span className="text-[10px] text-accent tracking-[1px]">{stars}</span>
            <span className="font-mono text-[10px] text-ink-3">
              {book.avgRating?.toFixed(1)} · {book.reviewCount}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
