import { API_BASE_URL } from "./base";

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export type ReportTargetType = "Review" | "Reply";
export type ReportReason =
  | "Spam"
  | "TidakSenonoh"
  | "Pelecehan"
  | "InformasiSalah"
  | "Lainnya";
export type ReportStatus = "Pending" | "Resolved" | "Dismissed";

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  Spam: "Spam / Promosi",
  TidakSenonoh: "Konten Tidak Senonoh",
  Pelecehan: "Pelecehan / Ujaran Kebencian",
  InformasiSalah: "Informasi Salah",
  Lainnya: "Lainnya",
};

export interface ReportItem {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  reporterName: string;
  reporterUserId: number;
  reason: ReportReason;
  customReason?: string;
  status: ReportStatus;
  createdAt: string;
  targetContentPreview?: string;
  targetAuthorName?: string;
  bookId?: number;
  bookTitle?: string;
  targetDeleted: boolean;
}

export interface ReportPagedResponse {
  items: ReportItem[];
  totalCount: number;
  pendingCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export const submitReport = async (
  targetType: ReportTargetType,
  targetId: number,
  reason: ReportReason,
  customReason?: string
): Promise<{ message: string }> => {
  const res = await fetch(`${API_BASE_URL}/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() } as any,
    body: JSON.stringify({ targetType, targetId, reason, customReason }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal mengirim laporan.");
  }
  return res.json();
};

export const getAdminReports = async (
  status: ReportStatus = "Pending",
  page = 1,
  pageSize = 10
): Promise<ReportPagedResponse> => {
  const res = await fetch(
    `${API_BASE_URL}/admin/reports?status=${status}&page=${page}&pageSize=${pageSize}`,
    { cache: "no-store", headers: getAuthHeaders() as any }
  );
  if (!res.ok) throw new Error("Gagal memuat laporan.");
  return res.json();
};

export const getPendingReportCount = async (): Promise<number> => {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/reports/pending-count`, {
      headers: getAuthHeaders() as any,
    });
    if (!res.ok) return 0;
    const data = await res.json();
    return data.count ?? 0;
  } catch {
    return 0;
  }
};

export const dismissReport = async (reportId: number): Promise<{ message: string }> => {
  const res = await fetch(`${API_BASE_URL}/admin/reports/${reportId}/dismiss`, {
    method: "PUT",
    headers: getAuthHeaders() as any,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal mengabaikan laporan.");
  }
  return res.json();
};

export const deleteReportedTarget = async (
  targetType: ReportTargetType,
  targetId: number
): Promise<{ message: string }> => {
  const res = await fetch(
    `${API_BASE_URL}/admin/reports/target?targetType=${targetType}&targetId=${targetId}`,
    {
      method: "DELETE",
      headers: getAuthHeaders() as any,
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || "Gagal menghapus konten.");
  }
  return res.json();
};
