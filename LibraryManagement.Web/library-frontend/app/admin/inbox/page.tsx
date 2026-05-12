"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Send, Loader2, X, CheckCircle, ArrowLeft, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import {
  getAllTickets, getTicketDetail, sendMessage, getNewMessages, closeTicket,
  HelpTicketListItem, HelpTicketDetail, TicketMessageItem,
} from "@/services/helpticket";
import { getUserFromToken } from "@/lib/auth";

const STATUS_CONFIG: Record<string, { label: string; dotClass: string; badgeClass: string }> = {
  Open:    { label: "Menunggu Balasan", dotClass: "bg-amber-400",  badgeClass: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  Replied: { label: "Dibalas",          dotClass: "bg-blue-400",   badgeClass: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  Closed:  { label: "Selesai",          dotClass: "bg-zinc-600",   badgeClass: "bg-zinc-700 text-zinc-400 border-zinc-600" },
};

const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.Open;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${cfg.badgeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

const formatRelative = (iso: string) => {
  const date = new Date(iso);
  const now  = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff < 60_000)   return "Baru saja";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} menit lalu`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} jam lalu`;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
};

export default function AdminInboxPage() {
  const [tickets, setTickets]           = useState<HelpTicketListItem[]>([]);
  const [selectedId, setSelectedId]     = useState<number | null>(null);
  const [ticketDetail, setTicketDetail] = useState<HelpTicketDetail | null>(null);
  const [messages, setMessages]         = useState<TicketMessageItem[]>([]);
  const [input, setInput]               = useState("");
  const [isLoadingList, setIsLoadingList]   = useState(true);
  const [isLoadingChat, setIsLoadingChat]   = useState(false);
  const [isSending, setIsSending]           = useState(false);
  const [isClosing, setIsClosing]           = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMsgTimeRef = useRef<string | null>(null);
  const inputRef       = useRef<HTMLInputElement>(null);

  const currentUser = getUserFromToken();

  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  const loadTickets = useCallback(async () => {
    try {
      const data = await getAllTickets();
      setTickets(data);
    } catch {
      toast.error("Gagal memuat daftar tiket.");
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);
  useEffect(() => { scrollToBottom(); }, [messages]);

  const openTicket = async (id: number) => {
    if (selectedId === id) return;
    setSelectedId(id);
    setTicketDetail(null);
    setMessages([]);
    lastMsgTimeRef.current = null;
    setIsLoadingChat(true);
    try {
      const detail = await getTicketDetail(id);
      setTicketDetail(detail);
      setMessages(detail.messages);
      if (detail.messages.length > 0)
        lastMsgTimeRef.current = detail.messages[detail.messages.length - 1].createdAt;
    } catch {
      toast.error("Gagal memuat tiket.");
      setSelectedId(null);
    } finally {
      setIsLoadingChat(false);
    }
  };

  // Polling pesan baru saat chat terbuka
  useEffect(() => {
    if (!selectedId || !ticketDetail || ticketDetail.status === "Closed") return;
    const interval = setInterval(async () => {
      if (!lastMsgTimeRef.current) return;
      try {
        const newMsgs = await getNewMessages(selectedId, lastMsgTimeRef.current);
        if (newMsgs.length > 0) {
          setMessages(prev => [...prev, ...newMsgs]);
          lastMsgTimeRef.current = newMsgs[newMsgs.length - 1].createdAt;
        }
      } catch { /* silent */ }
    }, 5000);
    return () => clearInterval(interval);
  }, [selectedId, ticketDetail?.status]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !selectedId) return;
    setIsSending(true);
    setInput("");
    try {
      const msg = await sendMessage(selectedId, text);
      setMessages(prev => [...prev, msg]);
      lastMsgTimeRef.current = msg.createdAt;
      // Update assigned admin di list jika baru assign
      setTickets(prev => prev.map(t =>
        t.id === selectedId
          ? { ...t, assignedAdminName: currentUser?.name ?? t.assignedAdminName, status: t.status === "Open" ? "Replied" : t.status }
          : t
      ));
      setTicketDetail(prev => prev
        ? { ...prev, assignedAdminName: currentUser?.name ?? prev.assignedAdminName, status: prev.status === "Open" ? "Replied" : prev.status }
        : prev
      );
      window.dispatchEvent(new Event("helpticket-sent"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengirim pesan.");
      setInput(text);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleClose = async () => {
    if (!selectedId) return;
    setIsClosing(true);
    try {
      await closeTicket(selectedId);
      toast.success("Tiket berhasil ditutup.");
      setTicketDetail(prev => prev ? { ...prev, status: "Closed" } : prev);
      setTickets(prev => prev.map(t => t.id === selectedId ? { ...t, status: "Closed" } : t));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menutup tiket.");
    } finally {
      setIsClosing(false);
    }
  };

  const isOtherAdminTicket =
    ticketDetail?.assignedAdminId != null && ticketDetail.assignedAdminName !== currentUser?.name;

  // Hitung tiket Open untuk header badge
  const openCount = tickets.filter(t => t.status === "Open").length;

  return (
    // Negative margin agar mengisi ruang penuh tanpa padding layout
    <div className="flex h-[calc(100vh-64px)] -mx-4 md:-mx-6 -mt-4 md:-mt-6 overflow-hidden">

      {/* ===== PANEL KIRI: Daftar Tiket ===== */}
      <div className={`
        w-full md:w-80 lg:w-96 shrink-0 flex flex-col border-r border-zinc-800 bg-[#111111]
        ${selectedId !== null ? "hidden md:flex" : "flex"}
      `}>
        {/* Header list */}
        <div className="px-4 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center justify-between">
            <h1 className="text-white font-bold text-base">Pesan Masuk</h1>
            {openCount > 0 && (
              <span className="px-2 py-0.5 bg-red-500/20 text-red-400 border border-red-500/30 rounded-full text-xs font-bold">
                {openCount} baru
              </span>
            )}
          </div>
          <p className="text-zinc-500 text-xs mt-0.5">{tickets.length} tiket total</p>
        </div>

        {/* List tiket */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoadingList ? (
            <div className="flex justify-center py-10">
              <Loader2 size={24} className="animate-spin text-[#C89B7B]" />
            </div>
          ) : tickets.length === 0 ? (
            <div className="text-center py-16 px-4">
              <MessageSquare size={36} className="text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm">Belum ada tiket masuk</p>
            </div>
          ) : (
            tickets.map(t => (
              <button
                key={t.id}
                onClick={() => openTicket(t.id)}
                className={`w-full px-4 py-3.5 text-left border-b border-zinc-800/60 transition flex gap-3 items-start
                  ${selectedId === t.id ? "bg-zinc-800" : "hover:bg-zinc-900"}
                `}
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${STATUS_CONFIG[t.status]?.dotClass ?? "bg-zinc-600"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="text-zinc-200 text-sm font-medium truncate">{t.customerName}</p>
                    <span className="text-[10px] text-zinc-600 shrink-0">{formatRelative(t.updatedAt)}</span>
                  </div>
                  <p className="text-zinc-400 text-xs truncate">{t.subject}</p>
                  {t.assignedAdminName && (
                    <p className="text-zinc-600 text-[10px] mt-0.5">Oleh: {t.assignedAdminName}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ===== PANEL KANAN: Chat ===== */}
      <div className={`
        flex-1 flex flex-col bg-[#0a0a0a] min-w-0
        ${selectedId !== null ? "flex" : "hidden md:flex"}
      `}>
        {!selectedId ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare size={48} className="text-zinc-800 mx-auto mb-3" />
              <p className="text-zinc-600 text-sm">Pilih tiket untuk membuka percakapan</p>
            </div>
          </div>
        ) : isLoadingChat ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 size={28} className="animate-spin text-[#C89B7B]" />
          </div>
        ) : ticketDetail ? (
          <>
            {/* Header chat */}
            <div className="px-4 py-3.5 border-b border-zinc-800 bg-[#111111] flex items-center gap-3 shrink-0">
              <button
                onClick={() => setSelectedId(null)}
                className="md:hidden text-zinc-400 hover:text-white transition p-1"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold text-sm truncate">{ticketDetail.subject}</p>
                <p className="text-zinc-500 text-xs mt-0.5">
                  {ticketDetail.customerName}
                  {ticketDetail.assignedAdminName && ` · Ditangani: ${ticketDetail.assignedAdminName}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={ticketDetail.status} />
                {ticketDetail.status !== "Closed" && !isOtherAdminTicket && (
                  <button
                    onClick={handleClose}
                    disabled={isClosing}
                    title="Tandai Selesai"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-400 border border-zinc-700 rounded-lg hover:border-zinc-500 hover:text-white transition disabled:opacity-50"
                  >
                    {isClosing ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Selesai
                  </button>
                )}
              </div>
            </div>

            {/* Pesan */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
              {messages.length === 0 && (
                <p className="text-center text-zinc-600 text-sm py-10">Belum ada pesan.</p>
              )}
              {messages.map(msg => {
                const isMe = msg.senderRole === "Admin";
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed ${
                      isMe
                        ? "bg-[#C89B7B] text-black rounded-2xl rounded-tr-sm"
                        : "bg-zinc-800 text-zinc-100 rounded-2xl rounded-tl-sm"
                    }`}>
                      {msg.message}
                    </div>
                    <span className="text-[10px] text-zinc-600 mt-1 px-1">
                      {isMe ? (msg.senderName || "Admin") : msg.senderName} · {formatTime(msg.createdAt)}
                    </span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            {ticketDetail.status === "Closed" ? (
              <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/40 shrink-0">
                <p className="text-center text-zinc-500 text-xs">Tiket ini telah ditutup.</p>
              </div>
            ) : isOtherAdminTicket ? (
              <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/40 shrink-0">
                <p className="text-center text-zinc-500 text-xs">
                  Tiket ini sedang ditangani oleh <span className="text-zinc-400">{ticketDetail.assignedAdminName}</span>.
                </p>
              </div>
            ) : (
              <div className="px-3 py-3 border-t border-zinc-800 bg-[#111111] flex gap-2 shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="Tulis balasan..."
                  className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] transition"
                />
                <button
                  onClick={handleSend}
                  disabled={isSending || !input.trim()}
                  className="w-10 h-10 shrink-0 bg-[#C89B7B] text-black rounded-xl hover:bg-white transition disabled:opacity-40 flex items-center justify-center"
                >
                  {isSending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
