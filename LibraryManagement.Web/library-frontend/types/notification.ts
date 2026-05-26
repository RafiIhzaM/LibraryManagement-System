export type NotificationType =
  | "LoanReminderH3"
  | "LoanReminderH1"
  | "LoanOverdue"
  | string;

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  totalCount: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface MarkAllResponse {
  markedCount: number;
}
