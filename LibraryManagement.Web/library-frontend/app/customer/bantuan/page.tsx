"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MessageSquare, Plus, X, Send, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";
import {
  createTicket, getMyTickets, getTicketDetail, sendMessage, getNewMessages,
  markCustomerRead,
  HelpTicketListItem, HelpTicketDetail, TicketMessageItem,
} from "@/services/helpticket";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  Open:    { label: "Menunggu Balasan", className: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  Replied: { label: "Dibalas",          className: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  Closed:  { label: "Selesai",          className: "bg-zinc-700 text-zinc-400 border-zinc-600" },
};

const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.Open;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function BantuanPage() {
  const [tickets, setTickets]           = useState<HelpTicketListItem[]>([]);
  const [activeTicket, setActiveTicket] = useState<HelpTicketDetail | null>(null);
  const [messages, setMessages]         = useState<TicketMessageItem[]>([]);
  const [closedExpanded, setClosedExpanded] = useState<Record<number, HelpTicketDetail | null>>({});
  const [input, setInput]               = useState("");
  const [isCreating, setIsCreating]     = useState(false);
  const [isLoading, setIsLoading]       = useState(true);
  const [isSending, setIsSending]       = useState(false);
  const [newSubject, setNewSubject]     = useState("");
  const [newMessage, setNewMessage]     = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const messagesEndRef    = useRef<HTMLDivElement>(null);
  const lastMsgTimeRef    = useRef<string | null>(null);
  const inputRef          = useRef<HTMLInputElement>(null);

  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  const loadTickets = useCallback(async () => {
    try {
      const data = await getMyTickets();
      setTickets(data);
      const active = data.find(t => t.status === "Open" || t.status === "Replied");
      if (active) {
        const detail = await getTicketDetail(active.id);
        setActiveTicket(detail);
        setMessages(detail.messages);
        if (detail.messages.length > 0)
          lastMsgTimeRef.current = detail.messages[detail.messages.length - 1].createdAt;
      }
    } catch {
      toast.error("Gagal memuat tiket.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  // Saat halaman dibuka, tandai semua tiket Replied sebagai sudah dibaca → tag merah sidebar hilang.
  // Polling tiap 10 detik agar saat admin balas sambil halaman terbuka, tag merah tidak muncul.
  useEffect(() => {
    const mark = async () => {
      try {
        await markCustomerRead();
        window.dispatchEvent(new Event("helpticket-read"));
      } catch { /* silent */ }
    };
    mark();
    const interval = setInterval(mark, 10000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => { scrollToBottom(); }, [messages]);

  // Polling pesan baru saat chat aktif dan tiket belum Closed
  useEffect(() => {
    if (!activeTicket || activeTicket.status === "Closed") return;
    const interval = setInterval(async () => {
      if (!lastMsgTimeRef.current) return;
      try {
        const newMsgs = await getNewMessages(activeTicket.id, lastMsgTimeRef.current);
        if (newMsgs.length > 0) {
          setMessages(prev => [...prev, ...newMsgs]);
          lastMsgTimeRef.current = newMsgs[newMsgs.length - 1].createdAt;
          const hasAdminReply = newMsgs.some(m => m.senderRole === "Admin");
          if (hasAdminReply)
            setActiveTicket(prev => prev ? { ...prev, status: "Replied" } : prev);
        }
      } catch { /* silent */ }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeTicket?.id, activeTicket?.status]);

  const handleCreateTicket = async () => {
    if (!newSubject.trim() || !newMessage.trim()) {
      toast.error("Subjek dan pesan wajib diisi.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createTicket(newSubject.trim(), newMessage.trim());
      toast.success("Tiket berhasil dibuat!");
      setIsCreating(false);
      setNewSubject("");
      setNewMessage("");
      setIsLoading(true);
      await loadTickets();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal membuat tiket.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !activeTicket) return;
    setIsSending(true);
    setInput("");
    try {
      const msg = await sendMessage(activeTicket.id, text);
      setMessages(prev => [...prev, msg]);
      lastMsgTimeRef.current = msg.createdAt;
      if (activeTicket.status === "Replied")
        setActiveTicket(prev => prev ? { ...prev, status: "Open" } : prev);
      window.dispatchEvent(new Event("helpticket-sent"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengirim pesan.");
      setInput(text);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleToggleClosed = async (ticketId: number) => {
    if (closedExpanded[ticketId] !== undefined) {
      setClosedExpanded(prev => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
      return;
    }
    try {
      const detail = await getTicketDetail(ticketId);
      setClosedExpanded(prev => ({ ...prev, [ticketId]: detail }));
    } catch {
      toast.error("Gagal memuat riwayat tiket.");
    }
  };

  const closedTickets = tickets.filter(t => t.status === "Closed");
  const hasActive     = !!activeTicket;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 size={32} className="animate-spin text-[#C89B7B]" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Tanya Admin</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Sampaikan pertanyaan atau kendala Anda kepada admin</p>
        </div>
        {!hasActive && !isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#C89B7B] text-black rounded-xl text-sm font-semibold hover:bg-white transition"
          >
            <Plus size={15} /> Buat Tiket
          </button>
        )}
      </div>

      {/* Form Buat Tiket */}
      {isCreating && (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm">Tiket Baru</h2>
            <button onClick={() => setIsCreating(false)} className="text-zinc-500 hover:text-white transition p-1">
              <X size={17} />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-zinc-400 font-medium mb-1.5 block">Subjek</label>
              <input
                type="text"
                value={newSubject}
                onChange={e => setNewSubject(e.target.value)}
                placeholder="Contoh: Buku tidak tersedia padahal stok ada"
                maxLength={200}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] transition"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 font-medium mb-1.5 block">Pesan</label>
              <textarea
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Tulis pertanyaan atau kendala Anda secara detail..."
                rows={4}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] resize-none transition"
              />
            </div>
          </div>
          <div className="flex gap-2.5 justify-end">
            <button
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 transition"
            >
              Batal
            </button>
            <button
              onClick={handleCreateTicket}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-semibold bg-[#C89B7B] text-black rounded-xl hover:bg-white transition disabled:opacity-60 flex items-center gap-2"
            >
              {isSubmitting
                ? <><Loader2 size={13} className="animate-spin" /> Mengirim...</>
                : "Kirim Tiket"}
            </button>
          </div>
        </div>
      )}

      {/* Chat Tiket Aktif */}
      {activeTicket && (
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden flex flex-col h-[520px]">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm truncate">{activeTicket.subject}</p>
              {activeTicket.assignedAdminName ? (
                <p className="text-xs text-zinc-500 mt-0.5">
                  Ditangani: <span className="text-zinc-400">{activeTicket.assignedAdminName}</span>
                </p>
              ) : (
                <p className="text-xs text-zinc-600 mt-0.5">Menunggu admin membalas...</p>
              )}
            </div>
            <StatusBadge status={activeTicket.status} />
          </div>

          {/* Pesan */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
            {messages.length === 0 && (
              <p className="text-center text-zinc-600 text-sm py-10">Pesan pertama Anda sudah terkirim. Tunggu balasan admin.</p>
            )}
            {messages.map(msg => {
              const isMe = msg.senderRole === "Customer";
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[80%] px-4 py-2.5 text-sm leading-relaxed ${
                    isMe
                      ? "bg-[#C89B7B] text-black rounded-2xl rounded-tr-sm"
                      : "bg-zinc-800 text-zinc-100 rounded-2xl rounded-tl-sm"
                  }`}>
                    {msg.message}
                  </div>
                  <span className="text-[10px] text-zinc-600 mt-1 px-1">
                    {isMe ? "Anda" : msg.senderName} · {formatTime(msg.createdAt)}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          {activeTicket.status === "Closed" ? (
            <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/40 shrink-0">
              <p className="text-center text-zinc-500 text-xs">
                Tiket ini telah ditutup. Buat tiket baru jika ada pertanyaan lain.
              </p>
            </div>
          ) : (
            <div className="px-3 py-3 border-t border-zinc-800 flex gap-2 shrink-0">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Tulis pesan..."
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
        </div>
      )}

      {/* Empty State */}
      {!hasActive && !isCreating && tickets.length === 0 && (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
            <MessageSquare size={28} className="text-zinc-600" />
          </div>
          <p className="text-zinc-300 font-medium">Belum ada percakapan</p>
          <p className="text-zinc-600 text-sm mt-1">Buat tiket baru untuk memulai percakapan dengan admin</p>
        </div>
      )}

      {/* Riwayat Tiket (Closed) */}
      {closedTickets.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-3">
            Riwayat Tiket
          </p>
          <div className="space-y-2">
            {closedTickets.map(t => {
              const expanded = closedExpanded[t.id];
              const isOpen   = expanded !== undefined;
              return (
                <div key={t.id} className="bg-[#111111] border border-zinc-800 rounded-xl overflow-hidden">
                  <button
                    onClick={() => handleToggleClosed(t.id)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-900 transition"
                  >
                    <div className="text-left min-w-0 flex-1">
                      <p className="text-zinc-300 text-sm font-medium truncate">{t.subject}</p>
                      <p className="text-zinc-600 text-xs mt-0.5">{formatDate(t.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={t.status} />
                      {isOpen ? <ChevronUp size={14} className="text-zinc-600" /> : <ChevronDown size={14} className="text-zinc-600" />}
                    </div>
                  </button>

                  {isOpen && expanded && (
                    <div className="border-t border-zinc-800 p-3 space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                      {expanded.messages.map(msg => {
                        const isMe = msg.senderRole === "Customer";
                        return (
                          <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                            <div className={`max-w-[80%] px-3 py-2 text-xs rounded-xl ${
                              isMe ? "bg-zinc-700 text-zinc-200" : "bg-zinc-800 text-zinc-300"
                            }`}>
                              {msg.message}
                            </div>
                            <span className="text-[10px] text-zinc-600 mt-0.5 px-1">
                              {isMe ? "Anda" : msg.senderName} · {formatTime(msg.createdAt)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
