// components/BookDetailTemplate.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Share2,
  ChevronRight,
  BookOpen,
  ArrowLeft,
  Bookmark,
  List,
  Hash,
  Globe,
  Building2,
  Book as BookIcon,
  ChevronDown,
  ChevronUp,
  Star,
  MessageSquare,
  XCircle,
  Lock,
  MapPin,
  Users,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { getFullImageUrl } from "@/services/base";
import { getBookById } from "@/services/book";
import { borrowBook, joinQueue, getBookQueueStatus } from "@/services/loan";
import { toggleFavorite, checkIsFavorite } from "@/services/favorite";
import { BookQueueStatus, BookImage } from "@/types";
import { getBookReviews, ReviewResponse, ReviewSort } from "@/services/review";
import { getSimilarBooks, BookRecommendation } from "@/services/recommendation";
import ReviewModal from "@/components/ReviewModal";
import ReviewCard from "@/components/ReviewCard";
import BookCarousel from "@/components/BookCarousel";
import { getUserFromToken } from "@/lib/auth";
import SectionHeader from "@/components/ui/SectionHeader";
import ConcentricCirclesMotif from "@/components/ui/ConcentricCirclesMotif";

interface BookDetailTemplateProps {
  bookId: string;
  isCustomer?: boolean;
}

export default function BookDetailTemplate({
  bookId,
  isCustomer = false,
}: BookDetailTemplateProps) {
  const router = useRouter();
  const [book, setBook] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeImage, setActiveImage] = useState<string>("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isBorrowing, setIsBorrowing] = useState(false);
  const [isJoiningQueue, setIsJoiningQueue] = useState(false);
  const [queueStatus, setQueueStatus] = useState<BookQueueStatus | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsTotalPages, setReviewsTotalPages] = useState(1);
  const [reviewsTotalCount, setReviewsTotalCount] = useState(0);
  const [reviewsSort, setReviewsSort] = useState<ReviewSort>("newest");
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [similarBooks, setSimilarBooks] = useState<BookRecommendation[]>([]);
  const [isSimilarLoading, setIsSimilarLoading] = useState(true);
  const [hasAuthToken, setHasAuthToken] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchBookDetail = async () => {
      try {
        const data = await getBookById(Number(bookId));
        setBook(data);
        if (data.mainCoverUrl) {
          setActiveImage(getFullImageUrl(data.mainCoverUrl));
        } else {
          setActiveImage("");
        }

        const token = localStorage.getItem("token");
        setHasAuthToken(!!token);
        const u = getUserFromToken();
        setCurrentUserId(u?.id ?? null);

        if (token) {
          try {
            const isFav = await checkIsFavorite(Number(bookId));
            setIsFavorite(isFav);
          } catch (e) {}
          try {
            const qs = await getBookQueueStatus(Number(bookId));
            setQueueStatus(qs);
          } catch (e) {}
        }
      } catch (error) {
        console.error("Gagal mengambil detail buku:", error);
        toast.error("Buku tidak ditemukan.");
        router.push(isCustomer ? "/customer/koleksi" : "/koleksi");
      } finally {
        setIsLoading(false);
      }
    };

    if (bookId) {
      fetchBookDetail();
    }
  }, [bookId, router, isCustomer]);

  useEffect(() => {
    if (!bookId) return;
    setIsSimilarLoading(true);
    getSimilarBooks(Number(bookId))
      .then(setSimilarBooks)
      .finally(() => setIsSimilarLoading(false));
  }, [bookId]);

  const fetchReviews = async (page: number, sort: ReviewSort = reviewsSort) => {
    setIsLoadingReviews(true);
    try {
      const data = await getBookReviews(Number(bookId), page, 10, sort);
      setReviews(data.items);
      setReviewsPage(data.pageNumber);
      setReviewsTotalPages(data.totalPages);
      setReviewsTotalCount(data.totalCount);
    } catch {
      // silent
    } finally {
      setIsLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (bookId) fetchReviews(1, reviewsSort);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, reviewsSort]);

  const handleBorrow = async () => {
    if (!book) return;
    setIsBorrowing(true);
    try {
      await borrowBook(Number(bookId));
      toast.success("Berhasil! Menunggu persetujuan Admin.");
      router.push("/customer/buku-saya");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan.");
    } finally {
      setIsBorrowing(false);
    }
  };

  const handleJoinQueue = async () => {
    if (!book) return;
    setIsJoiningQueue(true);
    try {
      const result = await joinQueue(Number(bookId));
      toast.success(
        `Berhasil! Anda masuk antrian posisi #${result.position}. Estimasi menunggu ±${result.estimatedWaitDays} hari.`
      );
      setQueueStatus((prev) =>
        prev
          ? {
              ...prev,
              isUserQueued: true,
              userPosition: result.position,
              queueCount: result.queueCount,
              estimatedWaitDays: result.estimatedWaitDays,
            }
          : null
      );
      router.push("/customer/buku-saya");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal masuk antrian.");
    } finally {
      setIsJoiningQueue(false);
    }
  };

  const handleShare = async () => {
    if (!book) return;
    setIsSharing(true);
    const shareUrl = `${window.location.origin}/koleksi/${bookId}`;
    const shareData = {
      title: book.title,
      text: `Lihat buku "${book.title}" oleh ${authorName} di Titik Pandang`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Link berhasil disalin!");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
        toast.success("Link berhasil disalin!");
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleFavoriteClick = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Silakan login untuk menyimpan favorit.");
      router.push("/login");
      return;
    }

    try {
      const data = await toggleFavorite(Number(bookId));
      setIsFavorite(data.isFavorite);
      if (data.isFavorite) {
        toast.success("Buku ditambahkan ke favorit!");
      } else {
        toast.success("Buku dihapus dari favorit.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-accent">
        <BookOpen size={40} className="animate-pulse mb-3" />
        <p className="font-mono tracking-[2px] uppercase text-[11px] text-ink-3">
          Membuka lembaran...
        </p>
      </div>
    );
  }

  if (!book) return null;

  /* ── image list ── */
  const allImages: { id: string | number; url: string }[] = [];
  if (book.mainCoverUrl) {
    allImages.push({ id: "main", url: getFullImageUrl(book.mainCoverUrl) });
  }
  if (book.bookImages?.length > 0) {
    book.bookImages.forEach((img: BookImage) => {
      const url = getFullImageUrl(img.imageUrl);
      if (url !== getFullImageUrl(book.mainCoverUrl)) {
        allImages.push({ id: img.id, url });
      }
    });
  }

  const hasImage = !!activeImage;
  const authorName =
    book.authors?.[0]?.name ?? book.authorName ?? "Penulis Anonim";

  const specs = [
    { icon: <Hash size={11} />, label: "ISBN", value: book.isbn },
    { icon: <Building2 size={11} />, label: "Penerbit", value: book.publisherName },
    { icon: <Globe size={11} />, label: "Bahasa", value: book.languages },
    { icon: <BookIcon size={11} />, label: "Edisi", value: book.edition ?? "Reguler" },
    { icon: <Bookmark size={11} />, label: "Kategori", value: book.categoryName },
    { icon: <BookOpen size={11} />, label: "Format", value: "Buku Fisik" },
  ];

  return (
    <div className="relative w-full bg-bg text-ink">
      {/* ── EDITORIAL BANNER ── */}
      <section className="relative border-b border-hairline bg-bg-2 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
          <ConcentricCirclesMotif
            variant="decorative"
            size={520}
            className="absolute -right-32 -top-24 text-accent"
          />
        </div>
        <div className="relative max-w-[1240px] mx-auto px-6 md:px-8 pt-10 pb-6">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[2px] uppercase text-ink-3 mb-4">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-1.5 hover:text-accent transition-colors"
            >
              <ArrowLeft size={12} /> Kembali
            </button>
            <span className="text-hairline">/</span>
            <Link
              href={isCustomer ? "/customer/dashboard" : "/"}
              className="hover:text-accent transition-colors"
            >
              Beranda
            </Link>
            <ChevronRight size={11} className="text-ink-3/50" />
            <Link
              href={isCustomer ? "/customer/koleksi" : "/koleksi"}
              className="hover:text-accent transition-colors"
            >
              Koleksi
            </Link>
            {book.categoryName && (
              <>
                <ChevronRight size={11} className="text-ink-3/50" />
                <Link
                  href={`${isCustomer ? "/customer/koleksi" : "/koleksi"}?category=${encodeURIComponent(book.categoryName)}`}
                  className="hover:text-accent transition-colors truncate max-w-[120px]"
                >
                  {book.categoryName}
                </Link>
              </>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[10px] tracking-[3px] uppercase text-accent">
              No. {String(book.id).padStart(4, "0")}
            </span>
            <span className="h-px flex-1 bg-hairline" />
            <span className="font-mono text-[10px] tracking-[2px] uppercase text-ink-3">
              Detail Koleksi
            </span>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-[1240px] mx-auto px-6 md:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10 lg:gap-16 items-start">
          {/* ════════════════════════════════
              LEFT COLUMN — image + CTA
          ════════════════════════════════ */}
          <aside className="w-full flex flex-col items-center lg:items-start">
            <div className="sticky top-24 w-full max-w-[260px] mx-auto lg:mx-0 space-y-5">
              {/* Cover */}
              <div
                className={`relative w-full aspect-[2/3] overflow-hidden border ${
                  hasImage ? "border-hairline bg-bg-3" : "border-dashed border-hairline bg-bg-2"
                }`}
                style={{ boxShadow: "0 20px 50px -20px rgba(0,0,0,0.7)" }}
              >
                {hasImage ? (
                  <Image
                    src={activeImage}
                    alt={`Cover ${book.title}`}
                    fill
                    priority
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 text-ink-3 h-full">
                    <BookIcon size={44} strokeWidth={1} />
                    <span className="font-mono text-[10px] tracking-[2px] uppercase border border-hairline px-3 py-1.5">
                      No Cover
                    </span>
                  </div>
                )}
                {/* Corner mark */}
                <div className="absolute top-2 left-2 font-mono text-[9px] tracking-[2px] uppercase text-ink/80 bg-bg/60 backdrop-blur-sm px-2 py-1 border border-hairline">
                  TP · {String(book.id).padStart(3, "0")}
                </div>
              </div>

              {/* Thumbnails */}
              {allImages.length > 1 && (
                <div
                  ref={carouselRef}
                  className="flex gap-2 overflow-x-auto pb-1 snap-x"
                  style={{ scrollbarWidth: "none" }}
                >
                  {allImages.map((img) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImage(img.url)}
                      className={`relative w-[48px] h-[68px] shrink-0 overflow-hidden border transition-all snap-start ${
                        activeImage === img.url
                          ? "border-accent"
                          : "border-hairline opacity-50 hover:opacity-90"
                      }`}
                    >
                      <Image src={img.url} alt="" fill unoptimized className="object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* CTA */}
              <div className="flex flex-col gap-2.5 pt-1">
                {book.isLocked ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 bg-accent-soft border border-accent/30 text-accent text-xs py-4 px-4 text-center">
                    <Lock size={20} className="mb-1" />
                    <span className="font-serif text-sm">Khusus Baca di Tempat</span>
                    <span className="text-ink-3 font-mono text-[10px] tracking-[1.5px] uppercase mt-1">
                      Tidak untuk dipinjam
                    </span>
                    <span className="text-ink-2 font-normal text-[11px] mt-2 leading-snug border-t border-hairline pt-2 w-full flex items-center justify-center gap-1">
                      <MapPin size={11} /> Kunjungi perpustakaan
                    </span>
                  </div>
                ) : hasAuthToken ? (
                  <>
                    {queueStatus?.penaltyUntil &&
                    new Date(queueStatus.penaltyUntil) > new Date() ? (
                      <div className="flex flex-col items-center justify-center gap-1 bg-red-500/10 border border-red-500/30 text-red-400 text-xs py-3 px-4 text-center">
                        <XCircle size={16} className="mb-0.5" />
                        <span className="font-serif text-sm">Masa Penalti Aktif</span>
                        <span className="text-ink-3 font-mono text-[10px] tracking-[1px] uppercase mt-1">
                          Hingga{" "}
                          {new Date(queueStatus.penaltyUntil).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    ) : (
                      <>
                        {(!queueStatus || queueStatus.availableStock > 0) && (
                          <button
                            onClick={handleBorrow}
                            disabled={isBorrowing}
                            className="w-full flex items-center justify-center gap-2 bg-accent text-bg font-mono text-[11px] tracking-[2px] uppercase py-3 px-6 hover:bg-ink transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                          >
                            {isBorrowing ? (
                              <>
                                <Loader2 size={14} className="animate-spin" /> Memproses…
                              </>
                            ) : (
                              <>
                                <BookOpen size={14} /> Pinjam Buku
                              </>
                            )}
                          </button>
                        )}

                        {queueStatus &&
                          queueStatus.availableStock <= 0 &&
                          queueStatus.isUserQueued && (
                            <div className="flex flex-col items-center justify-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs py-3 px-4 text-center">
                              <List size={15} className="mb-0.5" />
                              <span className="font-mono text-[10px] tracking-[2px] uppercase">
                                Anda dalam antrian
                              </span>
                              <span className="font-serif text-amber-300 text-base">
                                Posisi #{queueStatus.userPosition}
                              </span>
                              <span className="text-ink-3 text-[11px]">
                                Estimasi ±{queueStatus.estimatedWaitDays} hari
                              </span>
                            </div>
                          )}

                        {queueStatus &&
                          queueStatus.availableStock <= 0 &&
                          !queueStatus.isUserQueued &&
                          queueStatus.isQueueFull && (
                            <button
                              disabled
                              className="w-full bg-bg-3 border border-hairline text-ink-3 font-mono text-[10px] tracking-[2px] uppercase py-3 px-4 cursor-not-allowed text-center leading-snug"
                            >
                              Antrian penuh
                            </button>
                          )}

                        {queueStatus &&
                          queueStatus.availableStock <= 0 &&
                          !queueStatus.isUserQueued &&
                          !queueStatus.isQueueFull && (
                            <button
                              onClick={handleJoinQueue}
                              disabled={isJoiningQueue}
                              className="w-full flex items-center justify-center gap-2 bg-amber-600 text-ink font-mono text-[11px] tracking-[2px] uppercase py-3 px-6 hover:bg-amber-500 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                              {isJoiningQueue ? (
                                <>
                                  <Loader2 size={14} className="animate-spin" /> Memproses…
                                </>
                              ) : (
                                <>
                                  <List size={14} /> Masuk Antrian ({queueStatus.queueCount}/3)
                                </>
                              )}
                            </button>
                          )}
                      </>
                    )}
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="w-full flex items-center justify-center gap-2 bg-transparent border border-accent text-accent font-mono text-[11px] tracking-[2px] uppercase py-3 px-6 hover:bg-accent hover:text-bg transition-colors"
                  >
                    <BookOpen size={14} /> Login untuk Pinjam
                  </Link>
                )}

                {/* Favorite + Share */}
                <div className="flex gap-2">
                  <button
                    onClick={handleFavoriteClick}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 border font-mono text-[10px] tracking-[1.5px] uppercase transition-colors ${
                      isFavorite
                        ? "border-red-500/60 bg-red-500/10 text-red-400"
                        : "border-hairline text-ink-3 hover:border-accent/60 hover:text-accent"
                    }`}
                  >
                    <Heart
                      size={13}
                      className={isFavorite ? "fill-red-500 text-red-500" : ""}
                    />
                    Favorit
                  </button>
                  <button
                    onClick={handleShare}
                    disabled={isSharing}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-hairline text-ink-3 hover:border-accent/60 hover:text-accent font-mono text-[10px] tracking-[1.5px] uppercase transition-colors disabled:opacity-50"
                  >
                    <Share2 size={13} />
                    Bagikan
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* ════════════════════════════════
              RIGHT COLUMN — info
          ════════════════════════════════ */}
          <div className="flex-1 min-w-0 flex flex-col gap-12">
            {/* Locked Banner */}
            {book.isLocked && (
              <div className="bg-accent-soft border border-accent/30 p-5 flex items-start gap-4">
                <div className="shrink-0 w-12 h-12 bg-accent/10 border border-accent/40 flex items-center justify-center text-accent">
                  <Lock size={20} />
                </div>
                <div className="flex-1">
                  <h3 className="font-serif text-accent text-lg">
                    Koleksi Baca di Tempat
                  </h3>
                  <p className="text-ink-2 text-sm leading-relaxed mt-1">
                    Buku ini ditetapkan sebagai koleksi <i>baca di tempat</i> dan tidak
                    dapat dipinjam pulang. Anda tetap dipersilakan datang ke{" "}
                    <span className="text-accent">Titik Pandang</span> untuk membacanya
                    langsung di lokasi.
                  </p>
                </div>
              </div>
            )}

            {/* Title block */}
            <div>
              <Link
                href={
                  book.authors?.[0]?.id
                    ? isCustomer
                      ? `/customer/author/${book.authors[0].id}`
                      : `/author/${book.authors[0].id}`
                    : "#"
                }
                className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[2px] uppercase text-accent hover:underline mb-4"
              >
                <Bookmark size={11} />
                {authorName}
              </Link>

              <h1 className="font-serif text-4xl md:text-5xl lg:text-[56px] leading-[1.05] text-ink mb-5 tracking-[-0.5px]">
                {book.title}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[1.5px] uppercase bg-bg-2 border border-hairline text-ink-2 px-3 py-1.5">
                  <BookIcon size={11} className="text-accent" />
                  Buku Fisik
                </span>
                {book.categoryName && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[1.5px] uppercase bg-bg-2 border border-hairline text-ink-2 px-3 py-1.5">
                    {book.categoryName}
                  </span>
                )}
              </div>

              {/* Rating */}
              <div className="flex items-center gap-3 mt-6 flex-wrap">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={16}
                      className={
                        s <= Math.round(book.averageRating ?? 0)
                          ? "fill-accent text-accent"
                          : "fill-hairline text-hairline"
                      }
                    />
                  ))}
                </div>
                <span className="font-serif text-ink text-lg">
                  {book.averageRating > 0 ? Number(book.averageRating).toFixed(1) : "—"}
                </span>
                <span className="font-mono text-[10px] tracking-[1.5px] uppercase text-ink-3">
                  ({book.reviewCount ?? 0} ulasan)
                </span>
                {isCustomer && book.canReview && (
                  <button
                    onClick={() => setShowReviewModal(true)}
                    className="ml-auto flex items-center gap-1.5 font-mono text-[10px] tracking-[2px] uppercase text-accent border border-accent/40 px-3 py-1.5 hover:bg-accent-soft transition-colors"
                  >
                    <MessageSquare size={11} />
                    Tulis Ulasan
                  </button>
                )}
              </div>
            </div>

            {/* Synopsis */}
            <section>
              <SectionHeader size="sm" num="/ 01" title="Sinopsis" />
              <div className="relative mt-6">
                <p
                  className={`font-serif text-ink-2 text-[17px] leading-[1.75] whitespace-pre-line text-justify ${
                    !isExpanded ? "line-clamp-6" : ""
                  }`}
                  style={{ fontFeatureSettings: '"liga", "kern"' }}
                >
                  {book.synopsis ?? "Sinopsis tidak tersedia untuk buku ini."}
                </p>

                {!isExpanded && book.synopsis?.length > 250 && (
                  <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-bg to-transparent pointer-events-none" />
                )}
              </div>

              {book.synopsis?.length > 250 && (
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="mt-4 flex items-center gap-1 font-mono text-[10px] tracking-[2px] uppercase text-accent hover:underline"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp size={12} /> Tampilkan Lebih Sedikit
                    </>
                  ) : (
                    <>
                      <ChevronDown size={12} /> Baca Selengkapnya
                    </>
                  )}
                </button>
              )}
            </section>

            {/* Specs */}
            <section>
              <SectionHeader size="sm" num="/ 02" title="Detail Buku" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-8 mt-6">
                {specs.map(({ icon, label, value }) => (
                  <div key={label} className="flex flex-col gap-1.5 border-l border-hairline pl-4">
                    <span className="flex items-center gap-1.5 font-mono text-[9px] tracking-[2px] uppercase text-ink-3">
                      {icon}
                      {label}
                    </span>
                    <span className="font-serif text-ink text-base">
                      {value ?? "—"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Reviews */}
            <section>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <SectionHeader
                  size="sm"
                  num="/ 03"
                  title="Ulasan Pembaca"
                  sub={`${reviewsTotalCount} ulasan dari pembaca`}
                />
                {reviewsTotalCount > 0 && (
                  <div className="flex items-center gap-1 border border-hairline p-1">
                    <button
                      onClick={() => setReviewsSort("newest")}
                      className={`px-3 py-1 font-mono text-[10px] tracking-[1.5px] uppercase transition-colors ${
                        reviewsSort === "newest"
                          ? "bg-accent text-bg"
                          : "text-ink-3 hover:text-ink"
                      }`}
                    >
                      Terbaru
                    </button>
                    <button
                      onClick={() => setReviewsSort("top")}
                      className={`px-3 py-1 font-mono text-[10px] tracking-[1.5px] uppercase transition-colors ${
                        reviewsSort === "top"
                          ? "bg-accent text-bg"
                          : "text-ink-3 hover:text-ink"
                      }`}
                    >
                      Teratas
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-6">
                {isLoadingReviews ? (
                  <div className="flex justify-center py-10">
                    <Loader2 size={26} className="animate-spin text-accent" />
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-hairline">
                    <p className="font-serif italic text-ink-3 text-sm">
                      Belum ada ulasan untuk buku ini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <ReviewCard
                        key={review.id}
                        review={review}
                        currentUserId={currentUserId}
                        canReply={!!book?.canReview}
                        isLoggedIn={hasAuthToken}
                        onEditOwnReview={() => setShowReviewModal(true)}
                      />
                    ))}

                    {reviewsTotalPages > 1 && (
                      <div className="flex items-center justify-center gap-3 pt-4">
                        <button
                          onClick={() => fetchReviews(reviewsPage - 1)}
                          disabled={reviewsPage <= 1}
                          className="px-3 py-1.5 font-mono text-[10px] tracking-[1.5px] uppercase border border-hairline text-ink-3 hover:border-accent hover:text-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          Sebelumnya
                        </button>
                        <span className="font-mono text-[10px] tracking-[2px] uppercase text-ink-3">
                          {reviewsPage} / {reviewsTotalPages}
                        </span>
                        <button
                          onClick={() => fetchReviews(reviewsPage + 1)}
                          disabled={reviewsPage >= reviewsTotalPages}
                          className="px-3 py-1.5 font-mono text-[10px] tracking-[1.5px] uppercase border border-hairline text-ink-3 hover:border-accent hover:text-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          Berikutnya
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Similar Books */}
        {(isSimilarLoading || similarBooks.length > 0) && (
          <div className="mt-20 pt-12 border-t border-hairline">
            <SectionHeader
              size="sm"
              num="/ 04"
              title={<>Pembaca Lain Juga <em className="italic text-accent">Menyukai</em></>}
              sub="Rekomendasi berdasarkan kemiripan koleksi"
            />
            <div className="mt-6">
              <BookCarousel
                title=""
                icon={<Users size={14} />}
                books={similarBooks}
                isLoading={isSimilarLoading}
                isCustomer={isCustomer}
              />
            </div>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {showReviewModal && book && (
        <ReviewModal
          bookId={Number(bookId)}
          bookTitle={book.title}
          onClose={() => setShowReviewModal(false)}
          onSuccess={() => {
            fetchReviews(1);
            getBookById(Number(bookId)).then(setBook).catch(() => {});
          }}
        />
      )}
    </div>
  );
}
