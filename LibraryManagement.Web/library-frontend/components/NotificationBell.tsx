"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, BellOff, Clock, AlertTriangle, AlertCircle } from "lucide-react";
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notification";
import type { NotificationItem } from "@/types/notification";

const POLL_INTERVAL_MS = 60_000;

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "baru saja";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} hari lalu`;
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function iconForType(type: string) {
  if (type === "LoanReminderH3") return <Clock className="w-4 h-4 text-accent" />;
  if (type === "LoanReminderH1") return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  if (type === "LoanOverdue") return <AlertCircle className="w-4 h-4 text-red-500" />;
  return <Bell className="w-4 h-4 text-ink-3" />;
}

export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const refreshCount = useCallback(async () => {
    try {
      const r = await getUnreadCount();
      setUnread(r.count);
    } catch {
      /* silent */
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getNotifications(false, 1, 20);
      setItems(r.items);
      setUnread(r.unreadCount);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCount();
    const id = window.setInterval(refreshCount, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [refreshCount]);

  useEffect(() => {
    if (open) loadItems();
  }, [open, loadItems]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleClickItem = async (n: NotificationItem) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      try {
        await markNotificationRead(n.id);
      } catch {
        /* silent */
      }
    }
    setOpen(false);
    if (n.linkUrl) router.push(n.linkUrl);
  };

  const handleMarkAll = async () => {
    try {
      const r = await markAllNotificationsRead();
      if (r.markedCount > 0) {
        setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
        setUnread(0);
      }
    } catch {
      /* silent */
    }
  };

  const badge = unread > 9 ? "9+" : String(unread);

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifikasi"
        className="relative w-9 h-9 inline-flex items-center justify-center border border-hairline hover:border-accent text-ink-2 hover:text-accent transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center bg-accent text-bg font-mono text-[10px] tracking-tight rounded-full">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="absolute right-0 mt-2 w-[380px] max-w-[92vw] bg-bg-2 border border-hairline shadow-xl z-50"
        >
          <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
            <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase">Notifikasi</div>
            {unread > 0 && (
              <button
                onClick={handleMarkAll}
                className="font-mono text-[10px] tracking-[1.5px] uppercase text-accent hover:text-ink"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {loading ? (
              <div className="px-4 py-10 text-center text-ink-3 font-mono text-[11px]">Memuat...</div>
            ) : items.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <BellOff className="w-6 h-6 mx-auto text-ink-3 mb-2" />
                <div className="font-mono text-[11px] text-ink-3 tracking-[1px]">Belum ada notifikasi</div>
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleClickItem(n)}
                  className={`w-full text-left px-4 py-3 border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-3 ${
                    !n.isRead ? "bg-accent-soft/40" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{iconForType(n.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="font-serif text-[14px] leading-snug text-ink font-medium truncate">
                          {n.title}
                        </div>
                        {!n.isRead && <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0 mt-1.5" />}
                      </div>
                      <div className="text-[12px] text-ink-2 mt-1 line-clamp-1">{n.body}</div>
                      <div className="font-mono text-[10px] tracking-[1px] text-ink-3 mt-1.5 uppercase">
                        {timeAgo(n.createdAt)}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-hairline text-center">
            <Link
              href="/customer/notifikasi"
              onClick={() => setOpen(false)}
              className="font-mono text-[10px] tracking-[2px] uppercase text-ink-2 hover:text-accent"
            >
              Lihat semua →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
