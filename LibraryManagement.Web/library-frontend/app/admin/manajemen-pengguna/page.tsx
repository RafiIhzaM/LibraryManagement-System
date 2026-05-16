"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Users, Search, Loader2, Crown, UserCog, Sparkles, UserPlus,
  CheckCircle2, XCircle, MoreVertical, ChevronLeft, ChevronRight,
  AlertTriangle, Shield, User as UserIcon, X, Eye, Mail, Phone,
  Calendar, BookOpen, Clock, PauseCircle, List, Receipt, Hash
} from "lucide-react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { getUserFromToken } from "@/lib/auth";
import {
  getUsersPaged, toggleActive, togglePrivileged, createAdmin,
  getUserActivity, ManagedUser, UsersPagedResult, UserActivity
} from "@/services/superadmin";

type RoleFilter = "All" | "Customer" | "Admin" | "Khusus" | "Nonaktif";

export default function ManajemenPenggunaPage() {
  const router = useRouter();
  const [data, setData] = useState<UsersPagedResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<RoleFilter>("All");
  const [page, setPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<ManagedUser | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  // Auth guard
  useEffect(() => {
    const u = getUserFromToken();
    if (!u || u.role !== "SuperAdmin") {
      toast.error("Akses ditolak. Halaman ini hanya untuk SuperAdmin.");
      router.replace("/admin");
      return;
    }
    // Decode current user ID from JWT
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setCurrentUserId(parseInt(payload.sub));
      }
    } catch { /* ignore */ }
  }, [router]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Reset page on filter/search change
  useEffect(() => { setPage(1); }, [filter, debouncedSearch]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Parameters<typeof getUsersPaged>[0] = {
        page,
        pageSize: 15,
        search: debouncedSearch || undefined,
      };
      if (filter === "Customer") params.role = "Customer";
      else if (filter === "Admin") params.role = "Admin";
      else if (filter === "Khusus") { params.role = "Customer"; params.isPrivileged = true; }
      else if (filter === "Nonaktif") params.status = "Inactive";

      const result = await getUsersPaged(params);
      setData(result);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, filter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // Close menu when clicking outside
  useEffect(() => {
    if (!openMenuId) return;
    const handler = () => setOpenMenuId(null);
    setTimeout(() => document.addEventListener("click", handler), 0);
    return () => document.removeEventListener("click", handler);
  }, [openMenuId]);

  const handleToggleActive = async (u: ManagedUser) => {
    setOpenMenuId(null);
    const willDeactivate = u.status === "Active";

    if (willDeactivate) {
      // Cek aktivitas dulu untuk konfirmasi yang informatif
      try {
        const activity = await getUserActivity(u.id);
        if (!activity.canDeactivate) {
          await Swal.fire({
            title: "Tidak Bisa Dinonaktifkan",
            html: `User ini masih memiliki:<br/>
              ${activity.activeLoans > 0 ? `<b>${activity.activeLoans}</b> peminjaman aktif<br/>` : ""}
              ${activity.unpaidFines > 0 ? `<b>${activity.unpaidFines}</b> denda belum dibayar<br/>` : ""}
              <br/>Selesaikan dulu sebelum menonaktifkan.`,
            icon: "warning",
            background: "#111111",
            color: "#fff",
            confirmButtonColor: "#A855F7",
          });
          return;
        }

        const hasCleanup = activity.pendingLoans + activity.postponedLoans + activity.queueEntries > 0;
        const result = await Swal.fire({
          title: "Nonaktifkan User?",
          html: hasCleanup
            ? `User memiliki <b>${activity.pendingLoans}</b> pinjaman pending, <b>${activity.postponedLoans}</b> ditunda, dan <b>${activity.queueEntries}</b> antrian.<br/><br/>Semua akan <b>dibatalkan otomatis</b> dan stok dikembalikan.`
            : `User <b>${u.fullName}</b> akan dinonaktifkan dan tidak bisa login.`,
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Ya, Nonaktifkan",
          cancelButtonText: "Batal",
          background: "#111111",
          color: "#fff",
          confirmButtonColor: "#dc2626",
        });
        if (!result.isConfirmed) return;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Gagal memeriksa aktivitas user.");
        return;
      }
    } else {
      const result = await Swal.fire({
        title: "Aktifkan User?",
        text: `User ${u.fullName} akan bisa login kembali.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Aktifkan",
        cancelButtonText: "Batal",
        background: "#111111",
        color: "#fff",
        confirmButtonColor: "#16a34a",
      });
      if (!result.isConfirmed) return;
    }

    try {
      const res = await toggleActive(u.id);
      toast.success(res.message);
      await fetchUsers();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengubah status.");
    }
  };

  const handleTogglePrivileged = async (u: ManagedUser) => {
    setOpenMenuId(null);
    const result = await Swal.fire({
      title: u.isPrivileged ? "Cabut Status KHUSUS?" : "Jadikan Customer KHUSUS?",
      html: u.isPrivileged
        ? `<b>${u.fullName}</b> akan kembali tunduk pada semua aturan peminjaman normal.`
        : `<b>${u.fullName}</b> akan bypass semua aturan: tanpa denda, tanpa batas waktu, tanpa lock buku. Selama stok masih ada, bisa pinjam apapun langsung Active.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: u.isPrivileged ? "Ya, Cabut" : "Ya, Jadikan KHUSUS",
      cancelButtonText: "Batal",
      background: "#111111",
      color: "#fff",
      confirmButtonColor: "#A855F7",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await togglePrivileged(u.id);
      toast.success(res.message);
      await fetchUsers();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal.");
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-white flex items-center gap-2">
            <UserCog size={28} className="text-[#A855F7]" /> Manajemen Pengguna
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Kelola customer & admin. Aktifkan/nonaktifkan, atur status khusus, buat admin baru.</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 bg-[#A855F7] hover:bg-purple-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-md"
        >
          <UserPlus size={16} /> Buat Admin Baru
        </button>
      </div>

      {/* Filter & Search */}
      <div className="mb-5 flex flex-col md:flex-row gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {(["All", "Customer", "Admin", "Khusus", "Nonaktif"] as RoleFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-full transition border ${
                filter === f
                  ? "bg-[#A855F7] text-white border-[#A855F7]"
                  : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {f === "All" ? "Semua" : f}
            </button>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#A855F7]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl overflow-hidden relative">
        {isLoading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10 backdrop-blur-sm">
            <Loader2 size={32} className="animate-spin text-[#A855F7]" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-zinc-900/60 border-b border-zinc-800">
              <tr className="text-left text-[10px] uppercase tracking-widest text-zinc-500">
                <th className="px-4 py-3 font-semibold">Nama</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-zinc-500">
                    <Users size={32} className="mx-auto mb-2 text-zinc-700" />
                    <p>Tidak ada user yang cocok dengan filter.</p>
                  </td>
                </tr>
              )}
              {data?.items.map((u) => (
                <tr key={u.id} className="border-b border-zinc-900 hover:bg-zinc-900/30 transition">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{u.fullName}</span>
                      {u.isPrivileged && (
                        <span className="bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                          <Sparkles size={9} /> Khusus
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-400">{u.email}</td>
                  <td className="px-4 py-3.5">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right relative">
                    {u.role === "SuperAdmin" ? (
                      <span className="text-[10px] text-zinc-600 italic">read-only</span>
                    ) : (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === u.id ? null : u.id); }}
                          className="p-1.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition"
                        >
                          <MoreVertical size={16} />
                        </button>
                        {openMenuId === u.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-2 top-full mt-1 w-52 bg-[#1a1a1a] border border-zinc-700 rounded-lg shadow-2xl py-1 z-20"
                          >
                            <button
                              onClick={() => { setOpenMenuId(null); setDetailUser(u); }}
                              className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
                            >
                              <Eye size={13} className="text-blue-400" /> Lihat Detail
                            </button>
                            <div className="border-t border-zinc-800 my-1"></div>
                            <button
                              onClick={() => handleToggleActive(u)}
                              disabled={u.id === currentUserId}
                              className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                              {u.status === "Active"
                                ? <><XCircle size={13} className="text-red-400" /> Nonaktifkan</>
                                : <><CheckCircle2 size={13} className="text-green-400" /> Aktifkan</>}
                              {u.id === currentUserId && <span className="ml-auto text-[9px] text-zinc-600">(Anda)</span>}
                            </button>
                            {u.role === "Customer" && (
                              <button
                                onClick={() => handleTogglePrivileged(u)}
                                className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
                              >
                                <Sparkles size={13} className="text-amber-400" />
                                {u.isPrivileged ? "Cabut Status Khusus" : "Jadikan Khusus"}
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.totalCount > 0 && (
          <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/40 border-t border-zinc-800 text-xs">
            <span className="text-zinc-500">
              Total <b className="text-white">{data.totalCount}</b> user
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
                className="p-1.5 rounded hover:bg-zinc-800 disabled:text-zinc-700 disabled:cursor-not-allowed text-zinc-400"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-zinc-400">
                Hal {data.pageNumber} dari {data.totalPages || 1}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= (data.totalPages || 1) || isLoading}
                className="p-1.5 rounded hover:bg-zinc-800 disabled:text-zinc-700 disabled:cursor-not-allowed text-zinc-400"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <CreateAdminModal
          onClose={() => setCreateOpen(false)}
          onSuccess={async () => { setCreateOpen(false); await fetchUsers(); }}
        />
      )}

      {detailUser && (
        <UserDetailModal user={detailUser} onClose={() => setDetailUser(null)} />
      )}
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  if (role === "SuperAdmin") return (
    <span className="inline-flex items-center gap-1 bg-purple-500/15 border border-purple-500/40 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
      <Crown size={10} /> SuperAdmin
    </span>
  );
  if (role === "Admin") return (
    <span className="inline-flex items-center gap-1 bg-[#C89B7B]/15 border border-[#C89B7B]/40 text-[#C89B7B] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
      <Shield size={10} /> Admin
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 bg-zinc-700/30 border border-zinc-700 text-zinc-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
      <UserIcon size={10} /> Customer
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Active") return (
    <span className="inline-flex items-center gap-1 bg-green-500/15 border border-green-500/30 text-green-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
      <CheckCircle2 size={10} /> Aktif
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 bg-red-500/15 border border-red-500/30 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
      <XCircle size={10} /> Nonaktif
    </span>
  );
}

function CreateAdminModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      toast.error("Nama, email, dan password wajib diisi.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password minimal 6 karakter.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await createAdmin({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phoneNumber: phoneNumber.trim() || undefined,
      });
      toast.success(res.message);
      onSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal membuat admin.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-purple-500/30 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-white font-bold text-base flex items-center gap-2">
            <UserPlus size={18} className="text-[#A855F7]" /> Buat Admin Baru
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white p-1"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-3">
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3 text-[11px] text-amber-300 flex gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>Admin baru langsung aktif tanpa verifikasi OTP. Berikan kredensial ke yang bersangkutan secara aman.</span>
          </div>

          <Field label="Nama Lengkap" value={fullName} onChange={setFullName} placeholder="Budi Santoso" />
          <Field label="Email" value={email} onChange={setEmail} placeholder="admin@example.com" type="email" />
          <Field label="No. HP (opsional)" value={phoneNumber} onChange={setPhoneNumber} placeholder="08xxxxxxxxxx" />
          <Field label="Password (min 6 karakter)" value={password} onChange={setPassword} placeholder="********" type="password" />

          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 text-sm text-zinc-400 border border-zinc-700 rounded-xl hover:border-zinc-500 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 py-2.5 text-sm font-semibold bg-[#A855F7] text-white rounded-xl hover:bg-purple-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Membuat...</> : <><UserPlus size={14} /> Buat Admin</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserDetailModal({ user, onClose }: { user: ManagedUser; onClose: () => void }) {
  const [activity, setActivity] = useState<UserActivity | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const a = await getUserActivity(user.id);
        setActivity(a);
      } catch {
        // silent
      } finally {
        setLoadingActivity(false);
      }
    })();
  }, [user.id]);

  const formatDate = (iso: string | null) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const isPenalized = user.penaltyUntil && new Date(user.penaltyUntil) > new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#111111] border border-zinc-700 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 sticky top-0 bg-[#111111] z-10">
          <h2 className="text-white font-bold text-base flex items-center gap-2">
            <Eye size={18} className="text-blue-400" /> Detail Pengguna
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white p-1"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Header card */}
          <div className="flex items-center gap-4 bg-zinc-900/40 border border-zinc-800 rounded-xl p-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold uppercase shrink-0 ${
              user.role === "SuperAdmin" ? "bg-purple-500/20 text-purple-300 border-2 border-purple-500/40" :
              user.role === "Admin" ? "bg-[#C89B7B]/20 text-[#C89B7B] border-2 border-[#C89B7B]/40" :
              "bg-zinc-700 text-white"
            }`}>
              {user.fullName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-white font-bold text-lg truncate">{user.fullName}</h3>
                {user.isPrivileged && (
                  <span className="bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                    <Sparkles size={9} /> Khusus
                  </span>
                )}
              </div>
              <div className="flex gap-2 mt-1">
                <RoleBadge role={user.role} />
                <StatusBadge status={user.status} />
              </div>
            </div>
          </div>

          {/* Info Grid */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold mb-2">Informasi Akun</p>
            <div className="space-y-2.5 bg-zinc-900/30 border border-zinc-800 rounded-xl p-4">
              <DetailRow icon={<Hash size={13} />} label="ID Pengguna" value={String(user.id)} />
              <DetailRow icon={<Mail size={13} />} label="Email" value={user.email} />
              <DetailRow icon={<Phone size={13} />} label="No. HP" value={user.phoneNumber || "Belum diisi"} />
              <DetailRow icon={<Calendar size={13} />} label="Terdaftar" value={formatDate(user.createdAt)} />
              {isPenalized && (
                <DetailRow
                  icon={<AlertTriangle size={13} className="text-red-400" />}
                  label="Penalty Hingga"
                  value={<span className="text-red-400 font-semibold">{formatDate(user.penaltyUntil)}</span>}
                />
              )}
            </div>
          </div>

          {/* Activity stats — Customer only */}
          {user.role === "Customer" && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold mb-2">Aktivitas Saat Ini</p>
              {loadingActivity ? (
                <div className="flex items-center justify-center py-6 bg-zinc-900/30 border border-zinc-800 rounded-xl">
                  <Loader2 size={20} className="animate-spin text-zinc-500" />
                </div>
              ) : activity ? (
                <div className="grid grid-cols-2 gap-2">
                  <StatCard icon={<BookOpen size={14} />} label="Pinjam Aktif" value={activity.activeLoans} color="text-green-400" />
                  <StatCard icon={<Clock size={14} />} label="Menunggu Pickup" value={activity.pendingLoans} color="text-yellow-400" />
                  <StatCard icon={<PauseCircle size={14} />} label="Ditunda" value={activity.postponedLoans} color="text-orange-400" />
                  <StatCard icon={<List size={14} />} label="Dalam Antrian" value={activity.queueEntries} color="text-amber-400" />
                  <div className="col-span-2">
                    <StatCard icon={<Receipt size={14} />} label="Denda Belum Dibayar" value={activity.unpaidFines} color="text-red-400" full />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 italic text-center py-4 bg-zinc-900/30 border border-zinc-800 rounded-xl">Gagal memuat aktivitas.</p>
              )}

              {activity && !activity.canDeactivate && (
                <div className="mt-3 bg-red-500/5 border border-red-500/20 rounded-lg p-2.5 text-[11px] text-red-300 flex gap-2">
                  <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                  <span>User ini tidak dapat dinonaktifkan sampai semua loan aktif dikembalikan & denda dilunasi.</span>
                </div>
              )}
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 text-sm text-zinc-300 border border-zinc-700 rounded-xl hover:border-zinc-500 hover:bg-zinc-800 transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-zinc-500 mt-0.5 shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">{label}</p>
        <p className="text-sm text-zinc-200 break-all">{value}</p>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, full = false }: { icon: React.ReactNode; label: string; value: number; color: string; full?: boolean }) {
  return (
    <div className={`bg-zinc-900/40 border border-zinc-800 rounded-lg p-3 ${full ? "flex items-center gap-3" : ""}`}>
      <div className={`flex items-center gap-1.5 ${color}`}>
        {icon}
        <span className="text-[10px] uppercase tracking-wider font-semibold">{label}</span>
      </div>
      <p className={`text-xl font-bold ${color} ${full ? "ml-auto" : "mt-1"}`}>{value}</p>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string; type?: string;
}) {
  return (
    <div>
      <label className="text-[11px] text-zinc-500 uppercase tracking-wider font-semibold block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#A855F7]"
      />
    </div>
  );
}
