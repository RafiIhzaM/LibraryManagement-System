"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { BookOpen, Clock, CheckCircle, Loader2, AlertCircle, Star } from "lucide-react";
import { getMyLoans } from "@/services/loan";
import { API_BASE_URL } from "@/services/base";
import ReviewModal from "@/components/ReviewModal";

interface ReviewModal {
  bookId: number;
  bookTitle: string;
}

export default function MyBooksPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState<ReviewModal | null>(null);

  // State untuk Tab yang aktif: 'Active', 'Pending', atau 'Returned'
  const [activeTab, setActiveTab] = useState<"Active" | "Pending" | "Returned">("Active");

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const data = await getMyLoans();
        setLoans(data);
      } catch {
        // error handled silently
      } finally {
        setIsLoading(false);
      }
    };
    fetchLoans();
  }, []);

  // Memfilter data berdasarkan tab yang dipilih
  const filteredLoans = loans.filter((loan) => loan.status === activeTab);

  const getFullImageUrl = (urlPath: string) => {
    if (!urlPath) return "/images/booknotfound.jpg";
    if (urlPath.startsWith("http")) return urlPath;
    return `${API_BASE_URL}${urlPath}`;
  };

  const accentColor = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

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
      </div>

      {/* --- LIST KONTEN BUKU --- */}
      {filteredLoans.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-[#111111] rounded-2xl border border-zinc-800">
          <AlertCircle size={48} className="text-zinc-600 mb-4" />
          <h3 className="text-white font-bold text-lg mb-1">Tidak ada buku di sini</h3>
          <p className="text-zinc-500 text-sm">Anda belum memiliki buku dengan status ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLoans.map((loan) => (
            <div key={loan.loanId} className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex gap-5 hover:border-zinc-600 transition group">
              
              {/* Gambar Buku */}
              <div className="w-24 h-36 shrink-0 relative rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
                <Image 
                  src={getFullImageUrl(loan.bookCoverUrl)} 
                  alt={loan.bookTitle} 
                  fill 
                  className="object-cover group-hover:scale-105 transition duration-500" 
                />
              </div>

              {/* Info Detail */}
              <div className="flex flex-col flex-1 min-w-0 py-1">
                <h3 className="text-white font-bold text-base line-clamp-2 mb-2 leading-tight">
                  {loan.bookTitle}
                </h3>
                
                <div className="space-y-1.5 mt-auto">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Tgl Pinjam</span>
                    <span className="text-xs text-zinc-300">{new Date(loan.borrowDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                  
                  {activeTab === "Active" && (
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-red-400/80 font-semibold">Tenggat Waktu</span>
                      <span className="text-xs font-bold text-red-400">{new Date(loan.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                  )}

                  {activeTab === "Returned" && (
                     <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-green-500/80 font-semibold">Dikembalikan</span>
                      <span className="text-xs font-bold text-green-500">{new Date(loan.returnDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                  )}
                </div>

                {activeTab === "Returned" && (
                  <button
                    onClick={() => setReviewModal({ bookId: loan.bookId, bookTitle: loan.bookTitle })}
                    className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C89B7B]/40 text-[#C89B7B] text-xs font-semibold hover:bg-[#C89B7B]/10 transition-colors"
                  >
                    <Star size={12} />
                    Berikan Ulasan
                  </button>
                )}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <ReviewModal
          bookId={reviewModal.bookId}
          bookTitle={reviewModal.bookTitle}
          onClose={() => setReviewModal(null)}
          onSuccess={() => setReviewModal(null)}
        />
      )}
    </div>
  );
}