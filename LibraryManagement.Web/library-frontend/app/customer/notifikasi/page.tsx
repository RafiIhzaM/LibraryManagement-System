"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Clock, AlertTriangle, AlertCircle, Check } from "lucide-react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notification";
import type { NotificationItem } from "@/types/notification";

const PAGE_SIZE = 20;

function iconForType(type: string) {
  if (type === "LoanReminderH3") return <Clock className="w-4 h-4 text-accent" />;
  if (type === "LoanReminderH1") return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  if (type === "LoanOverdue") return <AlertCircle className="w-4 h-4 text-red-500" />;
  return <Bell className="w-4 h-4 text-ink-3" />;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotifikasiPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number, only: boolean) => {
    setLoading(true);
    try {
      const r = await getNotifications(only, p, PAGE_SIZE);
      setItems(r.items);
      setTotalPages(Math.max(1, r.totalPages));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, unreadOnly);
  }, [page, unreadOnly, load]);

  const handleClickItem = async (n: NotificationItem) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      try {
        await markNotificationRead(n.id);
      } catch {
        /* silent */
      }
    }
    if (n.linkUrl) router.push(n.linkUrl);
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    load(page, unreadOnly);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <nav className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mb-6">
        <Link href="/customer/dashboard" className="hover:text-accent">Dashboard</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">Notifikasi</span>
      </nav>

      <div className="flex items-end justify-between border-b border-hairline pb-6 mb-6">
        <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">
          Notifikasi
        </h1>
        <button
          onClick={handleMarkAll}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[1.5px] uppercase text-accent hover:text-ink"
        >
          <Check className="w-3.5 h-3.5" /> Tandai semua
        </button>
      </div>

      <div className="flex gap-1 mb-6">
        <button
          onClick={() => { setPage(1); setUnreadOnly(false); }}
          className={`px-4 py-2 font-mono text-[10px] tracking-[2px] uppercase border transition-colors ${
            !unreadOnly ? "border-accent text-accent bg-accent-soft" : "border-hairline text-ink-3 hover:text-ink"
          }`}
        >
          Semua
        </button>
        <button
          onClick={() => { setPage(1); setUnreadOnly(true); }}
          className={`px-4 py-2 font-mono text-[10px] tracking-[2px] uppercase border transition-colors ${
            unreadOnly ? "border-accent text-accent bg-accent-soft" : "border-hairline text-ink-3 hover:text-ink"
          }`}
        >
          Belum dibaca
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center font-mono text-[11px] text-ink-3">Memuat...</div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <BellOff className="w-8 h-8 mx-auto text-ink-3 mb-3" />
          <div className="font-mono text-[11px] tracking-[1.5px] text-ink-3 uppercase">
            {unreadOnly ? "Tidak ada notifikasi yang belum dibaca" : "Belum ada notifikasi"}
          </div>
        </div>
      ) : (
        <div className="border border-hairline">
          {items.map((n) => (
            <button
              key={n.id}
              onClick={() => handleClickItem(n)}
              className={`w-full text-left px-5 py-4 border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-3 ${
                !n.isRead ? "bg-accent-soft/40" : ""
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-1">{iconForType(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-serif text-base text-ink font-medium">{n.title}</div>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-2" />}
                  </div>
                  <div className="text-[13px] text-ink-2 mt-1.5 leading-relaxed">{n.body}</div>
                  <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 mt-2 uppercase">
                    {formatDate(n.createdAt)}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-hairline">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="font-mono text-[10px] tracking-[2px] uppercase text-ink-3 hover:text-accent disabled:opacity-30 disabled:hover:text-ink-3"
          >
            ← Sebelumnya
          </button>
          <span className="font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase">
            Hal {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="font-mono text-[10px] tracking-[2px] uppercase text-ink-3 hover:text-accent disabled:opacity-30 disabled:hover:text-ink-3"
          >
            Berikutnya →
          </button>
        </div>
      )}
    </div>
  );
}
