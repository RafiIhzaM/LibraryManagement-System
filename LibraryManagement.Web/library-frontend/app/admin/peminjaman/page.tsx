"use client";

import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Clock, Loader2, BookOpen, ArrowDownToLine, AlertCircle, Mail, Phone } from "lucide-react";
import { getAllLoans, approveLoan, rejectLoan, markAsReturned } from "@/services/loan";
import toast from "react-hot-toast";

export default function AdminPeminjamanPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"Pending" | "Active" | "Returned">("Pending");

  const fetchLoans = async () => {
    try {
      const data = await getAllLoans();
      setLoans(data);
    } catch (error) {
      toast.error("Gagal memuat data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  // --- ACTIONS ---
  const handleApprove = async (id: number) => {
    try {
      await approveLoan(id);
      toast.success("Peminjaman disetujui!");
      fetchLoans();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyetujui.");
    }
  };

  const handleReject = async (id: number) => {
    if (!window.confirm("Yakin ingin menolak pinjaman ini? Stok akan dikembalikan.")) return;
    try {
      await rejectLoan(id);
      toast.success("Peminjaman ditolak.");
      fetchLoans();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menolak.");
    }
  };

  const handleReturn = async (id: number) => {
    if (!window.confirm("Konfirmasi: Pelanggan sudah mengembalikan buku fisik ini?")) return;
    try {
      await markAsReturned(id);
      toast.success("Buku berhasil dikembalikan!");
      fetchLoans();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memproses pengembalian.");
    }
  };

  // --- FILTERING ---
  const filteredLoans = loans.filter((l) => {
    if (activeTab === "Returned") return l.status === "Returned" || l.status === "Rejected";
    return l.status === activeTab;
  });

  if (isLoading) return <div className="p-10 flex justify-center min-h-[60vh] items-center"><Loader2 className="animate-spin text-[#C89B7B] w-10 h-10" /></div>;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-[#C89B7B] mb-2">Manajemen Peminjaman</h1>
        <p className="text-zinc-400">Kelola persetujuan, pantau buku keluar, dan proses pengembalian.</p>
      </div>

      {/* --- TABS --- */}
      <div className="flex gap-2 border-b border-zinc-800 mb-8 overflow-x-auto whitespace-nowrap pb-px">
        <button 
          onClick={() => setActiveTab("Pending")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Pending" ? "border-yellow-500 text-yellow-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <Clock size={16} /> Menunggu Persetujuan
          {loans.filter(l => l.status === "Pending").length > 0 && (
            <span className="bg-yellow-500 text-black text-[10px] px-2 py-0.5 rounded-full ml-1">
              {loans.filter(l => l.status === "Pending").length}
            </span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab("Active")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Active" ? "border-blue-500 text-blue-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <BookOpen size={16} /> Sedang Dipinjam
        </button>
        <button 
          onClick={() => setActiveTab("Returned")}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Returned" ? "border-green-500 text-green-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <CheckCircle size={16} /> Riwayat Selesai
        </button>
      </div>

      {/* --- TABLE KONTEN --- */}
      {filteredLoans.length === 0 ? (
        <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
          <AlertCircle className="text-zinc-600 mb-4" size={48} />
          <p className="text-white font-bold text-lg mb-1">Tidak ada data</p>
          <p className="text-zinc-500 text-sm">Belum ada transaksi di kategori ini.</p>
        </div>
      ) : (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-x-auto shadow-xl">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-zinc-900/80 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="p-4 font-semibold">Nama Peminjam</th>
                <th className="p-4 font-semibold">Judul Buku</th>
                <th className="p-4 font-semibold">
                  {activeTab === "Pending" ? "Tgl Request" : activeTab === "Active" ? "Tenggat Waktu" : "Tgl Selesai"}
                </th>
                <th className="p-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filteredLoans.map((loan) => (
                <tr key={loan.loanId} className="hover:bg-zinc-800/30 transition">
                  {/* Info Peminjam */}
                  <td className="p-4">
                    <div className="font-semibold text-white">{loan.userName}</div>
                    
                    {/* Menampilkan ID User jika di tab Riwayat Selesai */}
                    {activeTab === "Returned" && (
                      <div className="text-xs text-zinc-500 mt-0.5">ID User: {loan.userId}</div>
                    )}

                    {/* Menampilkan Email & HP jika di tab Pending atau Active */}
                    {activeTab !== "Returned" && (
                      <div className="flex flex-col gap-1 mt-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                          <Mail size={12} className="text-zinc-500" />
                          <span>{loan.userEmail || "-"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                          <Phone size={12} className="text-zinc-500" />
                          <span>{loan.userPhone || "Belum diisi"}</span>
                        </div>
                      </div>
                    )}
                  </td>
                  
                  {/* Info Buku */}
                  <td className="p-4">
                    <div className="text-zinc-200 truncate max-w-[250px] font-medium">{loan.bookTitle}</div>
                  </td>
                  
                  {/* Info Waktu */}
                  <td className="p-4">
                    {activeTab === "Pending" && (
                      <span className="text-yellow-500/90 text-xs font-medium bg-yellow-500/10 px-2.5 py-1 rounded-md">
                        {new Date(loan.borrowDate).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                    {activeTab === "Active" && (
                      <span className="text-red-400/90 text-xs font-bold bg-red-400/10 px-2.5 py-1 rounded-md">
                        {new Date(loan.dueDate).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                    {activeTab === "Returned" && (
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-md ${loan.status === 'Rejected' ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                        {loan.status === 'Rejected' 
                          ? 'Ditolak' 
                          // Berikan fallback jika returnDate masih null
                          : loan.returnDate 
                              ? new Date(loan.returnDate).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })
                              : 'Menunggu Sinkronisasi'
                        }
                      </span>
                    )}
                  </td>

                  {/* Info Aksi */}
                  <td className="p-4 flex items-center justify-end gap-2">
                    {activeTab === "Pending" && (
                      <>
                        <button onClick={() => handleApprove(loan.loanId)} className="flex items-center gap-1.5 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-green-500/20">
                          <CheckCircle size={14} /> Setujui
                        </button>
                        <button onClick={() => handleReject(loan.loanId)} className="flex items-center gap-1.5 bg-zinc-900 text-zinc-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-zinc-700">
                          <XCircle size={14} /> Tolak
                        </button>
                      </>
                    )}
                    
                    {activeTab === "Active" && (
                      <button onClick={() => handleReturn(loan.loanId)} className="flex items-center gap-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-blue-500/20">
                        <ArrowDownToLine size={14} /> Tandai Dikembalikan
                      </button>
                    )}

                    {activeTab === "Returned" && (
                       <span className="text-xs text-zinc-500 italic">Selesai</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}