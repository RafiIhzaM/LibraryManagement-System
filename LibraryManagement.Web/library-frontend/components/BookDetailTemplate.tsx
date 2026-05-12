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
    Info,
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
    } from "lucide-react";
    import toast from "react-hot-toast";
    import { Loader2 } from "lucide-react";
    import { getFullImageUrl } from "@/services/base";
    import { getBookById } from "@/services/book";
    import { borrowBook } from "@/services/loan";
    import { toggleFavorite, checkIsFavorite } from "@/services/favorite";
    import { getBookReviews, ReviewResponse, ReviewPagedResponse } from "@/services/review";
    import { getSimilarBooks, BookRecommendation } from "@/services/recommendation";
    import { BookImage } from "@/types";
    import ReviewModal from "@/components/ReviewModal";
    import BookCarousel from "@/components/BookCarousel";
    import { Users } from "lucide-react";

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
    const [isFavorite, setIsFavorite] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    const [reviews, setReviews] = useState<ReviewResponse[]>([]);
    const [reviewsPage, setReviewsPage] = useState(1);
    const [reviewsTotalPages, setReviewsTotalPages] = useState(1);
    const [reviewsTotalCount, setReviewsTotalCount] = useState(0);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [similarBooks, setSimilarBooks] = useState<BookRecommendation[]>([]);
    const [isSimilarLoading, setIsSimilarLoading] = useState(true);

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

            if (isCustomer && token) { // pastikan menggunakan cara aman cek token
                try {
                    const isFav = await checkIsFavorite(Number(bookId));
                    setIsFavorite(isFav);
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

    const fetchReviews = async (page: number) => {
        setIsLoadingReviews(true);
        try {
        const data = await getBookReviews(Number(bookId), page);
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
        if (bookId) fetchReviews(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bookId]);

    const handleBorrow = async () => {
        if (!book) return;
        
        setIsBorrowing(true);
        try {
            const response = await borrowBook(Number(bookId));
            
            // 1. Ubah pesan sukses agar lebih informatif
            toast.success("Berhasil! Menunggu persetujuan Admin.");
            
            // 2. Ubah rute ke halaman riwayat pinjam, bukan dashboard
            router.push("/customer/buku-saya"); 
        
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Terjadi kesalahan.");
        } finally {
            setIsBorrowing(false);
        }
    };

    const handleShare = async () => {
        if (!book) return;
        setIsSharing(true);

        // Share the public URL so non-logged-in recipients can open it
        const shareUrl = `${window.location.origin}/koleksi/${bookId}`;
        const shareData = {
            title: book.title,
            text: `Lihat buku "${book.title}" oleh ${authorName} di Griya Literasi Kemirahan`,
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
            // AbortError means user dismissed the share sheet — not an error
            if (error instanceof Error && error.name !== "AbortError") {
                await navigator.clipboard.writeText(shareUrl).catch(() => {});
                toast.success("Link berhasil disalin!");
            }
        } finally {
            setIsSharing(false);
        }
    };

    const handleFavoriteClick = async () => {
        // Cek token saat tombol diklik
        const token = localStorage.getItem("token");
        
        if (!isCustomer || !token) {
            toast.error("Silakan login untuk menyimpan favorit.");
            router.push("/login");
            return;
        }
        
        try {
            const data = await toggleFavorite(Number(bookId));
            setIsFavorite(data.isFavorite); // Update warna hati (Merah/Abu-abu)
            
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
        <div
            className={`flex flex-col items-center justify-center min-h-[70vh] text-[#C89B7B] ${
            !isCustomer ? "pt-24" : ""
            }`}
        >
            <BookOpen size={40} className="animate-pulse mb-3" />
            <p className="font-serif tracking-widest uppercase text-xs text-zinc-500">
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
        { icon: <Hash size={12} />, label: "ISBN", value: book.isbn },
        { icon: <Building2 size={12} />, label: "Penerbit", value: book.publisherName },
        { icon: <Globe size={12} />, label: "Bahasa", value: book.languages },
        { icon: <BookIcon size={12} />, label: "Edisi", value: book.edition ?? "Reguler" },
        { icon: <Bookmark size={12} />, label: "Kategori", value: book.categoryName },
        { icon: <BookOpen size={12} />, label: "Format", value: "Buku Fisik" },
    ];

    return (
        <div className={`text-gray-200 font-sans pb-24 w-full max-w-6xl mx-auto ${
        !isCustomer ? "px-4 md:px-8 pt-24" : "px-4 md:px-6 pt-6"
        }`}>
        {/* ── BREADCRUMB ── */}
        <nav className="flex items-center gap-1.5 text-xs text-zinc-500 mb-8 overflow-x-auto whitespace-nowrap pb-1">
            <button
            onClick={() => router.back()}
            className="hover:text-white flex items-center gap-1 transition-colors pr-2 border-r border-zinc-800"
            >
            <ArrowLeft size={13} />
            Kembali
            </button>
            <Link
            href={isCustomer ? "/customer/dashboard" : "/"}
            className="hover:text-white transition-colors pl-2"
            >
            Home
            </Link>
            <ChevronRight size={12} className="text-zinc-700" />
            <Link
            href={isCustomer ? "/customer/koleksi" : "/koleksi"}
            className="hover:text-white transition-colors"
            >
            Koleksi
            </Link>
            <ChevronRight size={12} className="text-zinc-700" />
            <span className="text-zinc-500">
            {book.categoryName ?? "Kategori"}
            </span>
            <ChevronRight size={12} className="text-zinc-700" />
            <span className="text-[#C89B7B] font-medium truncate max-w-[160px] md:max-w-sm">
            {book.title}
            </span>
        </nav>

        {/* ── MAIN CONTENT ── */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 lg:items-start items-center">

            {/* ════════════════════════════════
                LEFT COLUMN — image + CTA
            ════════════════════════════════ */}
            <div className="w-full lg:w-auto shrink-0 flex flex-col items-center lg:items-start">
            <div className={`sticky w-fit space-y-4 ${!isCustomer ? "top-28" : "top-6"}`}>

                {/* ── Cover Image ── */}
                <div
                className={`
                    w-[200px] h-[290px] sm:w-[220px] sm:h-[320px]
                    relative rounded-xl overflow-hidden shadow-2xl border flex items-center justify-center
                    ${hasImage ? "border-zinc-800 bg-[#0f0f0f]" : "border-dashed border-zinc-700 bg-[#111]"}
                `}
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
                    <div className="flex flex-col items-center justify-center gap-3 text-zinc-700">
                    <BookIcon size={44} strokeWidth={1} />
                    <span className="font-serif text-[10px] tracking-[0.25em] uppercase border border-zinc-800 px-3 py-1.5 rounded-md">
                        No Cover
                    </span>
                    </div>
                )}
                </div>

                {/* ── Thumbnails ── */}
                {allImages.length > 1 && (
                <div
                    ref={carouselRef}
                    className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory w-[200px] sm:w-[220px]"
                    style={{ scrollbarWidth: "none" }}
                >
                    {allImages.map((img) => (
                    <button
                        key={img.id}
                        onClick={() => setActiveImage(img.url)}
                        className={`relative w-[52px] h-[72px] shrink-0 rounded-lg overflow-hidden border-2 transition-all snap-center ${
                        activeImage === img.url
                            ? "border-[#C89B7B]"
                            : "border-zinc-800 opacity-50 hover:opacity-90 hover:border-zinc-600"
                        }`}
                    >
                        <Image
                        src={img.url}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                        />
                    </button>
                    ))}
                </div>
                )}

                {/* ── CTA Buttons (Gramedia: below image, full width of image column) ── */}
                <div className="w-[200px] sm:w-[220px] flex flex-col gap-2.5 pt-1">
                    {isCustomer ? (
                    <button 
                    onClick={handleBorrow}
                    disabled={isBorrowing}
                    className="w-full flex items-center justify-center gap-2 bg-[#C89B7B] text-black font-bold text-sm md:text-base py-3 px-6 rounded-xl hover:bg-white hover:scale-[1.02] active:scale-95 transition-all duration-300 shadow-lg shadow-[#C89B7B]/20 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                    {isBorrowing ? (
                        <>
                        <Loader2 size={18} className="animate-spin" /> Sedang Memproses...
                        </>
                    ) : (
                        <>
                        <BookOpen size={18} /> Pinjam Buku Ini
                        </>
                    )}
                    </button>
                    ) : (
                    <Link href="/login" className="w-full flex items-center justify-center gap-2 bg-zinc-800 text-white border border-zinc-700 font-bold text-sm md:text-base py-3 px-6 rounded-xl hover:bg-zinc-700 hover:border-zinc-500 transition-all duration-300">
                    <BookOpen size={18} /> Login untuk Pinjam
                    </Link>
                )}

                {/* Secondary row: favorite + share */}
                <div className="flex gap-2">
                    <button
                    onClick={handleFavoriteClick}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                        isFavorite
                        ? "border-red-500 bg-red-500/10 text-red-400"
                        : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-red-500/60 hover:text-red-400"
                    }`}
                    >
                    <Heart
                        size={14}
                        className={isFavorite ? "fill-red-500 text-red-500" : ""}
                    />
                    Favorit
                    </button>
                    <button
                    onClick={handleShare}
                    disabled={isSharing}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-[#C89B7B]/60 hover:text-[#C89B7B] text-xs font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                    <Share2 size={14} />
                    Bagikan
                    </button>
                </div>
                </div>
            </div>
            </div>

            {/* ════════════════════════════════
                RIGHT COLUMN — info
            ════════════════════════════════ */}
            <div className="flex-1 min-w-0 flex flex-col gap-8">

            {/* ── Title block ── */}
            <div>
                {/* Author */}
                <Link
                href={book.authors?.[0]?.id ? (isCustomer ? `/customer/author/${book.authors[0].id}` : `/author/${book.authors[0].id}`) : "#"}
                className="inline-flex items-center gap-1.5 text-[#C89B7B] text-sm font-semibold tracking-wide hover:underline mb-2"
                >
                <Bookmark size={13} />
                {authorName}
                </Link>

                {/* Title */}
                <h1 className="font-serif text-3xl md:text-4xl font-bold text-white leading-tight mb-3">
                {book.title}
                </h1>

                {/* Category badge */}
                <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs bg-zinc-900 border border-zinc-800 text-zinc-400 px-3 py-1.5 rounded-full">
                    <BookIcon size={12} className="text-[#C89B7B]" />
                    Buku Fisik
                </span>
                {book.categoryName && (
                    <span className="inline-flex items-center gap-1.5 text-xs bg-zinc-900 border border-zinc-800 text-zinc-400 px-3 py-1.5 rounded-full">
                    {book.categoryName}
                    </span>
                )}
                </div>

                {/* Rating summary */}
                <div className="flex items-center gap-3 mt-4">
                <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                        key={s}
                        size={16}
                        className={
                        s <= Math.round(book.averageRating ?? 0)
                            ? "fill-[#C89B7B] text-[#C89B7B]"
                            : "fill-zinc-700 text-zinc-700"
                        }
                    />
                    ))}
                </div>
                <span className="text-white font-bold text-sm">
                    {book.averageRating > 0 ? Number(book.averageRating).toFixed(1) : "—"}
                </span>
                <span className="text-zinc-500 text-xs">
                    ({book.reviewCount ?? 0} ulasan)
                </span>
                {isCustomer && book.canReview && (
                    <button
                    onClick={() => setShowReviewModal(true)}
                    className="ml-auto flex items-center gap-1.5 text-xs text-[#C89B7B] font-semibold border border-[#C89B7B]/40 px-3 py-1.5 rounded-full hover:bg-[#C89B7B]/10 transition-colors"
                    >
                    <MessageSquare size={12} />
                    Tulis Ulasan
                    </button>
                )}
                </div>
            </div>

            {/* ── Divider ── */}
            <div className="h-px bg-zinc-800/60" />

            {/* ── Synopsis ── */}
            <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest mb-4">
                <Info size={15} className="text-[#C89B7B]" />
                Deskripsi Buku
                </h2>

                <div className="relative">
                <p
                    className={`text-zinc-300 text-sm leading-relaxed whitespace-pre-line text-justify ${
                    !isExpanded ? "line-clamp-5" : ""
                    }`}
                >
                    {book.synopsis ?? "Sinopsis tidak tersedia untuk buku ini."}
                </p>

                {!isExpanded && book.synopsis?.length > 250 && (
                    <div className="absolute bottom-0 left-0 w-full h-10 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
                )}
                </div>

                {book.synopsis?.length > 250 && (
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="mt-3 flex items-center gap-1 text-xs text-[#C89B7B] font-semibold hover:underline"
                >
                    {isExpanded ? (
                    <>
                        <ChevronUp size={14} /> Tampilkan Lebih Sedikit
                    </>
                    ) : (
                    <>
                        <ChevronDown size={14} /> Baca Selengkapnya
                    </>
                    )}
                </button>
                )}
            </div>

            {/* ── Divider ── */}
            <div className="h-px bg-zinc-800/60" />

            {/* ── Specs grid ── */}
            <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest mb-5">
                <List size={15} className="text-[#C89B7B]" />
                Detail Spesifikasi
                </h2>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-5">
                {specs.map(({ icon, label, value }) => (
                    <div key={label} className="flex flex-col gap-1">
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                        {icon}
                        {label}
                    </span>
                    <span className="text-sm text-white font-medium capitalize">
                        {value ?? "—"}
                    </span>
                    </div>
                ))}
                </div>
            </div>

            {/* ── Divider ── */}
            <div className="h-px bg-zinc-800/60" />

            {/* ── Reviews Section ── */}
            <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest mb-5">
                <MessageSquare size={15} className="text-[#C89B7B]" />
                Ulasan Pembaca
                <span className="text-zinc-600 font-normal normal-case tracking-normal text-xs">
                    ({reviewsTotalCount})
                </span>
                </h2>

                {isLoadingReviews ? (
                <div className="flex justify-center py-8">
                    <Loader2 size={28} className="animate-spin text-[#C89B7B]" />
                </div>
                ) : reviews.length === 0 ? (
                <div className="text-center py-10 text-zinc-600 text-sm">
                    Belum ada ulasan untuk buku ini.
                </div>
                ) : (
                <div className="space-y-4">
                    {reviews.map((review) => (
                    <div key={review.id} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-semibold text-sm">{review.userName}</span>
                        <span className="text-zinc-600 text-xs">
                            {new Date(review.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            })}
                        </span>
                        </div>
                        <div className="flex items-center gap-0.5 mb-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                            key={s}
                            size={13}
                            className={s <= review.rating ? "fill-[#C89B7B] text-[#C89B7B]" : "fill-zinc-700 text-zinc-700"}
                            />
                        ))}
                        </div>
                        {review.comment && (
                        <p className="text-zinc-400 text-sm leading-relaxed">{review.comment}</p>
                        )}
                    </div>
                    ))}

                    {/* Pagination */}
                    {reviewsTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-2">
                        <button
                        onClick={() => fetchReviews(reviewsPage - 1)}
                        disabled={reviewsPage <= 1}
                        className="px-3 py-1.5 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                        Sebelumnya
                        </button>
                        <span className="text-zinc-500 text-xs">
                        {reviewsPage} / {reviewsTotalPages}
                        </span>
                        <button
                        onClick={() => fetchReviews(reviewsPage + 1)}
                        disabled={reviewsPage >= reviewsTotalPages}
                        className="px-3 py-1.5 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                        Berikutnya
                        </button>
                    </div>
                    )}
                </div>
                )}
            </div>
            </div>
        </div>

        {/* ── Similar Books Carousel ── */}
        {(isSimilarLoading || similarBooks.length > 0) && (
            <div className="w-full max-w-6xl mx-auto px-4 md:px-8 pb-12">
                <div className="h-px bg-zinc-800/60 mb-8" />
                <BookCarousel
                    title="Pembaca Lain Juga Menyukai"
                    icon={<Users size={15} />}
                    books={similarBooks}
                    isLoading={isSimilarLoading}
                    isCustomer={isCustomer}
                />
            </div>
        )}

        {/* Review Modal */}
        {showReviewModal && book && (
            <ReviewModal
            bookId={Number(bookId)}
            bookTitle={book.title}
            onClose={() => setShowReviewModal(false)}
            onSuccess={() => {
                fetchReviews(1);
                // Reload book to get updated averageRating/reviewCount
                getBookById(Number(bookId)).then(setBook).catch(() => {});
            }}
            />
        )}
        </div>
    );
    }