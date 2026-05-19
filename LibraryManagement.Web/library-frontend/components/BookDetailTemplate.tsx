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
    XCircle,
    Lock,
    MapPin,
    } from "lucide-react";
    import toast from "react-hot-toast";
    import { Loader2 } from "lucide-react";
    import { getFullImageUrl } from "@/services/base";
    import { getBookById } from "@/services/book";
    import { borrowBook, joinQueue, getBookQueueStatus } from "@/services/loan";
    import { toggleFavorite, checkIsFavorite } from "@/services/favorite";
    import { BookQueueStatus } from "@/types";
    import { getBookReviews, ReviewResponse, ReviewPagedResponse, ReviewSort } from "@/services/review";
    import { getSimilarBooks, BookRecommendation } from "@/services/recommendation";
    import { BookImage } from "@/types";
    import ReviewModal from "@/components/ReviewModal";
    import ReviewCard from "@/components/ReviewCard";
    import BookCarousel from "@/components/BookCarousel";
    import { Users } from "lucide-react";
    import { getUserFromToken } from "@/lib/auth";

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
            toast.success(`Berhasil! Anda masuk antrian posisi #${result.position}. Estimasi menunggu ±${result.estimatedWaitDays} hari.`);
            setQueueStatus(prev => prev ? {
                ...prev,
                isUserQueued: true,
                userPosition: result.position,
                queueCount: result.queueCount,
                estimatedWaitDays: result.estimatedWaitDays
            } : null);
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

        // Share the public URL so non-logged-in recipients can open it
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
        
        if (!token) {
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
        !isCustomer ? "px-4 md:px-8 pt-32 md:pt-36" : "px-4 md:px-6 pt-6"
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
            {book.categoryName ? (
            <Link
                href={`${isCustomer ? "/customer/koleksi" : "/koleksi"}?category=${encodeURIComponent(book.categoryName)}`}
                className="text-zinc-500 hover:text-white transition-colors truncate max-w-[100px] sm:max-w-[160px]"
            >
                {book.categoryName}
            </Link>
            ) : (
            <span className="text-zinc-500">Kategori</span>
            )}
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

                {/* ── CTA Buttons ── */}
                <div className="w-[200px] sm:w-[220px] flex flex-col gap-2.5 pt-1">
                    {book.isLocked ? (
                    <div className="w-full flex flex-col items-center justify-center gap-1.5 bg-sky-500/10 border border-sky-500/40 text-sky-300 font-semibold text-xs py-4 px-4 rounded-xl text-center">
                        <Lock size={20} className="mb-1" />
                        <span className="text-sm">Khusus Baca di Tempat</span>
                        <span className="text-zinc-400 font-normal text-[11px] mt-0.5">Tidak tersedia untuk dipinjam</span>
                        <span className="text-sky-200/80 font-normal text-[10px] mt-2 leading-snug border-t border-sky-500/20 pt-2 w-full flex items-center justify-center gap-1">
                            <MapPin size={11} /> Kunjungi perpustakaan untuk membaca
                        </span>
                    </div>
                    ) : hasAuthToken ? (
                    <>
                    {/* Penalti aktif → block semua aksi */}
                    {queueStatus?.penaltyUntil && new Date(queueStatus.penaltyUntil) > new Date() ? (
                    <div className="w-full flex flex-col items-center justify-center gap-1 bg-red-500/10 border border-red-500/40 text-red-400 font-semibold text-xs py-3 px-4 rounded-xl text-center">
                        <XCircle size={16} className="mb-0.5" />
                        <span>Masa Penalti Aktif</span>
                        <span className="text-zinc-400 font-normal text-[11px]">
                        Hingga {new Date(queueStatus.penaltyUntil).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-zinc-500 font-normal text-[10px] mt-1">Tidak bisa pinjam atau masuk antrian</span>
                    </div>
                    ) : (
                    <>
                    {/* Stock available → normal borrow */}
                    {(!queueStatus || queueStatus.availableStock > 0) && (
                        <button
                        onClick={handleBorrow}
                        disabled={isBorrowing}
                        className="w-full flex items-center justify-center gap-2 bg-[#C89B7B] text-black font-bold text-sm py-3 px-6 rounded-xl hover:bg-white hover:scale-[1.02] active:scale-95 transition-all duration-300 shadow-lg shadow-[#C89B7B]/20 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                        {isBorrowing ? (
                            <><Loader2 size={18} className="animate-spin" /> Sedang Memproses...</>
                        ) : (
                            <><BookOpen size={18} /> Pinjam Buku Ini</>
                        )}
                        </button>
                    )}

                    {/* Stock = 0 + user already queued → show position */}
                    {queueStatus && queueStatus.availableStock <= 0 && queueStatus.isUserQueued && (
                        <div className="w-full flex flex-col items-center justify-center gap-1 bg-amber-500/10 border border-amber-500/40 text-amber-400 font-semibold text-xs py-3 px-4 rounded-xl text-center">
                        <List size={15} className="mb-0.5" />
                        <span>Anda dalam antrian</span>
                        <span className="text-amber-300 font-bold text-sm">Posisi #{queueStatus.userPosition}</span>
                        <span className="text-zinc-500 font-normal">Estimasi ±{queueStatus.estimatedWaitDays} hari</span>
                        </div>
                    )}

                    {/* Stock = 0 + queue full → disabled */}
                    {queueStatus && queueStatus.availableStock <= 0 && !queueStatus.isUserQueued && queueStatus.isQueueFull && (
                        <button
                        disabled
                        className="w-full flex items-center justify-center gap-2 bg-zinc-800 border border-zinc-700 text-zinc-500 font-semibold text-xs py-3 px-4 rounded-xl cursor-not-allowed text-center leading-snug"
                        >
                        Antrian pinjam buku ini sudah penuh
                        </button>
                    )}

                    {/* Stock = 0 + queue available → join queue */}
                    {queueStatus && queueStatus.availableStock <= 0 && !queueStatus.isUserQueued && !queueStatus.isQueueFull && (
                        <button
                        onClick={handleJoinQueue}
                        disabled={isJoiningQueue}
                        className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white font-bold text-sm py-3 px-6 rounded-xl hover:bg-amber-500 hover:scale-[1.02] active:scale-95 transition-all duration-300 shadow-lg shadow-amber-600/20 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                        {isJoiningQueue ? (
                            <><Loader2 size={18} className="animate-spin" /> Memproses...</>
                        ) : (
                            <><List size={18} /> Masuk Antrian ({queueStatus.queueCount}/3)</>
                        )}
                        </button>
                    )}
                    </>
                    )}
                    </>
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

            {/* ── Locked Banner ── */}
            {book.isLocked && (
            <div className="bg-gradient-to-r from-sky-500/15 to-cyan-500/10 border border-sky-500/40 rounded-2xl p-4 md:p-5 flex items-start gap-4">
                <div className="shrink-0 w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-300">
                <Lock size={22} />
                </div>
                <div className="flex-1">
                <h3 className="text-sky-200 font-bold text-base md:text-lg flex items-center gap-2">
                    Buku Khusus Baca di Tempat
                </h3>
                <p className="text-zinc-300 text-xs md:text-sm leading-relaxed mt-1">
                    Buku ini ditetapkan sebagai koleksi <b>baca di tempat</b> oleh perpustakaan dan tidak dapat dipinjam pulang.
                    Anda tetap dipersilakan datang ke <b>Titik Pandang</b> untuk membaca buku ini langsung di lokasi.
                </p>
                </div>
            </div>
            )}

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
                Sinopsis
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
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest">
                    <MessageSquare size={15} className="text-[#C89B7B]" />
                    Ulasan Pembaca
                    <span className="text-zinc-600 font-normal normal-case tracking-normal text-xs">
                        ({reviewsTotalCount})
                    </span>
                    </h2>
                    {reviewsTotalCount > 0 && (
                    <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-full p-1">
                        <button
                        onClick={() => setReviewsSort("newest")}
                        className={`px-3 py-1 text-xs rounded-full transition ${
                            reviewsSort === "newest"
                            ? "bg-[#C89B7B] text-black font-semibold"
                            : "text-zinc-400 hover:text-white"
                        }`}
                        >
                        Terbaru
                        </button>
                        <button
                        onClick={() => setReviewsSort("top")}
                        className={`px-3 py-1 text-xs rounded-full transition ${
                            reviewsSort === "top"
                            ? "bg-[#C89B7B] text-black font-semibold"
                            : "text-zinc-400 hover:text-white"
                        }`}
                        >
                        Teratas
                        </button>
                    </div>
                    )}
                </div>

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
                    <ReviewCard
                        key={review.id}
                        review={review}
                        currentUserId={currentUserId}
                        canReply={!!book?.canReview}
                        isLoggedIn={hasAuthToken}
                        onEditOwnReview={() => setShowReviewModal(true)}
                    />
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