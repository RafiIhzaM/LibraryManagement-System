# Loan Due-Date Reminders & In-App Notifications

**Date:** 2026-05-25
**Status:** Approved design — ready for implementation plan
**Scope:** Backend job + generic notification system + customer UI

## Problem

Sistem peminjaman saat ini sudah punya:
- Auto-cancel Pending loan yang tidak diambil >7 hari (`PendingLoanLifecycleService`)
- Reminder H-2 untuk Pending pickup
- Auto-resume Postponed loan

Namun untuk loan **Active** (sudah diambil, ada `DueDate`), tidak ada reminder sama sekali. User bisa lupa tenggat → terlambat kembalikan → loop overdue→denda→tindakan tidak tertutup.

## Goal

Kirim reminder kepada user pada milestone tertentu sebelum dan setelah `DueDate` melewati, melalui dua channel:
1. **Email** (mengikuti pola existing `SafeSendEmailAsync`)
2. **In-app notification** (bell icon di navbar customer dengan dropdown panel)

Fitur ini juga membangun infrastruktur notifikasi generic yang nantinya bisa dipakai untuk fitur lain (fine baru, queue ready, review reply, dll).

## Non-Goals

- WhatsApp gateway (roadmap terpisah, tabel `Notifications` siap menampung tipe baru saat itu)
- Auto-fine (fitur terpisah #2)
- Block user dengan unpaid fine (fitur terpisah #2)
- Push notification browser (out of scope)
- Konfigurasi cadence/threshold per user (semua user pakai konfigurasi sama)

## Design Decisions (Q&A Trail)

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | Channel: email + in-app | Email saja kurang ter-notice; full abstraksi WhatsApp overkill sekarang |
| 2 | Cadence: H-3, H-1, overdue harian | Cukup informatif tanpa spam (~2 pesan untuk user disiplin) |
| 3 | Tracking: tabel `loan_reminders` | Audit trail jelas, idempoten, reusable saat tambah channel |
| 4 | Notifikasi: tabel generic `notifications` | Reusable untuk fitur lain, satu tabel cukup |
| 5 | DueDate berubah: `due_date_snapshot` column | Reminder cycle reset otomatis saat extension disetujui, audit utuh |
| 6 | Overdue cap: 14 hari lalu stop | Fitur #2 (auto-fine) yang akan handle enforcement |

## Architecture

### Komponen Baru

1. **Tabel `notifications`** (generic)
2. **Tabel `loan_reminders`** (audit/idempotency)
3. **Service `LoanReminderJob`** — logika scan H-3 / H-1 / overdue
4. **Extend `PendingLoanLifecycleService`** — panggil `LoanReminderJob.RunAsync()` di tiap tick (1 jam, sama dengan existing)
5. **Endpoint** `/api/notifications` (5 routes)
6. **Komponen UI** `NotificationBell` di navbar customer + halaman `/customer/notifikasi`

### Komponen yang Tidak Berubah

- Tabel `loans` (semua tracking lewat tabel terpisah)
- Interval HostedService (1 jam tetap)
- `PendingLoanLifecycleService` hanya ditambah satu pemanggilan, logika existing utuh

## Database Schema

### `notifications`
```sql
id            serial primary key
user_id       int not null references users(id) on delete cascade
type          varchar(50) not null   -- 'LoanReminderH3' | 'LoanReminderH1' | 'LoanOverdue' | (future)
title         varchar(200) not null
body          text not null
link_url      varchar(500) null      -- e.g. '/customer/buku-saya?loanId=42'
is_read       boolean not null default false
read_at       timestamp null
created_at    timestamp not null default now()

index (user_id, is_read, created_at desc)   -- bell query
index (user_id, created_at desc)            -- full list query
```

### `loan_reminders`
```sql
id                   serial primary key
loan_id              int not null references loans(id) on delete cascade
type                 varchar(20) not null   -- 'H3' | 'H1' | 'Overdue'
due_date_snapshot    timestamp not null
sent_at              timestamp not null default now()

unique (loan_id, type, due_date_snapshot)
index  (loan_id, type)
```

**Catatan due_date_snapshot:**
- Untuk **H3** dan **H1**: nilai = `Loan.DueDate` saat reminder dikirim. Saat DueDate maju (extension disetujui), snapshot beda → reminder cycle baru bisa kirim.
- Untuk **Overdue**: nilai = `date_trunc('day', sent_at)` — uniqueness per-hari mencegah double-send dalam 1 hari (jika job entah bagaimana run >1x dalam 1 hari).

### Migrasi

Satu file EF migration baru: `AddNotificationsAndLoanReminders.cs` berisi dua tabel di atas.

## Job Logic (per-run, tiap 1 jam)

```
LoanReminderJob.RunAsync():
  now = UtcNow

  # --- H-3 ---
  candidates = Loans WHERE
      status = 'Active'
      AND user.IsPrivileged = false
      AND DueDate BETWEEN now AND now + 3 days
      AND NOT EXISTS (LoanReminders r WHERE r.loan_id=L.id
                                       AND r.type='H3'
                                       AND r.due_date_snapshot=L.DueDate)
  for each loan in candidates:
      using tx:
        insert LoanReminders (loan_id, 'H3', DueDate, now)
        insert Notifications (user_id, 'LoanReminderH3', title, body, link, false, now)
      commit
      SafeSendEmail(user, subjectH3(title), bodyH3(...))   -- outside tx

  # --- H-1 ---
  (sama pattern, window: DueDate BETWEEN now AND now + 1 day)

  # --- Overdue daily (cap 14) ---
  candidates = Loans WHERE
      status = 'Active'
      AND user.IsPrivileged = false
      AND DueDate < now
      AND (now - DueDate) <= 14 days
      AND NOT EXISTS (LoanReminders r WHERE r.loan_id=L.id
                                       AND r.type='Overdue'
                                       AND r.due_date_snapshot >= date_trunc('day', now))
  for each loan in candidates:
      daysOverdue = (now - DueDate).Days
      using tx:
        insert LoanReminders (loan_id, 'Overdue', date_trunc('day', now), now)
        insert Notifications (user_id, 'LoanOverdue',
                              "Terlambat {daysOverdue} hari",
                              bodyOverdue(...),
                              link, false, now)
      commit
      SafeSendEmail(...)
```

### Properti

- **Idempoten:** unique constraint mencegah duplikasi saat job crash & restart
- **Atomicity:** insert `loan_reminders` + `notifications` dalam transaksi yang sama → tidak ada notif tanpa marker reminder, dan sebaliknya
- **Email best-effort:** kegagalan SMTP tidak rollback notif/reminder (in-app lebih reliable; user tetap melihat notif walau email gagal)
- **Privileged users di-skip:** sesuai pola existing
- **Returned loan otomatis filter out:** status check
- **Window inclusive:** loan dengan DueDate < 3 hari ke depan bisa kena H-3 dan H-1 dalam run yang sama — itu valid (keduanya milestone real)

## Email Templates

3 helper builders baru (extend pola `BuildReminderEmailBody` existing). Bisa di `LoanRepo` atau dipisah ke `EmailTemplates` static class kalau makin banyak.

| Type | Subject | Tone | Inti Body |
|------|---------|------|-----------|
| H3 | `"Pengingat: Buku '{title}' jatuh tempo dalam 3 hari"` | Netral, informatif | "Siap-siap kembalikan atau ajukan perpanjangan via dashboard" |
| H1 | `"Besok jatuh tempo: '{title}'"` | Urgent | "Tenggat besok ({dueDate}). Segera kembalikan atau perpanjang" |
| Overdue | `"Terlambat {N} hari — segera kembalikan '{title}'"` | Tegas | "Sudah {N} hari terlambat. Mohon segera kembalikan untuk menghindari sanksi" |

Semua template HTML mengikuti styling email existing (header logo, body serif, signature library).

## In-App Notification (Frontend)

### NotificationBell Component

Lokasi: integrasikan ke navbar customer (header `app/customer/layout.tsx` atau `CustomerSidebar.tsx` jika ada header bar di sana).

**Behavior:**
- Icon `Bell` (lucide-react) dengan badge merah kecil di pojok kanan-atas saat `unreadCount > 0`
- Badge: angka `1`–`9`, lalu `9+`
- Polling `GET /api/notifications/unread-count` tiap 60 detik (cukup, bukan realtime-critical)
- Klik bell → dropdown panel 380px lebar, anchored kanan
- Panel berisi 20 notif terbaru
- Tiap item:
  - Icon per type: clock (H-3), alert-triangle amber (H-1), alert-circle merah (Overdue)
  - Title bold serif, body 1 baris truncate
  - Time-ago meta mono (`Intl.RelativeTimeFormat` id-ID)
  - Unread: dot accent + bg-accent-soft tipis
  - Klik → `router.push(link_url)` + `markAsRead(id)` optimistic
- Footer panel:
  - Tombol "Tandai semua dibaca"
  - Link "Lihat semua" → `/customer/notifikasi`

**Empty state:** "Belum ada notifikasi" + ikon bell-off muted.

### Halaman `/customer/notifikasi/page.tsx`

Full list paginated (20/page), editorial layout. Filter tab: "Semua" / "Belum dibaca". Tiap item lebih lega dari di dropdown (body full, tidak truncate).

### Styling

Ikuti design tokens editorial: `bg-2`, `bg-3`, `hairline`, `accent`, `accent-soft`, `font-mono` untuk meta/timestamp, `font-serif` untuk title.

## API Endpoints

Semua `[Authorize]`. User hanya mengakses notif miliknya (`WHERE user_id = currentUserId`).

```
GET    /api/notifications?unreadOnly=false&page=1&pageSize=20
       → { items: NotificationDto[], totalCount, unreadCount, totalPages }

GET    /api/notifications/unread-count
       → { count: int }                         -- light endpoint untuk polling

PUT    /api/notifications/{id}/read
       → 204                                    -- 404 jika bukan miliknya

PUT    /api/notifications/read-all
       → { markedCount: int }
```

### NotificationDto

```csharp
public class NotificationDto
{
    public int Id { get; set; }
    public string Type { get; set; }
    public string Title { get; set; }
    public string Body { get; set; }
    public string? LinkUrl { get; set; }
    public bool IsRead { get; set; }
    public DateTime? ReadAt { get; set; }
    public DateTime CreatedAt { get; set; }
}
```

### Repository

`INotificationRepo` + `NotificationRepo` baru:
- `GetPagedAsync(userId, unreadOnly, page, size)`
- `GetUnreadCountAsync(userId)`
- `MarkAsReadAsync(userId, notificationId)` — returns bool (false jika tidak ditemukan/bukan miliknya)
- `MarkAllAsReadAsync(userId)` — returns int (jumlah yang di-mark)
- `CreateAsync(userId, type, title, body, linkUrl)` — dipakai oleh `LoanReminderJob` dan future producers

## Error Handling & Robustness

- **Per-loan transaction**: kegagalan satu loan tidak mempengaruhi yang lain
- **Job-level try/catch**: sudah ada di `PendingLoanLifecycleService.ExecuteAsync` — exception di-log, loop tetap jalan
- **Unique violation = silently skip**: idempoten on retry
- **Logging per kategori** per run:
  - Info: `"Dikirim {Count} reminder H-3"` / H-1 / Overdue
  - Error per-loan: include `loan_id` untuk debug

## Testing Plan

### Unit Tests (`LoanRepo` / `NotificationRepo`)

- Window query boundaries:
  - DueDate persis `now + 3 days` → masuk H-3 (inclusive `BETWEEN`)
  - DueDate `now + 3 days + 1 second` → tidak masuk H-3
  - DueDate `now + 1 day` → masuk H-1 (dan H-3, valid)
- Privileged user di-skip
- Returned loan di-skip
- `NotificationRepo.MarkAsRead` enforce ownership (user lain tidak bisa mark)

### Integration Tests

- Seed: 3 loans dengan DueDate berbeda (di luar window, di H-3 window, di H-1 window)
- Run job → assert hanya yang di window dapat row di `loan_reminders` + `notifications`
- Run job lagi → tidak ada duplikat (idempotency)
- Extension flow: ubah DueDate ke +7 hari → run job → reminder H-3/H-1 baru bisa kirim (snapshot beda)
- Overdue: seed loan DueDate -1d, -7d, -14d, -15d → assert -15d tidak dapat reminder (di luar cap)
- Overdue idempoten dalam 1 hari: panggil job 2x dalam 1 hari → hanya 1 row Overdue per loan

### Manual Smoke Test

- Login customer → bell muncul tanpa badge
- Trigger job manual (atau wait 1 jam) → badge muncul → klik → notif terlihat → klik notif → redirect ke `/customer/buku-saya?loanId=…` → notif jadi read

## File Changes Summary

### New files
- `Library.Infrastructure/Models/Notification.cs`
- `Library.Infrastructure/Models/LoanReminder.cs`
- `Library.Infrastructure/Repo/NotificationRepo.cs`
- `Library.Infrastructure/Repo/Interfaces/INotificationRepo.cs`
- `Library.Infrastructure/Migrations/<timestamp>_AddNotificationsAndLoanReminders.cs`
- `LibraryManagement.API/Controllers/NotificationsControllerAPI.cs`
- `LibraryManagement.API/DTOs/NotificationDtos.cs`
- `LibraryManagement.Web/library-frontend/components/NotificationBell.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/notifikasi/page.tsx`
- `LibraryManagement.Web/library-frontend/services/notification.ts`
- `LibraryManagement.Web/library-frontend/types/notification.ts`

### Modified files
- `Library.Infrastructure/Models/LibraryDbContext.cs` — DbSet + entity config + snake_case mapping
- `Library.Infrastructure/Repo/LoanRepo.cs` — methods `SendDueReminderH3Async`, `SendDueReminderH1Async`, `SendOverdueRemindersAsync` + email body builders
- `Library.Infrastructure/Repo/Interfaces/ILoanRepo.cs` — tambah 3 method signatures
- `LibraryManagement.API/Services/CleanupExpiredQueueService.cs` (file `PendingLoanLifecycleService`) — tambah 3 pemanggilan di `RunAsync`
- `LibraryManagement.API/Program.cs` — register `INotificationRepo` → `NotificationRepo`
- `LibraryManagement.Web/library-frontend/app/customer/layout.tsx` (atau `components/CustomerSidebar.tsx`) — sisipkan `<NotificationBell />`

## Open Questions / Future Work

- WhatsApp channel — saat gateway siap, tambah `NotificationChannel` enum + extend job dengan `SafeSendWhatsAppAsync`
- Konfigurasi runtime cadence (admin UI) — untuk sekarang konstanta cukup
- Notification preferences per user (opt-out per type) — defer sampai ada permintaan
