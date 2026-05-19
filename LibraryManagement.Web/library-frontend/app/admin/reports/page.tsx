"use client";

import { useState, useEffect, useCallback } from "react";
import { Flag, Loader2, Trash2, X, AlertTriangle, Filter } from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdminReports,
  dismissReport,
  deleteReportedTarget,
  ReportItem,
  ReportStatus,
  REPORT_REASON_LABELS,
} from "@/services/report";

const STATUS_TABS: { value: ReportStatus; label: string }[] = [
  { value: "Pending", label: "Menunggu" },
  { value: "Resolved", label: "Diselesaikan" },
  { value: "Dismissed", label: "Diabaikan" },
];

export default function AdminReportsPage() {
  const [status, setStatus] = useState<ReportStatus>("Pending");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAdminReports(status, page, 10);
      setItems(data.items);
      setTotalPages(data.totalPages);
      setTotalCount(data.totalCount);
      setPendingCount(data.pendingCount);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setIsLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDismiss = async (reportId: number) => {
    if (!confirm("Abaikan laporan ini? Komentar akan tetap tampil seperti biasa.")) return;
    setActionLoadingId(reportId);
    try {
      await dismissReport(reportId);
      toast.success("Laporan diabaikan.");
      fetchData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteTarget = async (item: ReportItem) => {
    if (!confirm(`Hapus ${item.targetType === "Review" ? "ulasan" : "balasan"} ini? Tindakan ini tidak dapat dibatalkan.`)) return;
    setActionLoadingId(item.id);
    try {
      await deleteReportedTarget(item.targetType, item.targetId);
      toast.success("Konten dihapus dan semua laporan terkait diselesaikan.");
      fetchData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal");
    } finally {
      setActionLoadingId(null);
    }
  };

  const switchTab = (s: ReportStatus) => {
    setStatus(s);
    setPage(1);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-serif font-bold text-white flex items-center gap-2">
          <Flag size={24} className="text-[#C89B7B]" />
          Laporan Komentar
        </h1>
        <p className="text-zinc-500 text-sm mt-1">
          Tinjau dan tangani laporan dari pengguna terhadap ulasan/balasan yang tidak pantas.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => switchTab(t.value)}
            className={`px-4 py-2.5 text-sm font-medium transition relative ${
              status === t.value
                ? "text-[#C89B7B] border-b-2 border-[#C89B7B] -mb-px"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t.label}
            {t.value === "Pending" && pendingCount > 0 && (
              <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-[10px] bg-red-500 text-white rounded-full font-bold">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="animate-spin text-[#C89B7B]" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-zinc-500">
          <Filter size={40} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm">Tidak ada laporan dengan status "{STATUS_TABS.find((t) => t.value === status)?.label}".</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="bg-[#111111] border border-zinc-800 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-medium">
                      {item.targetType === "Review" ? "Ulasan" : "Balasan"}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-medium border border-red-500/30">
                      {REPORT_REASON_LABELS[item.reason]}
                    </span>
                    {item.targetDeleted && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-700 text-zinc-400 font-medium">
                        Sudah Dihapus
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 text-xs">
                    Dilaporkan oleh <span className="text-zinc-300 font-medium">{item.reporterName}</span> &middot;{" "}
                    {new Date(item.createdAt).toLocaleString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>

              {item.customReason && (
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-400 italic">
                  "{item.customReason}"
                </div>
              )}

              {/* Target content preview */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-3">
                <div className="text-[11px] text-zinc-500 uppercase tracking-widest mb-1.5 font-semibold">
                  Konten yang Dilaporkan
                </div>
                <p className="text-zinc-300 text-sm leading-relaxed">
                  {item.targetContentPreview || <span className="italic text-zinc-600">(konten kosong)</span>}
                </p>
                <div className="mt-2 text-xs text-zinc-500 flex items-center gap-3 flex-wrap">
                  <span>Oleh: <span className="text-zinc-300">{item.targetAuthorName || "?"}</span></span>
                  {item.bookTitle && (
                    <span>Buku: <span className="text-zinc-300">{item.bookTitle}</span></span>
                  )}
                </div>
              </div>

              {/* Actions */}
              {status === "Pending" && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleDeleteTarget(item)}
                    disabled={actionLoadingId === item.id || item.targetDeleted}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium border border-red-500/30 transition disabled:opacity-50"
                  >
                    {actionLoadingId === item.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    Hapus Komentar
                  </button>
                  <button
                    onClick={() => handleDismiss(item.id)}
                    disabled={actionLoadingId === item.id}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium transition disabled:opacity-50"
                  >
                    <X size={14} />
                    Abaikan Laporan
                  </button>
                </div>
              )}
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>
              <span className="text-zinc-500 text-xs">
                {page} / {totalPages} &middot; {totalCount} laporan
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
