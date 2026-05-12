"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle, XCircle, Clock, Loader2, BookOpen,
  ArrowDownToLine, AlertCircle, Mail, Phone, Receipt, AlertTriangle,
  Search, ChevronLeft, ChevronRight,
} from "lucide-react";
import { getAllLoans, approveLoan, rejectLoan, markAsReturned } from "@/services/loan";
import { getAllFines, markFineAsPaid, formatRupiah } from "@/services/fine";
import { FineItem } from "@/types";
import toast from "react-hot-toast";

export default function AdminPeminjamanPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [fines, setFines] = useState<FineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"Pending" | "Active" | "Returned" | "Fines">("Pending");
  const [fineFilter, setFineFilter] = useState<"" | "Unpaid" | "Paid">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const PAGE_SIZE = 10;

  const fetchLoans = async () => {
    try {
      const data = await getAllLoans();
      setLoans(data);
    } catch {
      toast.error("Gagal memuat data peminjaman.");
    }
  };

  const fetchFines = async () => {
    try {
      const data = await getAllFines(fineFilter || undefined);
      setFines(data);
    } catch {
      toast.error("Gagal memuat data denda.");
    }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchLoans(), fetchFines()]);
      setIsLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (activeTab === "Fines") fetchFines();
  }, [fineFilter]);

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
      fetchFines();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memproses pengembalian.");
    }
  };

  const handleMarkPaid = async (fineId: number) => {
    if (!window.confirm("Tandai denda ini sebagai lunas?")) return;
    try {
      await markFineAsPaid(fineId);
      toast.success("Denda berhasil ditandai lunas!");
      fetchFines();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui denda.");
    }
  };

  const getDaysOverdue = (dueDateStr: string): number => {
    const diff = Date.now() - new Date(dueDateStr).getTime();
    return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
  };

  const filteredLoans = loans.filter((l) => {
    if (activeTab === "Returned") return l.status === "Returned" || l.status === "Rejected";
    return l.status === activeTab;
  });

  const loanQuery = search.toLowerCase();
  const searchedLoans = filteredLoans.filter((l) =>
    l.userName?.toLowerCase().includes(loanQuery) ||
    l.bookTitle?.toLowerCase().includes(loanQuery)
  );
  const loanTotalPages = Math.max(1, Math.ceil(searchedLoans.length / PAGE_SIZE));
  const paginatedLoans = searchedLoans.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const searchedFines = fines.filter((f) =>
    f.userName?.toLowerCase().includes(loanQuery) ||
    f.bookTitle?.toLowerCase().includes(loanQuery)
  );
  const fineTotalPages = Math.max(1, Math.ceil(searchedFines.length / PAGE_SIZE));
  const paginatedFines = searchedFines.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const unpaidFineCount = fines.filter((f) => f.status === "Unpaid").length;

  if (isLoading) return (
    <div className="p-10 flex justify-center min-h-[60vh] items-center">
      <Loader2 className="animate-spin text-[#C89B7B] w-10 h-10" />
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-[#C89B7B] mb-2">Manajemen Peminjaman</h1>
        <p className="text-zinc-400">Kelola persetujuan, pantau buku keluar, dan proses pengembalian.</p>
      </div>

      {/* --- TABS --- */}
      <div className="flex gap-2 border-b border-zinc-800 mb-8 overflow-x-auto whitespace-nowrap pb-px">
        <button
          onClick={() => { setActiveTab("Pending"); setSearch(""); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Pending" ? "border-yellow-500 text-yellow-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <Clock size={16} /> Menunggu Persetujuan
          {loans.filter((l) => l.status === "Pending").length > 0 && (
            <span className="bg-yellow-500 text-black text-[10px] px-2 py-0.5 rounded-full ml-1">
              {loans.filter((l) => l.status === "Pending").length}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab("Active"); setSearch(""); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Active" ? "border-blue-500 text-blue-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <BookOpen size={16} /> Sedang Dipinjam
        </button>
        <button
          onClick={() => { setActiveTab("Returned"); setSearch(""); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Returned" ? "border-green-500 text-green-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <CheckCircle size={16} /> Riwayat Selesai
        </button>
        <button
          onClick={() => { setActiveTab("Fines"); setSearch(""); setPage(1); }}
          className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${activeTab === "Fines" ? "border-red-500 text-red-500" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
        >
          <Receipt size={16} /> Manajemen Denda
          {unpaidFineCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full ml-1">
              {unpaidFineCount}
            </span>
          )}
        </button>
      </div>

      {/* --- SEARCH BOX --- */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
        <input
          type="text"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Cari nama peminjam atau judul buku..."
          className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#C89B7B] outline-none text-sm"
        />
      </div>

      {/* --- FINES TAB --- */}
      {activeTab === "Fines" ? (
        <div>
          {/* Filter Bar */}
          <div className="flex gap-2 mb-6">
            {(["", "Unpaid", "Paid"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFineFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition border ${
                  fineFilter === f
                    ? f === "Unpaid"
                      ? "bg-red-500/20 border-red-500 text-red-400"
                      : f === "Paid"
                      ? "bg-green-500/20 border-green-500 text-green-400"
                      : "bg-zinc-700 border-zinc-600 text-white"
                    : "bg-transparent border-zinc-700 text-zinc-400 hover:border-zinc-500"
                }`}
              >
                {f === "" ? "Semua" : f === "Unpaid" ? "Belum Lunas" : "Lunas"}
              </button>
            ))}
          </div>

          {searchedFines.length === 0 ? (
            <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
              <AlertCircle className="text-zinc-600 mb-4" size={48} />
              <p className="text-white font-bold text-lg mb-1">Tidak ada data denda</p>
              <p className="text-zinc-500 text-sm">{search ? `Tidak ada hasil untuk "${search}".` : "Belum ada denda dengan filter ini."}</p>
            </div>
          ) : (
            <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-zinc-900/80 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="p-4 font-semibold">Peminjam</th>
                    <th className="p-4 font-semibold">Judul Buku</th>
                    <th className="p-4 font-semibold">Jumlah Denda</th>
                    <th className="p-4 font-semibold">Tanggal</th>
                    <th className="p-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {paginatedFines.map((fine) => (
                    <tr key={fine.id} className="hover:bg-zinc-800/30 transition">
                      <td className="p-4">
                        <div className="font-semibold text-white">{fine.userName}</div>
                        <div className="flex flex-col gap-1 mt-1.5">
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                            <Mail size={12} className="text-zinc-500" />
                            <span>{fine.userEmail || "-"}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                            <Phone size={12} className="text-zinc-500" />
                            <span>{fine.userPhone || "Belum diisi"}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-zinc-200 truncate max-w-[220px] font-medium">{fine.bookTitle}</div>
                      </td>
                      <td className="p-4">
                        <span className="text-white font-bold">{formatRupiah(fine.amount)}</span>
                      </td>
                      <td className="p-4 text-xs text-zinc-400">
                        <div>
                          Dibuat:{" "}
                          {new Date(fine.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                        {fine.paidAt && (
                          <div className="text-green-400 mt-0.5">
                            Lunas:{" "}
                            {new Date(fine.paidAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {fine.status === "Unpaid" ? (
                          <button
                            onClick={() => handleMarkPaid(fine.id)}
                            className="flex items-center gap-1.5 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-green-500/20 ml-auto"
                          >
                            <CheckCircle size={14} /> Tandai Lunas
                          </button>
                        ) : (
                          <span className="text-xs text-green-400 font-semibold bg-green-500/10 px-3 py-1.5 rounded-lg">Lunas</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              <div className="p-4 border-t border-zinc-800 flex justify-between items-center flex-wrap gap-2">
                <span className="text-sm text-zinc-400">Halaman {page} dari {fineTotalPages} ({searchedFines.length} data{search && ` ditemukan`})</span>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronLeft size={16} /></button>
                  {[...Array(fineTotalPages)].map((_, i) => {
                    if (fineTotalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
                    return (
                      <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 rounded-lg border ${page === i + 1 ? "bg-[#C89B7B] text-black border-[#C89B7B] font-bold" : "border-zinc-700 hover:bg-zinc-800 text-zinc-300"}`}>{i + 1}</button>
                    );
                  })}
                  <button disabled={page === fineTotalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronRight size={16} /></button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* --- LOAN TABS --- */
        searchedLoans.length === 0 ? (
          <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
            <AlertCircle className="text-zinc-600 mb-4" size={48} />
            <p className="text-white font-bold text-lg mb-1">Tidak ada data</p>
            <p className="text-zinc-500 text-sm">{search ? `Tidak ada hasil untuk "${search}".` : "Belum ada transaksi di kategori ini."}</p>
          </div>
        ) : (
          <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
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
                {paginatedLoans.map((loan) => {
                  const daysOverdue = activeTab === "Active" ? getDaysOverdue(loan.dueDate) : 0;
                  return (
                    <tr key={loan.loanId} className="hover:bg-zinc-800/30 transition">
                      <td className="p-4">
                        <div className="font-semibold text-white">{loan.userName}</div>
                        {activeTab === "Returned" && (
                          <div className="text-xs text-zinc-500 mt-0.5">ID User: {loan.userId}</div>
                        )}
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

                      <td className="p-4">
                        <div className="text-zinc-200 truncate max-w-[250px] font-medium">{loan.bookTitle}</div>
                      </td>

                      <td className="p-4">
                        {activeTab === "Pending" && (
                          <span className="text-yellow-500/90 text-xs font-medium bg-yellow-500/10 px-2.5 py-1 rounded-md">
                            {new Date(loan.borrowDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                        {activeTab === "Active" && (
                          <div className="flex flex-col gap-1.5">
                            <span className="text-red-400/90 text-xs font-bold bg-red-400/10 px-2.5 py-1 rounded-md">
                              {new Date(loan.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                            {daysOverdue > 0 && (
                              <span className="flex items-center gap-1 text-orange-400 text-[11px] font-semibold bg-orange-400/10 px-2.5 py-1 rounded-md w-fit">
                                <AlertTriangle size={11} />
                                Terlambat {daysOverdue} hari
                              </span>
                            )}
                          </div>
                        )}
                        {activeTab === "Returned" && (
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-md ${loan.status === "Rejected" ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}`}>
                            {loan.status === "Rejected"
                              ? "Ditolak"
                              : loan.returnDate
                              ? new Date(loan.returnDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                              : "Menunggu Sinkronisasi"}
                          </span>
                        )}
                      </td>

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
                  );
                })}
              </tbody>
            </table>
            </div>
            <div className="p-4 border-t border-zinc-800 flex justify-between items-center flex-wrap gap-2">
              <span className="text-sm text-zinc-400">Halaman {page} dari {loanTotalPages} ({searchedLoans.length} data{search && ` ditemukan`})</span>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronLeft size={16} /></button>
                {[...Array(loanTotalPages)].map((_, i) => {
                  if (loanTotalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
                  return (
                    <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 rounded-lg border ${page === i + 1 ? "bg-[#C89B7B] text-black border-[#C89B7B] font-bold" : "border-zinc-700 hover:bg-zinc-800 text-zinc-300"}`}>{i + 1}</button>
                  );
                })}
                <button disabled={page === loanTotalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronRight size={16} /></button>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
