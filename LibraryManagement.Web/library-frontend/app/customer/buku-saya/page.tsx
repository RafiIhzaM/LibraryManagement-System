"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { BookOpen, Clock, CheckCircle, Loader2, AlertCircle, Star, Receipt, RefreshCw, Info, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { getMyLoans, extendLoan } from "@/services/loan";
import { getMyFines, formatRupiah } from "@/services/fine";
import { getMyReview } from "@/services/review";
import { API_BASE_URL } from "@/services/base";
import ReviewModal from "@/components/ReviewModal";
import { FineItem, LoanItem } from "@/types";

interface ReviewModalState {
  bookId: number;
  bookTitle: string;
}

export default function MyBooksPage() {
  const [loans, setLoans] = useState<LoanItem[]>([]);
  const [fines, setFines] = useState<FineItem[]>([]);
  const [reviewedBookIds, setReviewedBookIds] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState<ReviewModalState | null>(null);
  const [extendingLoanId, setExtendingLoanId] = useState<number | null>(null);

  const [activeTab, setActiveTab] = useState<"Active" | "Pending" | "Returned" | "Fines">("Active");

  const refreshReviewedBooks = async (allLoans: LoanItem[]) => {
    const returnedLoans = allLoans.filter((l) => l.status === "Returned");
    const results = await Promise.all(
      returnedLoans.map((l) => getMyReview(l.bookId).catch(() => null))
    );
    const ids = new Set<number>();
    results.forEach((review, i) => {
      if (review) ids.add(returnedLoans[i].bookId);
    });
    setReviewedBookIds(ids);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [loansData, finesData] = await Promise.all([
          getMyLoans(),
          getMyFines(),
        ]);
        setLoans(loansData);
        setFines(finesData);
        await refreshReviewedBooks(loansData);
      } catch {
        // error handled silently
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredLoans = loans.filter((loan) => loan.status === activeTab);
  const unpaidCount = fines.filter((f) => f.status === "Unpaid").length;

  const handleExtend = async (loanId: number) => {
    setExtendingLoanId(loanId);
    try {
      await extendLoan(loanId);
      toast.success("Peminjaman berhasil diperpanjang 7 hari!");
      const updated = await getMyLoans();
      setLoans(updated);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperpanjang peminjaman.");
    } finally {
      setExtendingLoanId(null);
    }
  };

  const getFullImageUrl = (urlPath: string) => {
    if (!urlPath) return "/images/booknotfound.jpg";
    if (urlPath.startsWith("http")) return urlPath;
    return `${API_BASE_URL}${urlPath}`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-[#C89B7B]">
        <Loader2 size={40} className="animate-spin mb-3" />
        <p className="font-serif tracking-widest uppercase text-sm text-zinc-500">Memuat Rak Anda...</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto min-h-screen">
      <div className="mb-10">
        <h1 className="text-3xl font-serif font-bold text-white mb-2">Buku Saya</h1>
        <p className="text-zinc-400 text-sm">Pantau status peminjaman dan riwayat bacaan Anda di sini.</p>
      </div>

      {/* --- TAB NAVIGATION --- */}
      <div className="flex gap-2 border-b border-zinc-800 mb-8 overflow-x-auto whitespace-nowrap pb-px custom-scrollbar">
        <button
          onClick={() => setActiveTab("Active")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Active" ? "border-[#C89B7B] text-[#C89B7B]" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <BookOpen size={16} /> Sedang Dipinjam
        </button>
        <button
          onClick={() => setActiveTab("Pending")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Pending" ? "border-yellow-500 text-yellow-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <Clock size={16} /> Menunggu Persetujuan
        </button>
        <button
          onClick={() => setActiveTab("Returned")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Returned" ? "border-green-500 text-green-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <CheckCircle size={16} /> Riwayat Selesai
        </button>
        <button
          onClick={() => setActiveTab("Fines")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Fines" ? "border-red-500 text-red-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <Receipt size={16} /> Tagihan Denda
          {unpaidCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full ml-1">
              {unpaidCount}
            </span>
          )}
        </button>
      </div>

      {/* --- FINES TAB CONTENT --- */}
      {activeTab === "Fines" ? (
        fines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
            <CheckCircle size={48} className="text-green-500/50 mb-4" />
            <h3 className="text-white font-bold text-lg mb-1">Tidak ada tagihan denda</h3>
            <p className="text-zinc-500 text-sm">Selamat! Anda tidak memiliki denda keterlambatan.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {fines.map((fine) => (
              <div
                key={fine.id}
                className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex items-center justify-between hover:border-zinc-600 transition"
              >
                <div className="flex flex-col gap-1">
                  <h3 className="text-white font-bold text-base">{fine.bookTitle}</h3>
                  <p className="text-zinc-400 text-xs">
                    Dibuat:{" "}
                    {new Date(fine.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  {fine.paidAt && (
                    <p className="text-green-400/70 text-xs">
                      Lunas:{" "}
                      {new Date(fine.paidAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0 ml-4">
                  <span className="text-lg font-bold text-white">{formatRupiah(fine.amount)}</span>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      fine.status === "Paid"
                        ? "bg-green-500/15 text-green-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {fine.status === "Paid" ? "Lunas" : "Belum Lunas"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* --- LOAN TABS CONTENT --- */
        filteredLoans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
            <AlertCircle size={48} className="text-zinc-600 mb-4" />
            <h3 className="text-white font-bold text-lg mb-1">Tidak ada buku di sini</h3>
            <p className="text-zinc-500 text-sm">Anda belum memiliki buku dengan status ini.</p>
          </div>
        ) : (
          <>
            {activeTab === "Active" && (
              <div className="mb-6 bg-[#161616] border border-[#C89B7B]/30 rounded-2xl p-5 flex gap-4 items-start">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C89B7B]/10 border border-[#C89B7B]/30 flex items-center justify-center">
                  <Info size={18} className="text-[#C89B7B]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold text-sm mb-1">Cara Mengembalikan Buku</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Pengembalian dilakukan secara langsung di perpustakaan. Silakan datang ke{" "}
                    <span className="text-[#C89B7B] font-medium">Griya Literasi Kemirahan</span> dan serahkan buku kepada petugas. Pengembalian akan diproses oleh petugas, dan jika melewati tenggat waktu akan dikenakan denda otomatis Rp 1.000/hari.
                  </p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLoans.map((loan) => (
              <div key={loan.loanId} className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex gap-5 hover:border-zinc-600 transition group">
                <div className="w-24 h-36 shrink-0 relative rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
                  <Image
                    src={getFullImageUrl(loan.bookCoverUrl)}
                    alt={loan.bookTitle}
                    fill
                    className="object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>

                <div className="flex flex-col flex-1 min-w-0 py-1">
                  <h3 className="text-white font-bold text-base line-clamp-2 mb-2 leading-tight">
                    {loan.bookTitle}
                  </h3>

                  <div className="space-y-1.5 mt-auto">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Tgl Pinjam</span>
                      <span className="text-xs text-zinc-300">
                        {new Date(loan.borrowDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>

                    {activeTab === "Active" && (
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-red-400/80 font-semibold">Tenggat Waktu</span>
                        <span className="text-xs font-bold text-red-400">
                          {new Date(loan.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </div>
                    )}

                    {activeTab === "Returned" && (
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-green-500/80 font-semibold">Dikembalikan</span>
                        <span className="text-xs font-bold text-green-500">
                          {new Date(loan.returnDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </div>
                    )}
                  </div>

                  {activeTab === "Active" && (() => {
                    const isOverdue = new Date() > new Date(loan.dueDate);
                    const isMaxed = loan.extensionCount >= 1;
                    const isDisabled = isOverdue || isMaxed || extendingLoanId === loan.loanId;
                    const dueDateText = new Date(loan.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
                    return (
                      <button
                        onClick={() => handleExtend(loan.loanId)}
                        disabled={isDisabled}
                        title={
                          isOverdue ? `Sudah melewati tenggat waktu. Segera kembalikan buku ke perpustakaan.`
                          : isMaxed ? `Perpanjangan sudah habis. Kembalikan buku ke perpustakaan sebelum ${dueDateText}.`
                          : "Perpanjang peminjaman 7 hari"
                        }
                        className={`mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                          isDisabled
                            ? "border-zinc-700 text-zinc-600 cursor-not-allowed"
                            : "border-blue-500/40 text-blue-400 hover:bg-blue-500/10"
                        }`}
                      >
                        {extendingLoanId === loan.loanId ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : isMaxed || isOverdue ? (
                          <MapPin size={12} />
                        ) : (
                          <RefreshCw size={12} />
                        )}
                        {isOverdue
                          ? "Kembalikan ke Perpustakaan"
                          : isMaxed
                          ? "Kembalikan ke Perpustakaan"
                          : "Perpanjang (7 Hari)"}
                      </button>
                    );
                  })()}

                  {activeTab === "Returned" && (
                    <button
                      onClick={() => setReviewModal({ bookId: loan.bookId, bookTitle: loan.bookTitle })}
                      className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C89B7B]/40 text-[#C89B7B] text-xs font-semibold hover:bg-[#C89B7B]/10 transition-colors"
                    >
                      <Star size={12} />
                      {reviewedBookIds.has(loan.bookId) ? "Edit Ulasan" : "Berikan Ulasan"}
                    </button>
                  )}
                </div>
              </div>
              ))}
            </div>
          </>
        )
      )}

      {/* Review Modal */}
      {reviewModal && (
        <ReviewModal
          bookId={reviewModal.bookId}
          bookTitle={reviewModal.bookTitle}
          onClose={() => setReviewModal(null)}
          onSuccess={() => {
            setReviewModal(null);
            refreshReviewedBooks(loans);
          }}
        />
      )}
    </div>
  );
}
