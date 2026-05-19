"use client";

import { useState, useEffect } from "react";
import { X, Loader2, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import {
  submitReport,
  ReportTargetType,
  ReportReason,
  REPORT_REASON_LABELS,
} from "@/services/report";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: number;
}

export default function ReportModal({ isOpen, onClose, targetType, targetId }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>("Spam");
  const [customReason, setCustomReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason("Spam");
      setCustomReason("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason === "Lainnya" && !customReason.trim()) {
      toast.error("Mohon jelaskan alasan laporan Anda.");
      return;
    }

    setIsLoading(true);
    try {
      await submitReport(targetType, targetId, reason, reason === "Lainnya" ? customReason.trim() : undefined);
      toast.success("Laporan terkirim. Terima kasih telah membantu menjaga komunitas kami.");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim laporan.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-[#C89B7B]" />
            <h3 className="font-serif font-bold text-white text-lg">Laporkan Komentar</h3>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-sm font-medium text-zinc-400 mb-2 block">Alasan</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl py-2.5 px-3 focus:outline-none focus:border-[#C89B7B] transition"
            >
              {(Object.keys(REPORT_REASON_LABELS) as ReportReason[]).map((r) => (
                <option key={r} value={r}>
                  {REPORT_REASON_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          {reason === "Lainnya" && (
            <div>
              <label className="text-sm font-medium text-zinc-400 mb-2 block">Jelaskan Alasan</label>
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                maxLength={500}
                rows={3}
                className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl py-2.5 px-3 focus:outline-none focus:border-[#C89B7B] transition resize-none"
                placeholder="Jelaskan kenapa komentar ini perlu dilaporkan..."
              />
              <p className="text-xs text-zinc-500 mt-1">{customReason.length}/500</p>
            </div>
          )}

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-500 leading-relaxed">
            Laporan Anda akan ditinjau oleh tim admin. Komentar yang dilaporkan oleh banyak pengguna akan disembunyikan otomatis hingga ditinjau.
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 rounded-xl bg-[#C89B7B] text-black font-semibold hover:bg-white transition disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : "Kirim Laporan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
