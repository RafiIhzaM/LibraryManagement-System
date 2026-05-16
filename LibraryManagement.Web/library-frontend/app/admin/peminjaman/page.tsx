"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  CheckCircle, XCircle, Clock, Loader2, BookOpen,
  ArrowDownToLine, AlertCircle, Mail, Phone, Receipt, AlertTriangle,
  Search, ChevronLeft, ChevronRight, RefreshCw, X, PauseCircle, ListOrdered,
} from "lucide-react";
import {
  getLoansPaged, getLoansSummary, approveLoan, rejectLoan, markAsReturned,
  getPendingExtensions, approveExtension, rejectExtension,
  postponeLoan, releasePostponedToQueue,
  getAllQueues, removeQueueByAdmin,
} from "@/services/loan";
import { getAllFines, markFineAsPaid, formatRupiah } from "@/services/fine";
import { getFullImageUrl } from "@/services/base";
import { FineItem, ExtensionRequestItem } from "@/types";
import toast from "react-hot-toast";

type Tab = "Pending" | "Postponed" | "Active" | "Returned" | "Extensions" | "Fines" | "Queue";

type QueueGroup = {
  bookId: number;
  bookTitle: string;
  bookCoverUrl: string;
  queueCount: number;
  entries: Array<{
    id: number;
    position: number;
    userId: number;
    userName: string;
    userEmail: string;
    isPriority: boolean;
    createdAt: string;
  }>;
};

type LoansTab = "Pending" | "Postponed" | "Active" | "Returned";

type SummaryState = {
  pending: number;
  postponed: number;
  active: number;
  returnedHistory: number;
  pendingExtensions: number;
  unpaidFines: number;
  queueUsers: number;
};

const EMPTY_SUMMARY: SummaryState = {
  pending: 0, postponed: 0, active: 0, returnedHistory: 0,
  pendingExtensions: 0, unpaidFines: 0, queueUsers: 0
};

export default function AdminPeminjamanPage() {
  const [pagedLoans, setPagedLoans] = useState<{ items: any[]; totalCount: number; totalPages: number }>({ items: [], totalCount: 0, totalPages: 0 });
  const [summary, setSummary] = useState<SummaryState>(EMPTY_SUMMARY);
  const [isLoadingLoans, setIsLoadingLoans] = useState(false);
  const [fines, setFines] = useState<FineItem[]>([]);
  const [extensions, setExtensions] = useState<ExtensionRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("Pending");
  const [fineFilter, setFineFilter] = useState<"" | "Unpaid" | "Paid">("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [photoModal, setPhotoModal] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<ExtensionRequestItem | null>(null);
  const [rejectLoanModal, setRejectLoanModal] = useState<any | null>(null);
  const [postponeModal, setPostponeModal] = useState<any | null>(null);
  const [queueGroups, setQueueGroups] = useState<QueueGroup[]>([]);
  const [expandedBookId, setExpandedBookId] = useState<number | null>(null);
  const [removeQueueModal, setRemoveQueueModal] = useState<(QueueGroup["entries"][number] & { bookTitle: string }) | null>(null);

  const PAGE_SIZE = 10;

  const isLoanTab = (t: Tab): t is LoansTab =>
    t === "Pending" || t === "Postponed" || t === "Active" || t === "Returned";

  const fetchSummary = async () => {
    try { setSummary(await getLoansSummary()); }
    catch { /* silent */ }
  };

  const fetchLoansForTab = async (tab: LoansTab, p = page, q = debouncedSearch) => {
    setIsLoadingLoans(true);
    try {
      const res = await getLoansPaged(tab, p, PAGE_SIZE, q);
      setPagedLoans({ items: res.items, totalCount: res.totalCount, totalPages: res.totalPages });
    } catch { toast.error("Gagal memuat data peminjaman."); }
    finally { setIsLoadingLoans(false); }
  };

  const refreshCurrentTab = async () => {
    await fetchSummary();
    if (isLoanTab(activeTab)) await fetchLoansForTab(activeTab);
    else if (activeTab === "Extensions") await fetchExtensions();
    else if (activeTab === "Fines") await fetchFines();
    else if (activeTab === "Queue") await fetchQueues();
  };

  const fetchFines = async () => {
    try { setFines(await getAllFines(fineFilter || undefined)); }
    catch { toast.error("Gagal memuat data denda."); }
  };

  const fetchExtensions = async () => {
    try { setExtensions(await getPendingExtensions()); }
    catch { toast.error("Gagal memuat permintaan perpanjangan."); }
  };

  const fetchQueues = async () => {
    try { setQueueGroups(await getAllQueues()); }
    catch { toast.error("Gagal memuat data antrian."); }
  };

  // Initial mount: hanya summary (ringan) — data tab di-fetch oleh useEffect konsolidasi di bawah
  useEffect(() => {
    (async () => {
      await fetchSummary();
      setIsLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Single source-of-truth fetcher: react ke tab + page + search secara konsolidasi
  useEffect(() => {
    if (isLoanTab(activeTab)) {
      fetchLoansForTab(activeTab, page, debouncedSearch);
    } else if (activeTab === "Extensions") {
      fetchExtensions();
    } else if (activeTab === "Queue") {
      fetchQueues();
    }
    // Fines diatur via useEffect [fineFilter] terpisah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, page, debouncedSearch]);

  useEffect(() => {
    if (activeTab === "Fines") fetchFines();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fineFilter]);

  const handleApprove = async (id: number) => {
    try { await approveLoan(id); toast.success("Peminjaman disetujui!"); refreshCurrentTab(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal menyetujui."); }
  };

  const handleReject = (loan: any) => {
    setRejectLoanModal(loan);
  };

  const handlePostpone = (loan: any) => {
    setPostponeModal(loan);
  };

  const handleReleaseToQueue = async (id: number) => {
    if (!window.confirm("Pindahkan ke antrian prioritas? Stok buku dikembalikan, customer akan menjadi antrian pertama saat buku tersedia.")) return;
    try { await releasePostponedToQueue(id); toast.success("Berhasil dipindahkan ke antrian prioritas."); refreshCurrentTab(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal memindahkan."); }
  };

  const handleReturn = async (id: number) => {
    if (!window.confirm("Konfirmasi: Pelanggan sudah mengembalikan buku fisik ini?")) return;
    try { await markAsReturned(id); toast.success("Buku berhasil dikembalikan!"); refreshCurrentTab(); fetchFines(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal memproses pengembalian."); }
  };

  const handleMarkPaid = async (fineId: number) => {
    if (!window.confirm("Tandai denda ini sebagai lunas?")) return;
    try { await markFineAsPaid(fineId); toast.success("Denda berhasil ditandai lunas!"); fetchFines(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal memperbarui denda."); }
  };

  const handleApproveExtension = async (id: number) => {
    if (!window.confirm("Setujui permintaan perpanjangan ini? Tenggat akan diperpanjang 7 hari.")) return;
    try { await approveExtension(id); toast.success("Perpanjangan disetujui!"); fetchExtensions(); refreshCurrentTab(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Gagal menyetujui."); }
  };

  const getDaysOverdue = (dueDateStr: string | null): number => {
    if (!dueDateStr) return 0;
    const diff = Date.now() - new Date(dueDateStr).getTime();
    return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
  };

  // Loans paginated server-side
  const paginatedLoans = pagedLoans.items;
  const loanTotalPages = Math.max(1, pagedLoans.totalPages);

  // Fines & extensions tetap client-side search (data lebih kecil)
  const loanQuery = search.toLowerCase();
  const searchedFines = fines.filter((f) =>
    f.userName?.toLowerCase().includes(loanQuery) ||
    f.bookTitle?.toLowerCase().includes(loanQuery)
  );
  const fineTotalPages = Math.max(1, Math.ceil(searchedFines.length / PAGE_SIZE));
  const paginatedFines = searchedFines.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const searchedExtensions = extensions.filter((e) =>
    e.userName?.toLowerCase().includes(loanQuery) ||
    e.bookTitle?.toLowerCase().includes(loanQuery)
  );

  // Badge counts dari summary (sekali fetch, ringan)
  const unpaidFineCount = summary.unpaidFines;
  const pendingExtCount = summary.pendingExtensions;
  const pendingLoanCount = summary.pending;
  const postponedLoanCount = summary.postponed;
  const totalQueueUsers = summary.queueUsers;

  if (isLoading) return (
    <div className="p-10 flex justify-center min-h-[60vh] items-center">
      <Loader2 className="animate-spin text-[#C89B7B] w-10 h-10" />
    </div>
  );

  const changeTab = (t: Tab) => { setActiveTab(t); setSearch(""); setDebouncedSearch(""); setPage(1); };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-[#C89B7B] mb-2">Manajemen Peminjaman</h1>
        <p className="text-zinc-400">Kelola persetujuan, verifikasi perpanjangan, dan proses pengembalian.</p>
      </div>

      {/* TABS */}
      <div className="flex gap-2 border-b border-zinc-800 mb-8 overflow-x-auto whitespace-nowrap pb-px custom-scrollbar">
        <TabButton active={activeTab === "Pending"} onClick={() => changeTab("Pending")} color="yellow" icon={<Clock size={16} />} label="Menunggu Persetujuan" count={pendingLoanCount} />
        <TabButton active={activeTab === "Postponed"} onClick={() => changeTab("Postponed")} color="orange" icon={<PauseCircle size={16} />} label="Ditunda" count={postponedLoanCount} />
        <TabButton active={activeTab === "Queue"} onClick={() => changeTab("Queue")} color="amber" icon={<ListOrdered size={16} />} label="Antrian" count={totalQueueUsers || undefined} />
        <TabButton active={activeTab === "Active"} onClick={() => changeTab("Active")} color="blue" icon={<BookOpen size={16} />} label="Sedang Dipinjam" />
        <TabButton active={activeTab === "Extensions"} onClick={() => changeTab("Extensions")} color="purple" icon={<RefreshCw size={16} />} label="Perpanjangan" count={pendingExtCount} />
        <TabButton active={activeTab === "Returned"} onClick={() => changeTab("Returned")} color="green" icon={<CheckCircle size={16} />} label="Riwayat Selesai" />
        <TabButton active={activeTab === "Fines"} onClick={() => changeTab("Fines")} color="red" icon={<Receipt size={16} />} label="Manajemen Denda" count={unpaidFineCount} />
      </div>

      {/* SEARCH */}
      {activeTab !== "Extensions" && (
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
      )}

      {/* EXTENSIONS TAB */}
      {activeTab === "Extensions" && (
        <div>
          {searchedExtensions.length === 0 ? (
            <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
              <CheckCircle className="text-green-500/40 mb-4" size={48} />
              <p className="text-white font-bold text-lg mb-1">Tidak ada permintaan perpanjangan</p>
              <p className="text-zinc-500 text-sm">Semua permintaan perpanjangan sudah diverifikasi.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {searchedExtensions.map((ext) => (
                <div key={ext.id} className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex gap-4">
                    {/* Photo */}
                    <button
                      onClick={() => setPhotoModal(getFullImageUrl(ext.photoUrl))}
                      className="relative w-28 h-36 shrink-0 rounded-lg overflow-hidden border border-zinc-700 bg-zinc-900 group"
                    >
                      <Image src={getFullImageUrl(ext.photoUrl)} alt="Bukti fisik" fill className="object-cover group-hover:scale-105 transition" unoptimized />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                        <span className="text-white text-[10px] opacity-0 group-hover:opacity-100 transition bg-black/60 px-2 py-1 rounded">Klik untuk perbesar</span>
                      </div>
                    </button>

                    {/* Info */}
                    <div className="flex-1 min-w-0 flex flex-col">
                      <p className="text-[10px] uppercase tracking-wider text-purple-400 font-semibold">Perpanjangan ke-{(ext.extensionCount ?? 0) + 1}</p>
                      <h3 className="text-white font-bold text-sm line-clamp-2 mt-0.5">{ext.bookTitle}</h3>

                      <div className="mt-2 space-y-1">
                        <p className="text-xs text-zinc-300 font-medium">{ext.userName}</p>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <Mail size={10} className="text-zinc-500" />
                          <span className="truncate">{ext.userEmail || "-"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <Phone size={10} className="text-zinc-500" />
                          <span>{ext.userPhone || "Belum diisi"}</span>
                        </div>
                      </div>

                      <div className="mt-auto pt-2 text-[10px] text-zinc-500">
                        Tenggat saat ini: <span className="text-zinc-300 font-medium">{ext.dueDate && new Date(ext.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                        <br />
                        Diajukan: {new Date(ext.createdAt).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-zinc-800">
                    <button
                      onClick={() => handleApproveExtension(ext.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-green-500/10 text-green-400 hover:bg-green-500 hover:text-white px-3 py-2 rounded-lg transition font-semibold text-xs border border-green-500/20"
                    >
                      <CheckCircle size={14} /> Setujui (+7 hari)
                    </button>
                    <button
                      onClick={() => setRejectModal(ext)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-zinc-900 text-zinc-400 hover:bg-red-500 hover:text-white px-3 py-2 rounded-lg transition font-semibold text-xs border border-zinc-700"
                    >
                      <XCircle size={14} /> Tolak
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUEUE TAB */}
      {activeTab === "Queue" && (
        <div>
          {queueGroups.length === 0 ? (
            <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
              <ListOrdered className="text-zinc-600 mb-4" size={48} />
              <p className="text-white font-bold text-lg mb-1">Tidak ada antrian aktif</p>
              <p className="text-zinc-500 text-sm">Belum ada customer yang menunggu di antrian buku manapun.</p>
            </div>
          ) : (
            <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl divide-y divide-zinc-800/50">
              {queueGroups.map((g) => {
                const expanded = expandedBookId === g.bookId;
                return (
                  <div key={g.bookId}>
                    <button
                      onClick={() => setExpandedBookId(expanded ? null : g.bookId)}
                      className="w-full flex items-center gap-4 p-4 hover:bg-zinc-800/30 transition text-left"
                    >
                      <div className="relative w-12 h-16 shrink-0 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
                        {g.bookCoverUrl ? (
                          <Image src={getFullImageUrl(g.bookCoverUrl)} alt={g.bookTitle} fill className="object-cover" unoptimized />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-700"><BookOpen size={16} /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold truncate">{g.bookTitle}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{g.queueCount} customer di antrian</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold px-3 py-1.5 rounded-full">
                          {g.queueCount} antrian
                        </span>
                        <ChevronRight size={18} className={`text-zinc-500 transition ${expanded ? "rotate-90" : ""}`} />
                      </div>
                    </button>

                    {expanded && (
                      <div className="bg-zinc-900/40 border-t border-zinc-800">
                        <table className="w-full text-left text-sm">
                          <thead className="text-zinc-500 text-xs">
                            <tr>
                              <th className="px-6 py-2 font-semibold w-16">Posisi</th>
                              <th className="px-6 py-2 font-semibold">Nama</th>
                              <th className="px-6 py-2 font-semibold">Email</th>
                              <th className="px-6 py-2 font-semibold w-32">Bergabung</th>
                              <th className="px-6 py-2 font-semibold text-right w-40">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/40">
                            {g.entries.map((e) => (
                              <tr key={e.id} className="hover:bg-zinc-800/20">
                                <td className="px-6 py-3">
                                  <div className="flex items-center gap-2">
                                    <span className="bg-zinc-800 text-zinc-300 text-xs font-bold px-2 py-0.5 rounded">#{e.position}</span>
                                    {e.isPriority && (
                                      <span className="bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded tracking-wider">Prioritas</span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-3 text-white font-medium">{e.userName}</td>
                                <td className="px-6 py-3 text-zinc-400 text-xs">{e.userEmail}</td>
                                <td className="px-6 py-3 text-zinc-500 text-xs">{new Date(e.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                                <td className="px-6 py-3 text-right">
                                  <button
                                    onClick={() => setRemoveQueueModal({ ...e, bookTitle: g.bookTitle })}
                                    className="inline-flex items-center gap-1.5 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/20 transition"
                                  >
                                    <XCircle size={12} /> Keluarkan
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* FINES TAB */}
      {activeTab === "Fines" && (
        <div>
          <div className="flex gap-2 mb-6">
            {(["", "Unpaid", "Paid"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFineFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition border ${
                  fineFilter === f
                    ? f === "Unpaid" ? "bg-red-500/20 border-red-500 text-red-400"
                      : f === "Paid" ? "bg-green-500/20 border-green-500 text-green-400"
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
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400"><Mail size={12} className="text-zinc-500" /><span>{fine.userEmail || "-"}</span></div>
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400"><Phone size={12} className="text-zinc-500" /><span>{fine.userPhone || "Belum diisi"}</span></div>
                        </div>
                      </td>
                      <td className="p-4"><div className="text-zinc-200 truncate max-w-[220px] font-medium">{fine.bookTitle}</div></td>
                      <td className="p-4"><span className="text-white font-bold">{formatRupiah(fine.amount)}</span></td>
                      <td className="p-4 text-xs text-zinc-400">
                        <div>Dibuat: {new Date(fine.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</div>
                        {fine.paidAt && <div className="text-green-400 mt-0.5">Lunas: {new Date(fine.paidAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</div>}
                      </td>
                      <td className="p-4 text-right">
                        {fine.status === "Unpaid" ? (
                          <button onClick={() => handleMarkPaid(fine.id)} className="flex items-center gap-1.5 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-green-500/20 ml-auto">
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
              <Pagination page={page} totalPages={fineTotalPages} total={searchedFines.length} hasSearch={!!search} onChange={setPage} />
            </div>
          )}
        </div>
      )}

      {/* LOAN TABS */}
      {(activeTab === "Pending" || activeTab === "Postponed" || activeTab === "Active" || activeTab === "Returned") && (
        pagedLoans.totalCount === 0 && !isLoadingLoans ? (
          <div className="bg-[#111111] border border-zinc-800 p-16 rounded-2xl text-center flex flex-col items-center justify-center">
            <AlertCircle className="text-zinc-600 mb-4" size={48} />
            <p className="text-white font-bold text-lg mb-1">Tidak ada data</p>
            <p className="text-zinc-500 text-sm">{search ? `Tidak ada hasil untuk "${search}".` : "Belum ada transaksi di kategori ini."}</p>
          </div>
        ) : (
          <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl relative">
            {isLoadingLoans && (
              <div className="absolute inset-0 bg-[#111111]/60 z-10 flex items-center justify-center">
                <Loader2 className="text-[#C89B7B] animate-spin" size={28} />
              </div>
            )}
            <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-zinc-900/80 text-zinc-400 border-b border-zinc-800">
                <tr>
                  <th className="p-4 font-semibold">Nama Peminjam</th>
                  <th className="p-4 font-semibold">Judul Buku</th>
                  <th className="p-4 font-semibold">{activeTab === "Pending" ? "Tgl Request" : activeTab === "Active" ? "Tenggat Waktu" : "Tgl Selesai"}</th>
                  <th className="p-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {paginatedLoans.map((loan) => {
                  const daysOverdue = activeTab === "Active" ? getDaysOverdue(loan.dueDate) : 0;
                  const hasPendingExt = activeTab === "Active" && (loan.extensionRequests ?? []).some((r: ExtensionRequestItem) => r.status === "Pending");
                  return (
                    <tr key={loan.loanId} className="hover:bg-zinc-800/30 transition">
                      <td className="p-4">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          {loan.userName}
                          {loan.userIsPrivileged && (
                            <span className="bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                              Khusus
                            </span>
                          )}
                        </div>
                        {activeTab === "Returned" && <div className="text-xs text-zinc-500 mt-0.5">ID User: {loan.userId}</div>}
                        {activeTab !== "Returned" && (
                          <div className="flex flex-col gap-1 mt-1.5">
                            <div className="flex items-center gap-1.5 text-xs text-zinc-400"><Mail size={12} className="text-zinc-500" /><span>{loan.userEmail || "-"}</span></div>
                            <div className="flex items-center gap-1.5 text-xs text-zinc-400"><Phone size={12} className="text-zinc-500" /><span>{loan.userPhone || "Belum diisi"}</span></div>
                          </div>
                        )}
                      </td>

                      <td className="p-4"><div className="text-zinc-200 truncate max-w-[250px] font-medium">{loan.bookTitle}</div></td>

                      <td className="p-4">
                        {activeTab === "Pending" && (
                          <span className="text-yellow-500/90 text-xs font-medium bg-yellow-500/10 px-2.5 py-1 rounded-md">
                            {new Date(loan.borrowDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                        {activeTab === "Postponed" && (
                          <div className="flex flex-col gap-1.5">
                            <span className="flex items-center gap-1 text-orange-400 text-xs font-bold bg-orange-400/10 px-2.5 py-1 rounded-md w-fit">
                              <PauseCircle size={11} /> Hingga {loan.postponedUntil ? new Date(loan.postponedUntil).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                            </span>
                            {loan.postponedReason && (
                              <span className="text-zinc-400 text-[11px] italic max-w-[260px] truncate" title={loan.postponedReason}>
                                &quot;{loan.postponedReason}&quot;
                              </span>
                            )}
                          </div>
                        )}
                        {activeTab === "Active" && (
                          <div className="flex flex-col gap-1.5">
                            <span className="text-red-400/90 text-xs font-bold bg-red-400/10 px-2.5 py-1 rounded-md">
                              {loan.dueDate
                                ? new Date(loan.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                                : <span className="text-amber-300">Tanpa Batas</span>}
                            </span>
                            {hasPendingExt && (
                              <span className="flex items-center gap-1 text-purple-400 text-[11px] font-semibold bg-purple-400/10 px-2.5 py-1 rounded-md w-fit">
                                <RefreshCw size={11} /> Perpanjangan diverifikasi
                              </span>
                            )}
                            {daysOverdue > 0 && !hasPendingExt && (
                              <span className="flex items-center gap-1 text-orange-400 text-[11px] font-semibold bg-orange-400/10 px-2.5 py-1 rounded-md w-fit">
                                <AlertTriangle size={11} /> Terlambat {daysOverdue} hari
                              </span>
                            )}
                          </div>
                        )}
                        {activeTab === "Returned" && (
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-md ${loan.status === "Rejected" ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}`}>
                            {loan.status === "Rejected" ? "Ditolak" : loan.returnDate ? new Date(loan.returnDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Menunggu Sinkronisasi"}
                          </span>
                        )}
                      </td>

                      <td className="p-4 flex items-center justify-end gap-2">
                        {activeTab === "Pending" && (
                          <>
                            <button onClick={() => handleApprove(loan.loanId)} className="flex items-center gap-1.5 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-green-500/20">
                              <CheckCircle size={14} /> Setujui
                            </button>
                            <button onClick={() => handlePostpone(loan)} className="flex items-center gap-1.5 bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-orange-500/20">
                              <PauseCircle size={14} /> Tunda
                            </button>
                            <button onClick={() => handleReject(loan)} className="flex items-center gap-1.5 bg-zinc-900 text-zinc-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-zinc-700">
                              <XCircle size={14} /> Tolak
                            </button>
                          </>
                        )}
                        {activeTab === "Postponed" && (
                          <button onClick={() => handleReleaseToQueue(loan.loanId)} className="flex items-center gap-1.5 bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-amber-500/20">
                            <ListOrdered size={14} /> Pindahkan ke Antrian
                          </button>
                        )}
                        {activeTab === "Active" && (
                          <button onClick={() => handleReturn(loan.loanId)} className="flex items-center gap-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white px-4 py-2 rounded-lg transition font-semibold text-xs border border-blue-500/20">
                            <ArrowDownToLine size={14} /> Tandai Dikembalikan
                          </button>
                        )}
                        {activeTab === "Returned" && <span className="text-xs text-zinc-500 italic">Selesai</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <Pagination page={page} totalPages={loanTotalPages} total={pagedLoans.totalCount} hasSearch={!!debouncedSearch} onChange={setPage} />
          </div>
        )
      )}

      {/* Photo Preview Modal */}
      {photoModal && (
        <div onClick={() => setPhotoModal(null)} className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out">
          <button className="absolute top-4 right-4 w-10 h-10 bg-zinc-800 text-white rounded-full flex items-center justify-center hover:bg-red-500"><X size={18} /></button>
          <div className="relative w-full max-w-3xl h-[80vh]">
            <Image src={photoModal} alt="Foto bukti" fill className="object-contain" unoptimized />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <RejectReasonModal
          ext={rejectModal}
          onClose={() => setRejectModal(null)}
          onDone={() => { setRejectModal(null); fetchExtensions(); }}
        />
      )}

      {/* Reject Loan Modal */}
      {rejectLoanModal && (
        <RejectLoanModal
          loan={rejectLoanModal}
          onClose={() => setRejectLoanModal(null)}
          onDone={() => { setRejectLoanModal(null); refreshCurrentTab(); }}
        />
      )}

      {/* Postpone Loan Modal */}
      {postponeModal && (
        <PostponeLoanModal
          loan={postponeModal}
          onClose={() => setPostponeModal(null)}
          onDone={() => { setPostponeModal(null); refreshCurrentTab(); }}
        />
      )}

      {/* Remove from Queue Modal */}
      {removeQueueModal && (
        <RemoveQueueModal
          entry={removeQueueModal}
          onClose={() => setRemoveQueueModal(null)}
          onDone={() => { setRemoveQueueModal(null); fetchQueues(); }}
        />
      )}
    </div>
  );
}

/* Helper Components */
function TabButton({ active, onClick, color, icon, label, count }: { active: boolean; onClick: () => void; color: string; icon: React.ReactNode; label: string; count?: number }) {
  const colorMap: Record<string, string> = {
    yellow: "border-yellow-500 text-yellow-500",
    blue: "border-blue-500 text-blue-500",
    green: "border-green-500 text-green-500",
    red: "border-red-500 text-red-500",
    purple: "border-purple-500 text-purple-400",
    orange: "border-orange-500 text-orange-400",
    amber: "border-amber-500 text-amber-400",
  };
  const badgeMap: Record<string, string> = {
    yellow: "bg-yellow-500 text-black",
    purple: "bg-purple-500 text-white",
    red: "bg-red-500 text-white",
    orange: "bg-orange-500 text-white",
    amber: "bg-amber-500 text-black",
  };
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-all border-b-2 ${active ? colorMap[color] : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
      {icon} {label}
      {count !== undefined && count > 0 && (
        <span className={`text-[10px] px-2 py-0.5 rounded-full ml-1 ${badgeMap[color] || "bg-zinc-700 text-white"}`}>{count}</span>
      )}
    </button>
  );
}

function Pagination({ page, totalPages, total, hasSearch, onChange }: { page: number; totalPages: number; total: number; hasSearch: boolean; onChange: (p: number) => void }) {
  return (
    <div className="p-4 border-t border-zinc-800 flex justify-between items-center flex-wrap gap-2">
      <span className="text-sm text-zinc-400">Halaman {page} dari {totalPages} ({total} data{hasSearch && ` ditemukan`})</span>
      <div className="flex gap-2">
        <button disabled={page === 1} onClick={() => onChange(page - 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronLeft size={16} /></button>
        {[...Array(totalPages)].map((_, i) => {
          if (totalPages > 5 && Math.abs(page - (i + 1)) > 2) return null;
          return (
            <button key={i} onClick={() => onChange(i + 1)} className={`w-8 h-8 rounded-lg border ${page === i + 1 ? "bg-[#C89B7B] text-black border-[#C89B7B] font-bold" : "border-zinc-700 hover:bg-zinc-800 text-zinc-300"}`}>{i + 1}</button>
          );
        })}
        <button disabled={page === totalPages} onClick={() => onChange(page + 1)} className="px-3 py-1 border border-zinc-700 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-50"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

function RejectReasonModal({ ext, onClose, onDone }: { ext: ExtensionRequestItem; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presets = [
    "Foto buram, tidak terlihat jelas.",
    "Foto bukan menampilkan buku yang dipinjam.",
    "Judul buku tidak terlihat di foto.",
    "Buku terlihat rusak/lecek.",
  ];

  const handleSubmit = async () => {
    if (!reason.trim()) { toast.error("Alasan penolakan wajib diisi."); return; }
    setIsSubmitting(true);
    try {
      await rejectExtension(ext.id, reason.trim());
      toast.success("Perpanjangan ditolak.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menolak.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base">Tolak Perpanjangan</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white p-1"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Buku</p>
            <p className="text-sm text-zinc-200 font-medium mt-0.5">{ext.bookTitle}</p>
            <p className="text-xs text-zinc-500 mt-1">Peminjam: {ext.userName}</p>
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-2 block">Pilih alasan (atau tulis sendiri)</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {presets.map((p) => (
                <button key={p} onClick={() => setReason(p)} className="text-[11px] px-2.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-[#C89B7B] hover:text-[#C89B7B] transition">{p}</button>
              ))}
            </div>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tulis alasan penolakan agar customer tahu kenapa perpanjangannya ditolak..."
              rows={3}
              maxLength={500}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] resize-none transition"
            />
            <p className="text-[10px] text-zinc-600 mt-1 text-right">{reason.length}/500</p>
          </div>

          <div className="flex gap-2">
            <button onClick={onClose} disabled={isSubmitting} className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition disabled:opacity-50">Batal</button>
            <button onClick={handleSubmit} disabled={!reason.trim() || isSubmitting} className="flex-1 py-2.5 text-sm font-semibold bg-red-500 text-white rounded-xl hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2">
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Memproses...</> : <><XCircle size={14} /> Tolak</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RejectLoanModal({ loan, onClose, onDone }: { loan: any; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presets = [
    "Stok buku sedang dalam pemeliharaan.",
    "Buku tidak tersedia secara fisik saat ini.",
    "Identitas peminjam belum diverifikasi.",
    "Riwayat peminjaman bermasalah.",
  ];

  const isValid = reason.trim().length >= 3;

  const handleSubmit = async () => {
    if (!isValid) { toast.error("Alasan minimal 3 karakter."); return; }
    setIsSubmitting(true);
    try {
      await rejectLoan(loan.loanId, reason.trim());
      toast.success("Peminjaman ditolak. Email pemberitahuan dikirim ke peminjam.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menolak.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base">Tolak Peminjaman</h2>
          <button onClick={onClose} disabled={isSubmitting} className="text-zinc-500 hover:text-white p-1 disabled:opacity-50"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Buku</p>
            <p className="text-sm text-zinc-200 font-medium mt-0.5">{loan.bookTitle}</p>
            <p className="text-xs text-zinc-500 mt-1">Peminjam: {loan.userName}</p>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-lg p-3 leading-relaxed">
            Alasan akan dikirim melalui email ke peminjam. Stok buku otomatis dikembalikan setelah penolakan.
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-2 block">Pilih alasan (atau tulis sendiri)</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {presets.map((p) => (
                <button key={p} onClick={() => setReason(p)} className="text-[11px] px-2.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-[#C89B7B] hover:text-[#C89B7B] transition">{p}</button>
              ))}
            </div>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tulis alasan penolakan (minimal 3 karakter)..."
              rows={3}
              maxLength={500}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] resize-none transition"
            />
            <p className="text-[10px] text-zinc-600 mt-1 text-right">{reason.trim().length}/500 (min 3)</p>
          </div>

          <div className="flex gap-2">
            <button onClick={onClose} disabled={isSubmitting} className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition disabled:opacity-50">Batal</button>
            <button onClick={handleSubmit} disabled={!isValid || isSubmitting} className="flex-1 py-2.5 text-sm font-semibold bg-red-500 text-white rounded-xl hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2">
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Memproses...</> : <><XCircle size={14} /> Konfirmasi Tolak</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PostponeLoanModal({ loan, onClose, onDone }: { loan: any; onClose: () => void; onDone: () => void }) {
  const [days, setDays] = useState<number>(1);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presetReasons = [
    "Buku sedang dibaca di tempat oleh pengunjung lain.",
    "Buku belum tersedia di rak — perlu konfirmasi fisik.",
    "Sedang dalam pemeriksaan kondisi.",
  ];

  const isValid = reason.trim().length >= 3 && days >= 1 && days <= 3;

  const handleSubmit = async () => {
    if (!isValid) { toast.error("Lengkapi durasi & alasan (min 3 karakter)."); return; }
    setIsSubmitting(true);
    try {
      await postponeLoan(loan.loanId, days, reason.trim());
      toast.success(`Peminjaman ditunda ${days} hari.`);
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menunda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base flex items-center gap-2"><PauseCircle size={18} className="text-orange-400" /> Tunda Peminjaman</h2>
          <button onClick={onClose} disabled={isSubmitting} className="text-zinc-500 hover:text-white p-1 disabled:opacity-50"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Buku</p>
            <p className="text-sm text-zinc-200 font-medium mt-0.5">{loan.bookTitle}</p>
            <p className="text-xs text-zinc-500 mt-1">Peminjam: {loan.userName}</p>
          </div>

          <div className="bg-orange-500/10 border border-orange-500/30 text-orange-300 text-xs rounded-lg p-3 leading-relaxed">
            Stok tetap di-hold selama penundaan. Setelah durasi habis, peminjaman otomatis kembali ke Pending dan customer punya 7 hari untuk pickup.
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-2 block">Durasi penundaan</label>
            <div className="flex gap-2">
              {[1, 2, 3].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition ${
                    days === d
                      ? "bg-orange-500 border-orange-500 text-white"
                      : "bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-orange-400"
                  }`}
                >
                  {d} hari
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-2 block">Pilih alasan (atau tulis sendiri)</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {presetReasons.map((p) => (
                <button key={p} onClick={() => setReason(p)} className="text-[11px] px-2.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-orange-400 hover:text-orange-300 transition">{p}</button>
              ))}
            </div>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tulis alasan penundaan (min 3 karakter)..."
              rows={3}
              maxLength={500}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-orange-400 resize-none transition"
            />
            <p className="text-[10px] text-zinc-600 mt-1 text-right">{reason.trim().length}/500 (min 3)</p>
          </div>

          <div className="flex gap-2">
            <button onClick={onClose} disabled={isSubmitting} className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition disabled:opacity-50">Batal</button>
            <button onClick={handleSubmit} disabled={!isValid || isSubmitting} className="flex-1 py-2.5 text-sm font-semibold bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition disabled:opacity-50 flex items-center justify-center gap-2">
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Memproses...</> : <><PauseCircle size={14} /> Tunda {days} Hari</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RemoveQueueModal({ entry, onClose, onDone }: { entry: { id: number; userName: string; userEmail: string; bookTitle: string }; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presets = [
    "Akun tidak aktif / tidak dapat dihubungi.",
    "Pelanggaran kebijakan perpustakaan.",
    "Permintaan ganda dengan akun lain.",
  ];

  const isValid = reason.trim().length >= 3;

  const handleSubmit = async () => {
    if (!isValid) { toast.error("Alasan minimal 3 karakter."); return; }
    setIsSubmitting(true);
    try {
      await removeQueueByAdmin(entry.id, reason.trim());
      toast.success("User dikeluarkan dari antrian. Email pemberitahuan terkirim.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengeluarkan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base">Keluarkan dari Antrian</h2>
          <button onClick={onClose} disabled={isSubmitting} className="text-zinc-500 hover:text-white p-1 disabled:opacity-50"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3 space-y-1">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Buku</p>
            <p className="text-sm text-zinc-200 font-medium">{entry.bookTitle}</p>
            <p className="text-xs text-zinc-500 mt-1">{entry.userName} · {entry.userEmail}</p>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-lg p-3 leading-relaxed">
            Alasan akan dikirim via email ke customer. Tindakan ini tidak dapat dibatalkan.
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-2 block">Pilih alasan (atau tulis sendiri)</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {presets.map((p) => (
                <button key={p} onClick={() => setReason(p)} className="text-[11px] px-2.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-red-400 hover:text-red-300 transition">{p}</button>
              ))}
            </div>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tulis alasan (min 3 karakter)..."
              rows={3}
              maxLength={500}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-red-400 resize-none transition"
            />
            <p className="text-[10px] text-zinc-600 mt-1 text-right">{reason.trim().length}/500 (min 3)</p>
          </div>

          <div className="flex gap-2">
            <button onClick={onClose} disabled={isSubmitting} className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition disabled:opacity-50">Batal</button>
            <button onClick={handleSubmit} disabled={!isValid || isSubmitting} className="flex-1 py-2.5 text-sm font-semibold bg-red-500 text-white rounded-xl hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2">
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Memproses...</> : <><XCircle size={14} /> Keluarkan</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
