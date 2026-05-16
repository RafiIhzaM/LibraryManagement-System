"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  BookOpen, Clock, CheckCircle, Loader2, AlertCircle, Star, Receipt,
  RefreshCw, Info, Camera, X, Upload, XCircle, List, Timer
} from "lucide-react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { getMyLoans, submitExtensionRequest, getMyQueue, cancelQueueEntry, cancelPostponedLoan, cancelPendingLoan } from "@/services/loan";
import { getMyFines, formatRupiah } from "@/services/fine";
import { getMyReview } from "@/services/review";
import { getFullImageUrl } from "@/services/base";
import ReviewModal from "@/components/ReviewModal";
import { FineItem, LoanItem, ExtensionRequestItem, QueueItem } from "@/types";

interface ReviewModalState {
  bookId: number;
  bookTitle: string;
}

interface ExtendModalState {
  loanId: number;
  bookTitle: string;
  attemptNumber: number;
}

const MAX_EXTENSIONS = 2;

export default function MyBooksPage() {
  const [loans, setLoans] = useState<LoanItem[]>([]);
  const [fines, setFines] = useState<FineItem[]>([]);
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [reviewedBookIds, setReviewedBookIds] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState<ReviewModalState | null>(null);
  const [extendModal, setExtendModal] = useState<ExtendModalState | null>(null);

  const [activeTab, setActiveTab] = useState<"Active" | "Pending" | "Returned" | "Fines" | "Queue">("Active");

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

  const fetchAll = async () => {
    const [loansData, finesData, queueData] = await Promise.all([getMyLoans(), getMyFines(), getMyQueue().catch(() => [])]);
    setLoans(loansData);
    setFines(finesData);
    setQueueItems(queueData);
    await refreshReviewedBooks(loansData);
  };

  useEffect(() => {
    (async () => {
      try { await fetchAll(); } catch { /* silent */ }
      finally { setIsLoading(false); }
    })();
  }, []);

  const filteredLoans = loans.filter((loan) => loan.status === activeTab);
  const postponedLoans = loans.filter((loan) => loan.status === "Postponed");
  const unpaidCount = fines.filter((f) => f.status === "Unpaid").length;
  const queueCount = queueItems.length + postponedLoans.length;

  const confirmDialog = async (title: string, text: string, confirmText = "Ya, Lanjutkan") => {
    const result = await Swal.fire({
      title,
      text,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: "Tidak",
      background: "#111111",
      color: "#fff",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#3f3f46",
    });
    return result.isConfirmed;
  };

  const handleCancelQueue = async (queueId: number) => {
    if (!(await confirmDialog("Keluar dari Antrian?", "Tindakan ini tidak dapat dibatalkan. Anda perlu masuk antrian lagi jika ingin meminjam buku ini.", "Ya, Keluar"))) return;
    try { await cancelQueueEntry(queueId); toast.success("Berhasil keluar dari antrian."); await fetchAll(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal keluar dari antrian."); }
  };

  const handleCancelPostponed = async (loanId: number) => {
    if (!(await confirmDialog("Batalkan Permintaan?", "Permintaan peminjaman yang ditunda akan dibatalkan. Anda perlu mengajukan ulang jika ingin meminjam lagi.", "Ya, Batalkan"))) return;
    try { await cancelPostponedLoan(loanId); toast.success("Permintaan peminjaman dibatalkan."); await fetchAll(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal membatalkan."); }
  };

  const handleCancelPending = async (loanId: number) => {
    if (!(await confirmDialog("Batalkan Peminjaman?", "Stok buku akan dikembalikan dan Anda perlu mengajukan ulang jika ingin meminjam lagi.", "Ya, Batalkan"))) return;
    try { await cancelPendingLoan(loanId); toast.success("Peminjaman berhasil dibatalkan."); await fetchAll(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal membatalkan peminjaman."); }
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
    <div className="p-6 md:p-10 max-w-6xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-serif font-bold text-white mb-2">Buku Saya</h1>
        <p className="text-zinc-400 text-sm">Pantau status peminjaman dan riwayat bacaan Anda di sini.</p>
      </div>

      {/* TABS */}
      <div className="flex gap-2 border-b border-zinc-800 mb-8 overflow-x-auto whitespace-nowrap pb-px custom-scrollbar">
        <button onClick={() => setActiveTab("Active")} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Active" ? "border-[#C89B7B] text-[#C89B7B]" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
          <BookOpen size={16} /> Sedang Dipinjam
        </button>
        <button onClick={() => setActiveTab("Pending")} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Pending" ? "border-yellow-500 text-yellow-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
          <Clock size={16} /> Menunggu Pengambilan
        </button>
        <button onClick={() => setActiveTab("Returned")} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Returned" ? "border-green-500 text-green-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
          <CheckCircle size={16} /> Riwayat Selesai
        </button>
        <button onClick={() => setActiveTab("Fines")} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Fines" ? "border-red-500 text-red-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
          <Receipt size={16} /> Tagihan Denda
          {unpaidCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full ml-1">{unpaidCount}</span>
          )}
        </button>
        <button onClick={() => setActiveTab("Queue")} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Queue" ? "border-amber-500 text-amber-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
          <List size={16} /> Antrian Pinjam
          {queueCount > 0 && (
            <span className="bg-amber-500 text-black text-[10px] px-2 py-0.5 rounded-full ml-1 font-bold">{queueCount}</span>
          )}
        </button>
      </div>

      {/* QUEUE TAB */}
      {activeTab === "Queue" ? (
        queueItems.length === 0 && postponedLoans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
            <List size={48} className="text-zinc-600 mb-4" />
            <h3 className="text-white font-bold text-lg mb-1">Tidak ada antrian</h3>
            <p className="text-zinc-500 text-sm">Anda belum masuk antrian untuk buku manapun.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="bg-[#161616] border border-amber-500/30 rounded-2xl p-5 flex gap-4 items-start">
              <div className="shrink-0 w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <Info size={18} className="text-amber-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm mb-1">Tentang Sistem Antrian</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Ketika buku tidak tersedia, Anda dapat masuk antrian <span className="text-amber-400 font-medium">tanpa batas waktu</span>. Saat buku dikembalikan, sistem akan otomatis memproses antrian urutan teratas, mengirim email notifikasi, dan memberi Anda <span className="text-amber-400 font-medium">7 hari untuk mengambil buku</span> ke perpustakaan. Anda dapat <span className="text-amber-400 font-medium">keluar dari antrian</span> kapan saja.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {postponedLoans.map((loan) => (
                <PostponedCard key={`p-${loan.loanId}`} loan={loan} onCancel={() => handleCancelPostponed(loan.loanId)} />
              ))}
              {queueItems.map((item) => (
                <QueueCard key={item.id} item={item} onCancel={() => handleCancelQueue(item.id)} />
              ))}
            </div>
          </div>
        )

      /* FINES TAB */
      ) : activeTab === "Fines" ? (
        fines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
            <CheckCircle size={48} className="text-green-500/50 mb-4" />
            <h3 className="text-white font-bold text-lg mb-1">Tidak ada tagihan denda</h3>
            <p className="text-zinc-500 text-sm">Selamat! Anda tidak memiliki denda keterlambatan.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {fines.map((fine) => (
              <div key={fine.id} className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex items-center justify-between hover:border-zinc-600 transition">
                <div className="flex flex-col gap-1">
                  <h3 className="text-white font-bold text-base">{fine.bookTitle}</h3>
                  <p className="text-zinc-400 text-xs">Dibuat: {new Date(fine.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                  {fine.paidAt && (
                    <p className="text-green-400/70 text-xs">Lunas: {new Date(fine.paidAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0 ml-4">
                  <span className="text-lg font-bold text-white">{formatRupiah(fine.amount)}</span>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${fine.status === "Paid" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                    {fine.status === "Paid" ? "Lunas" : "Belum Lunas"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* LOAN TABS */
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
                  <h3 className="text-white font-semibold text-sm mb-1">Cara Mengembalikan & Perpanjangan</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Durasi peminjaman <span className="text-[#C89B7B] font-medium">3 minggu</span>. Anda dapat memperpanjang maksimal <span className="text-[#C89B7B] font-medium">2x masing-masing 1 minggu</span> dengan mengunggah foto bukti fisik buku untuk diverifikasi admin. Pengembalian dilakukan langsung di <span className="text-[#C89B7B] font-medium">Titik Pandang</span>. Keterlambatan dikenakan denda Rp 1.000/hari.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "Pending" && (
              <div className="mb-6 bg-[#161616] border border-yellow-500/30 rounded-2xl p-5 flex gap-4 items-start">
                <div className="shrink-0 w-10 h-10 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center">
                  <Info size={18} className="text-yellow-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold text-sm mb-1">Ambil Buku di Perpustakaan</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Silakan datang ke <span className="text-yellow-400 font-medium">Titik Pandang</span> dalam <span className="text-yellow-400 font-medium">7 hari</span> untuk mengambil buku. Admin akan memverifikasi dan menyerahkan buku fisik. Jika buku tidak diambil dalam batas waktu, permintaan akan dibatalkan otomatis dan akun Anda terkena <span className="text-red-400 font-medium">penalti 3 hari</span> (tidak bisa pinjam/antri buku lain).
                  </p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredLoans.map((loan) => (
                <LoanCard
                  key={loan.loanId}
                  loan={loan}
                  activeTab={activeTab}
                  reviewedBookIds={reviewedBookIds}
                  onOpenExtend={(attemptNumber) => setExtendModal({ loanId: loan.loanId, bookTitle: loan.bookTitle, attemptNumber })}
                  onOpenReview={() => setReviewModal({ bookId: loan.bookId, bookTitle: loan.bookTitle })}
                  onCancelPending={() => handleCancelPending(loan.loanId)}
                />
              ))}
            </div>
          </>
        )
      )}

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

      {extendModal && (
        <ExtensionUploadModal
          loanId={extendModal.loanId}
          bookTitle={extendModal.bookTitle}
          attemptNumber={extendModal.attemptNumber}
          onClose={() => setExtendModal(null)}
          onSuccess={async () => {
            setExtendModal(null);
            try { await fetchAll(); } catch { /* silent */ }
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   QueueCard
============================================================ */
function QueueCard({ item, onCancel }: { item: QueueItem; onCancel: () => void }) {
  const estimatedDate = new Date(Date.now() + item.estimatedWaitDays * 24 * 60 * 60 * 1000);

  return (
    <div className="bg-[#111111] border border-amber-500/20 rounded-2xl p-5 flex gap-4 hover:border-amber-500/40 transition group">
      <div className="w-20 h-28 shrink-0 relative rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
        <Image
          src={getFullImageUrl(item.bookCoverUrl) || "/images/booknotfound.jpg"}
          alt={item.bookTitle}
          fill
          className="object-cover group-hover:scale-105 transition duration-500"
          unoptimized
        />
      </div>

      <div className="flex flex-col flex-1 min-w-0 py-1 gap-2">
        <h3 className="text-white font-bold text-sm line-clamp-2 leading-tight">{item.bookTitle}</h3>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold px-2.5 py-1 rounded-full">
            Posisi #{item.position}
          </span>
          {item.isPriority && (
            <span className="bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wider">
              Prioritas
            </span>
          )}
          <span className="text-zinc-500 text-[10px]">dari {item.queueCount} antrian</span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Timer size={11} className="text-amber-500/70" />
            <span>Estimasi tersedia <span className="text-amber-300 font-medium">±{item.estimatedWaitDays} hari</span></span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Clock size={11} />
            <span>Sekitar {estimatedDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
          </div>
          <p className="text-[10px] text-zinc-600 mt-1 italic leading-snug">
            Anda akan otomatis dapat email + masuk daftar pengambilan saat buku tersedia
          </p>
        </div>

        <button
          onClick={onCancel}
          className="mt-1 self-start flex items-center gap-1 bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-[11px] font-semibold px-3 py-1.5 rounded-full transition"
        >
          <XCircle size={11} /> Keluar dari Antrian
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   PostponedCard — loan yang ditunda admin
============================================================ */
function PostponedCard({ loan, onCancel }: { loan: LoanItem; onCancel: () => void }) {
  const postponedUntil = loan.postponedUntil ? new Date(loan.postponedUntil) : null;
  const daysLeft = postponedUntil ? Math.max(0, Math.ceil((postponedUntil.getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  return (
    <div className="bg-[#111111] border border-orange-500/30 rounded-2xl p-5 flex gap-4 hover:border-orange-500/50 transition group">
      <div className="w-20 h-28 shrink-0 relative rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
        <Image
          src={getFullImageUrl(loan.bookCoverUrl) || "/images/booknotfound.jpg"}
          alt={loan.bookTitle}
          fill
          className="object-cover group-hover:scale-105 transition duration-500"
          unoptimized
        />
      </div>

      <div className="flex flex-col flex-1 min-w-0 py-1 gap-2">
        <h3 className="text-white font-bold text-sm line-clamp-2 leading-tight">{loan.bookTitle}</h3>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-orange-500/15 border border-orange-500/30 text-orange-400 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
            Ditunda Admin
          </span>
          <span className="text-zinc-500 text-[10px]">~{daysLeft} hari lagi</span>
        </div>

        {loan.postponedReason && (
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-2.5">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mb-0.5">Alasan dari Admin</p>
            <p className="text-xs text-zinc-300 italic leading-snug">&quot;{loan.postponedReason}&quot;</p>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Clock size={11} className="text-orange-400/70" />
          <span>Otomatis lanjut: <span className="text-orange-300 font-medium">{postponedUntil ? postponedUntil.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"}</span></span>
        </div>
        <p className="text-[10px] text-zinc-600 mt-0.5 italic leading-snug">
          Setelah waktu habis, peminjaman lanjut otomatis ke status Menunggu Pengambilan (7 hari pickup)
        </p>

        <button
          onClick={onCancel}
          className="mt-1 self-start flex items-center gap-1 bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-[11px] font-semibold px-3 py-1.5 rounded-full transition"
        >
          <XCircle size={11} /> Batalkan Permintaan
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   LoanCard
============================================================ */
function LoanCard({
  loan,
  activeTab,
  reviewedBookIds,
  onOpenExtend,
  onOpenReview,
  onCancelPending,
}: {
  loan: LoanItem;
  activeTab: string;
  reviewedBookIds: Set<number>;
  onOpenExtend: (attemptNumber: number) => void;
  onOpenReview: () => void;
  onCancelPending: () => void;
}) {
  const requests = loan.extensionRequests ?? [];
  const pending = requests.find((r) => r.status === "Pending");
  const lastRejected = requests.find((r) => r.status === "Rejected" && r.rejectionReason && r.rejectionReason !== "Dibatalkan otomatis karena buku telah dikembalikan.");
  const approvedCount = loan.extensionCount;
  const hasNoDueDate = !loan.dueDate;
  const isOverdue = !pending && !hasNoDueDate && new Date() > new Date(loan.dueDate!);
  const isMaxed = approvedCount >= MAX_EXTENSIONS;
  const nextAttempt = approvedCount + 1;

  // Customer khusus (no due date) tidak perlu fitur perpanjangan
  const canRequestExtension = activeTab === "Active" && !pending && !isOverdue && !isMaxed && !hasNoDueDate;

  // Pickup countdown for Pending tab (7 hari dari BorrowDate)
  const pickupDeadline = new Date(new Date(loan.borrowDate).getTime() + 7 * 24 * 60 * 60 * 1000);
  const pickupDaysLeft = Math.max(0, Math.ceil((pickupDeadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4 hover:border-zinc-600 transition group">
      <div className="flex gap-5">
        <div className="w-24 h-36 shrink-0 relative rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
          <Image
            src={getFullImageUrl(loan.bookCoverUrl) || "/images/booknotfound.jpg"}
            alt={loan.bookTitle}
            fill
            className="object-cover group-hover:scale-105 transition duration-500"
          />
        </div>

        <div className="flex flex-col flex-1 min-w-0 py-1">
          <h3 className="text-white font-bold text-base line-clamp-2 mb-2 leading-tight">{loan.bookTitle}</h3>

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
                <span className={`text-xs font-bold ${hasNoDueDate ? "text-amber-400" : pending ? "text-yellow-400" : "text-red-400"}`}>
                  {hasNoDueDate ? (
                    <span className="flex items-center gap-1">Tanpa Batas Waktu <span className="text-[10px] font-normal text-amber-500/80">(khusus)</span></span>
                  ) : (
                    <>
                      {new Date(loan.dueDate!).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      {pending && <span className="text-[10px] font-normal text-yellow-500/80 ml-1">(ditahan)</span>}
                    </>
                  )}
                </span>
              </div>
            )}

            {activeTab === "Pending" && (
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-yellow-400/80 font-semibold">Ambil Sebelum</span>
                <span className={`text-xs font-bold ${pickupDaysLeft <= 2 ? "text-red-400" : "text-yellow-400"}`}>
                  {pickupDeadline.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  <span className="text-[10px] font-normal ml-1">
                    ({pickupDaysLeft} hari lagi)
                  </span>
                </span>
              </div>
            )}

            {activeTab === "Active" && (
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Perpanjangan</span>
                <span className="text-xs text-zinc-300">{approvedCount} dari {MAX_EXTENSIONS} kali</span>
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

          {activeTab === "Active" && (
            <button
              onClick={() => onOpenExtend(nextAttempt)}
              disabled={!canRequestExtension}
              title={
                pending ? "Permintaan perpanjangan sedang menunggu verifikasi admin"
                  : isMaxed ? "Batas perpanjangan sudah habis"
                  : isOverdue ? "Tidak bisa diperpanjang setelah tenggat waktu"
                  : "Ajukan perpanjangan 7 hari"
              }
              className={`mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                canRequestExtension
                  ? "border-blue-500/40 text-blue-400 hover:bg-blue-500/10"
                  : "border-zinc-700 text-zinc-600 cursor-not-allowed"
              }`}
            >
              {pending ? (
                <><Clock size={12} /> Menunggu Verifikasi</>
              ) : isMaxed ? (
                <><XCircle size={12} /> Perpanjangan Habis</>
              ) : isOverdue ? (
                <><AlertCircle size={12} /> Sudah Lewat Tenggat</>
              ) : (
                <><RefreshCw size={12} /> Ajukan Perpanjangan</>
              )}
            </button>
          )}

          {activeTab === "Returned" && (
            <button
              onClick={onOpenReview}
              className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C89B7B]/40 text-[#C89B7B] text-xs font-semibold hover:bg-[#C89B7B]/10 transition-colors"
            >
              <Star size={12} />
              {reviewedBookIds.has(loan.bookId) ? "Edit Ulasan" : "Berikan Ulasan"}
            </button>
          )}

          {activeTab === "Pending" && (
            <button
              onClick={onCancelPending}
              className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-red-500/40 text-red-400 text-xs font-semibold hover:bg-red-500/10 transition-colors"
            >
              <XCircle size={12} /> Batalkan Peminjaman
            </button>
          )}
        </div>
      </div>

      {/* Extension Request History (inline) */}
      {activeTab === "Active" && requests.length > 0 && (
        <div className="border-t border-zinc-800 pt-3 mt-1">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">Riwayat Perpanjangan</p>
          <div className="space-y-2">
            {requests.slice(0, 3).map((req, idx) => (
              <ExtensionRow key={req.id} req={req} index={requests.length - idx} isLastRejected={req === lastRejected} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ExtensionRow
============================================================ */
function ExtensionRow({ req, index, isLastRejected }: { req: ExtensionRequestItem; index: number; isLastRejected: boolean }) {
  const date = new Date(req.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  if (req.status === "Pending") {
    return (
      <div className="flex items-start gap-2.5 bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-2.5">
        <div className="relative w-10 h-10 rounded shrink-0 overflow-hidden border border-yellow-500/30">
          <Image src={getFullImageUrl(req.photoUrl)} alt="Bukti foto" fill className="object-cover" unoptimized />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-yellow-400 flex items-center gap-1.5">
            <Clock size={11} /> Perpanjangan #{index} · Diverifikasi
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">Diajukan {date}. Menunggu admin memeriksa foto bukti.</p>
        </div>
      </div>
    );
  }

  if (req.status === "Approved") {
    return (
      <div className="flex items-center gap-2 text-xs text-zinc-300">
        <CheckCircle size={12} className="text-green-500 shrink-0" />
        <span>
          Perpanjangan #{index}: <span className="text-green-400 font-medium">Disetujui</span> · {date}
        </span>
      </div>
    );
  }

  // Rejected
  if (isLastRejected) {
    return (
      <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-2.5">
        <p className="text-xs font-semibold text-red-400 flex items-center gap-1.5">
          <XCircle size={11} /> Perpanjangan #{index} · Ditolak
        </p>
        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed italic">"{req.rejectionReason}"</p>
        <p className="text-[10px] text-zinc-600 mt-1">Anda dapat mengajukan ulang dengan foto yang lebih jelas.</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs text-zinc-500">
      <XCircle size={12} className="text-red-500/70 shrink-0" />
      <span>Perpanjangan #{index}: Ditolak · {date}</span>
    </div>
  );
}

/* ============================================================
   ExtensionUploadModal
============================================================ */
function ExtensionUploadModal({
  loanId,
  bookTitle,
  attemptNumber,
  onClose,
  onSuccess,
}: {
  loanId: number;
  bookTitle: string;
  attemptNumber: number;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (f: File) => {
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5MB.");
      return;
    }
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type)) {
      toast.error("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error("Pilih foto bukti terlebih dahulu.");
      return;
    }
    setIsSubmitting(true);
    try {
      await submitExtensionRequest(loanId, file);
      toast.success("Permintaan perpanjangan berhasil dikirim! Menunggu verifikasi admin.");
      onSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengirim permintaan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base">Ajukan Perpanjangan #{attemptNumber}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white p-1"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Buku</p>
            <p className="text-sm text-zinc-200 font-medium mt-0.5">{bookTitle}</p>
          </div>

          <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
            <p className="text-xs text-blue-300 leading-relaxed">
              <strong>Syarat:</strong> Unggah foto fisik buku yang sedang Anda pinjam. Pastikan foto jelas, terang, dan judul buku terlihat. Admin akan memverifikasi sebelum perpanjangan disetujui (+7 hari).
            </p>
          </div>

          {/* File picker */}
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => e.target.files?.[0] && handleSelect(e.target.files[0])}
              className="hidden"
            />

            {preview ? (
              <div className="relative rounded-xl overflow-hidden border border-zinc-700 bg-zinc-900 aspect-video">
                <Image src={preview} alt="Pratinjau" fill className="object-contain" unoptimized />
                <button
                  onClick={() => { setFile(null); setPreview(null); if (inputRef.current) inputRef.current.value = ""; }}
                  className="absolute top-2 right-2 w-8 h-8 bg-black/70 text-white rounded-full flex items-center justify-center hover:bg-red-500"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => inputRef.current?.click()}
                className="w-full border-2 border-dashed border-zinc-700 hover:border-[#C89B7B] rounded-xl p-8 flex flex-col items-center justify-center gap-2 text-zinc-500 hover:text-[#C89B7B] transition"
              >
                <Camera size={28} />
                <p className="text-sm font-medium">Klik untuk pilih foto</p>
                <p className="text-[10px] text-zinc-600">JPG / PNG / WEBP · Maks 5MB</p>
              </button>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={!file || isSubmitting}
              className="flex-1 py-2.5 text-sm font-semibold bg-[#C89B7B] text-black rounded-xl hover:bg-white transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Mengirim...</> : <><Upload size={14} /> Kirim</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
