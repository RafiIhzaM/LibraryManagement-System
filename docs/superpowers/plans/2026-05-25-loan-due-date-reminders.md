# Loan Due-Date Reminders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kirim reminder H-3 / H-1 / Overdue (cap 14 hari) untuk loan Active via email + in-app notification generic, dipicu HostedService 1 jam yang sudah ada.

**Architecture:** Tambah dua tabel baru (`notifications` generic + `loan_reminders` audit/idempotency). LoanRepo dapat 3 method job baru yang scan loan dalam window → insert reminder row + notification row dalam transaksi → kirim email best-effort di luar transaksi. Existing `PendingLoanLifecycleService` dipanggil-tambah 3 baris. Frontend dapat NotificationBell di navbar customer + halaman list penuh.

**Tech Stack:** .NET 8, EF Core 8 (Npgsql), PostgreSQL, Next.js 14 App Router, TypeScript, Tailwind v4, lucide-react.

**Testing pragma:** Codebase **tidak punya test project**. Tasks pakai manual verification: `dotnet build` (compile), Swagger UI (API endpoints), trigger job via mengubah const interval sementara atau manual seed data + tunggu, dan UI smoke test di browser. Setup test project = scope expansion, dilakukan terpisah jika user menginginkan.

**Spec:** `docs/superpowers/specs/2026-05-25-loan-due-date-reminders-design.md`

---

## File Structure

### New files
- `Library.Infrastructure/Models/Notification.cs` — entity model
- `Library.Infrastructure/Models/LoanReminder.cs` — entity model
- `Library.Infrastructure/Repo/Interfaces/INotificationRepo.cs`
- `Library.Infrastructure/Repo/NotificationRepo.cs`
- `Library.Infrastructure/Migrations/<timestamp>_AddNotificationsAndLoanReminders.cs` — auto-generated
- `LibraryManagement.API/DTOs/NotificationDtos.cs`
- `LibraryManagement.API/Controllers/NotificationsControllerAPI.cs`
- `LibraryManagement.Web/library-frontend/types/notification.ts`
- `LibraryManagement.Web/library-frontend/services/notification.ts`
- `LibraryManagement.Web/library-frontend/components/NotificationBell.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/notifikasi/page.tsx`

### Modified files
- `Library.Infrastructure/Models/LibraryDbContext.cs` — add 2 DbSets + 2 fluent configs
- `Library.Infrastructure/Repo/Interfaces/ILoanRepo.cs` — add 3 method signatures
- `Library.Infrastructure/Repo/LoanRepo.cs` — inject `INotificationRepo`, add 3 job methods + 3 email body builders
- `LibraryManagement.API/Services/CleanupExpiredQueueService.cs` (berisi class `PendingLoanLifecycleService`) — tambah 3 panggilan di `RunAsync`
- `LibraryManagement.API/Program.cs` — register `INotificationRepo`
- `LibraryManagement.Web/library-frontend/app/customer/layout.tsx` — sisipkan `<NotificationBell />` di header

---

## Task 1: Notification entity model

**Files:**
- Create: `Library.Infrastructure/Models/Notification.cs`

- [ ] **Step 1: Create file**

```csharp
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Library.Infrastructure.Models
{
    public class Notification
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [MaxLength(50)]
        public string Type { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Body { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        public bool IsRead { get; set; } = false;

        public DateTime? ReadAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("UserId")]
        public User? User { get; set; }
    }
}
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build Library.Infrastructure/Library.Infrastructure.csproj`
Expected: Build succeeded (0 errors).

- [ ] **Step 3: Commit**

```bash
git add Library.Infrastructure/Models/Notification.cs
git commit -m "feat: add Notification entity model"
```

---

## Task 2: LoanReminder entity model

**Files:**
- Create: `Library.Infrastructure/Models/LoanReminder.cs`

- [ ] **Step 1: Create file**

```csharp
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Library.Infrastructure.Models
{
    public class LoanReminder
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int LoanId { get; set; }

        [Required]
        [MaxLength(20)]
        public string Type { get; set; } = string.Empty; // 'H3' | 'H1' | 'Overdue'

        [Required]
        public DateTime DueDateSnapshot { get; set; }

        public DateTime SentAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("LoanId")]
        public Loan? Loan { get; set; }
    }
}
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build Library.Infrastructure/Library.Infrastructure.csproj`
Expected: Build succeeded.

- [ ] **Step 3: Commit**

```bash
git add Library.Infrastructure/Models/LoanReminder.cs
git commit -m "feat: add LoanReminder entity model"
```

---

## Task 3: Wire DbContext + create migration + apply

**Files:**
- Modify: `Library.Infrastructure/Models/LibraryDbContext.cs`
- Create: `Library.Infrastructure/Migrations/<timestamp>_AddNotificationsAndLoanReminders.cs` (auto-generated)

- [ ] **Step 1: Add DbSets**

Open `Library.Infrastructure/Models/LibraryDbContext.cs`. Setelah baris `public DbSet<BookQueue> BookQueues { get; set; }`, tambahkan:

```csharp
public DbSet<Notification> Notifications { get; set; }

public DbSet<LoanReminder> LoanReminders { get; set; }
```

- [ ] **Step 2: Add fluent configs in OnModelCreating**

Di dalam method `OnModelCreating`, tambahkan dua blok berikut **sebelum** `OnModelCreatingPartial(modelBuilder)` di akhir method (kalau ada — kalau tidak, tepat sebelum penutup `}`):

```csharp
modelBuilder.Entity<Notification>(entity =>
{
    entity.HasKey(e => e.Id).HasName("notifications_pkey");

    entity.ToTable("notifications");

    entity.Property(e => e.Id).HasColumnName("id");
    entity.Property(e => e.UserId).HasColumnName("user_id");
    entity.Property(e => e.Type).HasMaxLength(50).HasColumnName("type");
    entity.Property(e => e.Title).HasMaxLength(200).HasColumnName("title");
    entity.Property(e => e.Body).HasColumnName("body");
    entity.Property(e => e.LinkUrl).HasMaxLength(500).HasColumnName("link_url");
    entity.Property(e => e.IsRead).HasColumnName("is_read").HasDefaultValue(false);
    entity.Property(e => e.ReadAt).HasColumnName("read_at");
    entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

    entity.HasOne(e => e.User)
          .WithMany()
          .HasForeignKey(e => e.UserId)
          .OnDelete(DeleteBehavior.Cascade);

    entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt })
          .HasDatabaseName("ix_notifications_user_unread_created");

    entity.HasIndex(e => new { e.UserId, e.CreatedAt })
          .HasDatabaseName("ix_notifications_user_created");
});

modelBuilder.Entity<LoanReminder>(entity =>
{
    entity.HasKey(e => e.Id).HasName("loan_reminders_pkey");

    entity.ToTable("loan_reminders");

    entity.Property(e => e.Id).HasColumnName("id");
    entity.Property(e => e.LoanId).HasColumnName("loan_id");
    entity.Property(e => e.Type).HasMaxLength(20).HasColumnName("type");
    entity.Property(e => e.DueDateSnapshot).HasColumnName("due_date_snapshot");
    entity.Property(e => e.SentAt).HasColumnName("sent_at").HasDefaultValueSql("now()");

    entity.HasOne(e => e.Loan)
          .WithMany()
          .HasForeignKey(e => e.LoanId)
          .OnDelete(DeleteBehavior.Cascade);

    entity.HasIndex(e => new { e.LoanId, e.Type, e.DueDateSnapshot })
          .IsUnique()
          .HasDatabaseName("ux_loan_reminders_loan_type_snapshot");

    entity.HasIndex(e => new { e.LoanId, e.Type })
          .HasDatabaseName("ix_loan_reminders_loan_type");
});
```

- [ ] **Step 3: Verify compile**

Run: `dotnet build Library.Infrastructure/Library.Infrastructure.csproj`
Expected: Build succeeded.

- [ ] **Step 4: Generate migration**

Run dari root repo:
```
dotnet ef migrations add AddNotificationsAndLoanReminders --project Library.Infrastructure --startup-project LibraryManagement.API
```
Expected: file baru `Library.Infrastructure/Migrations/<timestamp>_AddNotificationsAndLoanReminders.cs` + `.Designer.cs` + `LibraryDbContextModelSnapshot.cs` ter-update. Migration berisi `CreateTable("notifications", ...)` dan `CreateTable("loan_reminders", ...)` dengan indexes.

- [ ] **Step 5: Inspect migration**

Buka file migration yang baru dibuat. Pastikan:
- Tabel `notifications` punya kolom dengan tipe sesuai (e.g., `user_id integer not null`, `title varchar(200) not null`, etc.)
- Tabel `loan_reminders` punya unique index `ux_loan_reminders_loan_type_snapshot`
- Foreign keys ke `users.id` dan `loans.id` dengan `onDelete: ReferentialAction.Cascade`

Jika ada yang salah, edit file migration langsung atau hapus + tweak fluent config + regenerate.

- [ ] **Step 6: Apply migration**

Run:
```
dotnet ef database update --project Library.Infrastructure --startup-project LibraryManagement.API
```
Expected: `Done.` dan dua tabel baru tercipta di Postgres. Verifikasi via psql atau pgAdmin: `\d notifications` dan `\d loan_reminders`.

- [ ] **Step 7: Commit**

```bash
git add Library.Infrastructure/Models/LibraryDbContext.cs Library.Infrastructure/Migrations/
git commit -m "feat: add notifications + loan_reminders tables (migration)"
```

---

## Task 4: INotificationRepo interface

**Files:**
- Create: `Library.Infrastructure/Repo/Interfaces/INotificationRepo.cs`

- [ ] **Step 1: Create file**

```csharp
using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repositories
{
    public interface INotificationRepo
    {
        Task<(List<Notification> Items, int TotalCount, int UnreadCount)> GetPagedAsync(
            int userId, bool unreadOnly, int page, int pageSize);

        Task<int> GetUnreadCountAsync(int userId);

        Task<bool> MarkAsReadAsync(int userId, int notificationId);

        Task<int> MarkAllAsReadAsync(int userId);

        Task<Notification> CreateAsync(int userId, string type, string title, string body, string? linkUrl);
    }
}
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build Library.Infrastructure/Library.Infrastructure.csproj`
Expected: Build succeeded.

- [ ] **Step 3: Commit**

```bash
git add Library.Infrastructure/Repo/Interfaces/INotificationRepo.cs
git commit -m "feat: add INotificationRepo interface"
```

---

## Task 5: NotificationRepo implementation

**Files:**
- Create: `Library.Infrastructure/Repo/NotificationRepo.cs`

- [ ] **Step 1: Create file**

```csharp
using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repositories
{
    public class NotificationRepo : INotificationRepo
    {
        private readonly LibraryDbContext _context;

        public NotificationRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<(List<Notification> Items, int TotalCount, int UnreadCount)> GetPagedAsync(
            int userId, bool unreadOnly, int page, int pageSize)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 100) pageSize = 20;

            var baseQuery = _context.Notifications.Where(n => n.UserId == userId);

            var unreadCount = await baseQuery.CountAsync(n => !n.IsRead);

            var query = unreadOnly ? baseQuery.Where(n => !n.IsRead) : baseQuery;
            var totalCount = await query.CountAsync();

            var items = await query
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, totalCount, unreadCount);
        }

        public Task<int> GetUnreadCountAsync(int userId)
            => _context.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);

        public async Task<bool> MarkAsReadAsync(int userId, int notificationId)
        {
            var notif = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);
            if (notif == null) return false;
            if (notif.IsRead) return true;

            notif.IsRead = true;
            notif.ReadAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<int> MarkAllAsReadAsync(int userId)
        {
            var now = DateTime.UtcNow;
            var unread = await _context.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ToListAsync();

            foreach (var n in unread)
            {
                n.IsRead = true;
                n.ReadAt = now;
            }

            await _context.SaveChangesAsync();
            return unread.Count;
        }

        public async Task<Notification> CreateAsync(int userId, string type, string title, string body, string? linkUrl)
        {
            var notif = new Notification
            {
                UserId = userId,
                Type = type,
                Title = title,
                Body = body,
                LinkUrl = linkUrl,
                IsRead = false,
                CreatedAt = DateTime.UtcNow,
            };
            _context.Notifications.Add(notif);
            await _context.SaveChangesAsync();
            return notif;
        }
    }
}
```

- [ ] **Step 2: Register in DI**

Open `LibraryManagement.API/Program.cs`. Setelah baris `builder.Services.AddScoped<IHelpTicketRepo, HelpTicketRepo>();` (atau di antara repo registrations, sebelum HostedService section), tambahkan:

```csharp
builder.Services.AddScoped<INotificationRepo, NotificationRepo>();
```

- [ ] **Step 3: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors.

- [ ] **Step 4: Commit**

```bash
git add Library.Infrastructure/Repo/NotificationRepo.cs LibraryManagement.API/Program.cs
git commit -m "feat: NotificationRepo implementation + DI"
```

---

## Task 6: Notification DTOs

**Files:**
- Create: `LibraryManagement.API/DTOs/NotificationDtos.cs`

- [ ] **Step 1: Create file**

```csharp
namespace LibraryManagement.API.DTOs
{
    public class NotificationDto
    {
        public int Id { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
        public string? LinkUrl { get; set; }
        public bool IsRead { get; set; }
        public DateTime? ReadAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class NotificationListResponse
    {
        public List<NotificationDto> Items { get; set; } = new();
        public int TotalCount { get; set; }
        public int UnreadCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class UnreadCountResponse
    {
        public int Count { get; set; }
    }

    public class MarkAllResponse
    {
        public int MarkedCount { get; set; }
    }
}
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build LibraryManagement.API/LibraryManagement.API.csproj`
Expected: Build succeeded.

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.API/DTOs/NotificationDtos.cs
git commit -m "feat: add notification DTOs"
```

---

## Task 7: NotificationsController

**Files:**
- Create: `LibraryManagement.API/Controllers/NotificationsControllerAPI.cs`

- [ ] **Step 1: Create file**

```csharp
using System.Security.Claims;
using Library.Infrastructure.Repositories;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.API.Controllers
{
    [ApiController]
    [Route("api/notifications")]
    [Authorize]
    public class NotificationsControllerAPI : ControllerBase
    {
        private readonly INotificationRepo _repo;

        public NotificationsControllerAPI(INotificationRepo repo)
        {
            _repo = repo;
        }

        private int? GetUserId()
        {
            var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst("sub")?.Value
                ?? User.FindFirst("id")?.Value;
            return int.TryParse(idClaim, out var id) ? id : null;
        }

        [HttpGet]
        public async Task<IActionResult> List(
            [FromQuery] bool unreadOnly = false,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var (items, totalCount, unreadCount) = await _repo.GetPagedAsync(userId.Value, unreadOnly, page, pageSize);

            var dto = new NotificationListResponse
            {
                Items = items.Select(n => new NotificationDto
                {
                    Id = n.Id,
                    Type = n.Type,
                    Title = n.Title,
                    Body = n.Body,
                    LinkUrl = n.LinkUrl,
                    IsRead = n.IsRead,
                    ReadAt = n.ReadAt,
                    CreatedAt = n.CreatedAt,
                }).ToList(),
                TotalCount = totalCount,
                UnreadCount = unreadCount,
                Page = page < 1 ? 1 : page,
                PageSize = pageSize,
                TotalPages = pageSize > 0 ? (int)Math.Ceiling((double)totalCount / pageSize) : 0,
            };
            return Ok(dto);
        }

        [HttpGet("unread-count")]
        public async Task<IActionResult> UnreadCount()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var count = await _repo.GetUnreadCountAsync(userId.Value);
            return Ok(new UnreadCountResponse { Count = count });
        }

        [HttpPut("{id:int}/read")]
        public async Task<IActionResult> MarkRead(int id)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var ok = await _repo.MarkAsReadAsync(userId.Value, id);
            if (!ok) return NotFound();
            return NoContent();
        }

        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllRead()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var n = await _repo.MarkAllAsReadAsync(userId.Value);
            return Ok(new MarkAllResponse { MarkedCount = n });
        }
    }
}
```

> **Note:** Pola `GetUserId()` di atas mencoba beberapa claim umum. Cek satu controller existing (mis. `LoansControllerAPI`) untuk pola JWT claim yang dipakai di project ini, dan samakan jika berbeda.

- [ ] **Step 2: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors.

- [ ] **Step 3: Smoke test via Swagger**

1. Start API: `dotnet run --project LibraryManagement.API`
2. Buka `https://localhost:<port>/swagger`
3. Login lewat endpoint login → copy JWT → Authorize
4. Panggil `GET /api/notifications` → expect `200` dengan `items: []`, `unreadCount: 0`
5. Panggil `GET /api/notifications/unread-count` → expect `{ count: 0 }`
6. Stop API.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.API/Controllers/NotificationsControllerAPI.cs
git commit -m "feat: add notifications API controller"
```

---

## Task 8: LoanRepo — inject INotificationRepo + email body builders

**Files:**
- Modify: `Library.Infrastructure/Repo/LoanRepo.cs`

- [ ] **Step 1: Update constructor and field**

Di `LoanRepo.cs`, tambahkan field dan parameter constructor:

```csharp
private readonly INotificationRepo _notificationRepo;
```

Ubah constructor existing menjadi:
```csharp
public LoanRepo(
    LibraryDbContext context,
    IEmailService emailService,
    INotificationRepo notificationRepo,
    ILogger<LoanRepo>? logger = null)
{
    _context = context;
    _emailService = emailService;
    _notificationRepo = notificationRepo;
    _logger = logger;
}
```

- [ ] **Step 2: Tambah konstanta cap overdue**

Setelah baris `private const int ReminderBeforeDays = 2;` (sekitar baris 23), tambahkan:

```csharp
private const int OverdueReminderCapDays = 14;
```

- [ ] **Step 3: Tambah 3 email body builders**

Setelah method `BuildReminderEmailBody` (sekitar baris 88-110), tambahkan tiga method statis baru:

```csharp
private static string BuildDueReminderH3Body(string userName, string bookTitle, DateTime dueDate)
{
    var dueStr = dueDate.ToLocalTime().ToString("dddd, dd MMMM yyyy");
    return $@"
        <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
            <h2 style='color:#C89B7B;margin-top:0;'>Titik Pandang</h2>
            <p>Halo <b>{userName}</b>,</p>
            <p>Buku <b>{bookTitle}</b> yang sedang Anda pinjam akan jatuh tempo dalam <b>3 hari</b>.</p>
            <div style='background:#fef3c7;border-left:4px solid #f59e0b;padding:12px 16px;margin:12px 0;font-size:15px;'>
                Tenggat: <b>{dueStr}</b>
            </div>
            <p>Mohon siapkan buku untuk dikembalikan, atau ajukan perpanjangan via dashboard sebelum tenggat.</p>
            <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis. Mohon tidak membalas.</p>
        </div>";
}

private static string BuildDueReminderH1Body(string userName, string bookTitle, DateTime dueDate)
{
    var dueStr = dueDate.ToLocalTime().ToString("dddd, dd MMMM yyyy");
    return $@"
        <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
            <h2 style='color:#C89B7B;margin-top:0;'>Titik Pandang</h2>
            <p>Halo <b>{userName}</b>,</p>
            <p><b>Besok</b> adalah tenggat pengembalian buku <b>{bookTitle}</b>.</p>
            <div style='background:#fee2e2;border-left:4px solid #ef4444;padding:12px 16px;margin:12px 0;font-size:15px;'>
                Tenggat: <b>{dueStr}</b>
            </div>
            <p>Mohon segera kembalikan ke perpustakaan atau ajukan perpanjangan via dashboard.</p>
            <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis. Mohon tidak membalas.</p>
        </div>";
}

private static string BuildOverdueReminderBody(string userName, string bookTitle, DateTime dueDate, int daysOverdue)
{
    var dueStr = dueDate.ToLocalTime().ToString("dddd, dd MMMM yyyy");
    return $@"
        <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
            <h2 style='color:#C89B7B;margin-top:0;'>Titik Pandang</h2>
            <p>Halo <b>{userName}</b>,</p>
            <p>Buku <b>{bookTitle}</b> sudah <b>terlambat {daysOverdue} hari</b> dari tenggat pengembalian.</p>
            <div style='background:#fee2e2;border-left:4px solid #ef4444;padding:12px 16px;margin:12px 0;font-size:15px;'>
                Tenggat: <b>{dueStr}</b>
            </div>
            <p>Mohon segera kembalikan ke perpustakaan untuk menghindari sanksi lebih lanjut.</p>
            <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis. Mohon tidak membalas.</p>
        </div>";
}
```

- [ ] **Step 4: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors. (LoanRepo constructor sudah diperbarui, DI akan otomatis resolve via registration Task 5.)

- [ ] **Step 5: Commit**

```bash
git add Library.Infrastructure/Repo/LoanRepo.cs
git commit -m "feat: LoanRepo accepts INotificationRepo + due reminder email templates"
```

---

## Task 9: LoanRepo — H-3 reminder method

**Files:**
- Modify: `Library.Infrastructure/Repo/LoanRepo.cs`
- Modify: `Library.Infrastructure/Repo/Interfaces/ILoanRepo.cs`

- [ ] **Step 1: Add interface signatures**

Open `Library.Infrastructure/Repo/Interfaces/ILoanRepo.cs`. Di bawah baris `Task<int> AutoExpirePostponedLoansAsync();`, tambahkan:

```csharp
Task<int> SendDueReminderH3Async();
Task<int> SendDueReminderH1Async();
Task<int> SendOverdueRemindersAsync();
```

- [ ] **Step 2: Implement H-3 method**

Di `LoanRepo.cs`, **setelah** method `SendPendingReminderEmailsAsync` (sekitar baris 896), tambahkan:

```csharp
public async Task<int> SendDueReminderH3Async()
{
    var now = DateTime.UtcNow;
    var windowEnd = now.AddDays(3);

    // Active loans dengan DueDate dalam 0..3 hari yang belum dapat reminder H3 untuk DueDate ini
    var candidates = await _context.Loans
        .Include(l => l.Book)
        .Include(l => l.User)
        .Where(l => l.Status == "Active"
            && l.DueDate != null
            && l.DueDate >= now
            && l.DueDate <= windowEnd
            && l.User != null && !l.User.IsPrivileged
            && !_context.LoanReminders.Any(r =>
                r.LoanId == l.Id && r.Type == "H3" && r.DueDateSnapshot == l.DueDate))
        .ToListAsync();

    if (candidates.Count == 0) return 0;

    int sent = 0;
    foreach (var loan in candidates)
    {
        await using var tx = await _context.Database.BeginTransactionAsync();
        try
        {
            var dueDate = loan.DueDate!.Value;
            _context.LoanReminders.Add(new LoanReminder
            {
                LoanId = loan.Id,
                Type = "H3",
                DueDateSnapshot = dueDate,
                SentAt = now,
            });

            await _notificationRepo.CreateAsync(
                loan.UserId,
                "LoanReminderH3",
                $"Buku '{loan.Book!.Title}' jatuh tempo dalam 3 hari",
                $"Tenggat pengembalian: {dueDate.ToLocalTime():dddd, dd MMMM yyyy}. Siapkan untuk dikembalikan atau ajukan perpanjangan.",
                $"/customer/buku-saya?loanId={loan.Id}");

            await _context.SaveChangesAsync();
            await tx.CommitAsync();
            sent++;

            await SafeSendEmailAsync(
                loan.User!.Email,
                $"Pengingat: Buku '{loan.Book.Title}' jatuh tempo dalam 3 hari",
                BuildDueReminderH3Body(loan.User.FullName, loan.Book.Title, dueDate));
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger?.LogError(ex, "Gagal kirim H3 reminder untuk loan {LoanId}", loan.Id);
        }
    }

    return sent;
}
```

- [ ] **Step 3: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors (interface masih punya 2 method belum diimplement, tapi `dotnet build` akan gagal karena `SendDueReminderH1Async` dan `SendOverdueRemindersAsync` belum ada di class).

**Workaround sementara**: untuk lolos compile di task ini, tambahkan stub `throw new NotImplementedException();` untuk dua method lain — TAPI cleanest: skip step compile di sini, kerjakan Task 10 dan Task 11 sekaligus, lalu compile.

**Pilih option B**: jangan compile sekarang, langsung lanjut Task 10.

- [ ] **Step 4: (skip commit, lanjut Task 10)**

---

## Task 10: LoanRepo — H-1 reminder method

**Files:**
- Modify: `Library.Infrastructure/Repo/LoanRepo.cs`

- [ ] **Step 1: Implement H-1 method**

Di `LoanRepo.cs`, **setelah** method `SendDueReminderH3Async` yang baru dibuat, tambahkan:

```csharp
public async Task<int> SendDueReminderH1Async()
{
    var now = DateTime.UtcNow;
    var windowEnd = now.AddDays(1);

    var candidates = await _context.Loans
        .Include(l => l.Book)
        .Include(l => l.User)
        .Where(l => l.Status == "Active"
            && l.DueDate != null
            && l.DueDate >= now
            && l.DueDate <= windowEnd
            && l.User != null && !l.User.IsPrivileged
            && !_context.LoanReminders.Any(r =>
                r.LoanId == l.Id && r.Type == "H1" && r.DueDateSnapshot == l.DueDate))
        .ToListAsync();

    if (candidates.Count == 0) return 0;

    int sent = 0;
    foreach (var loan in candidates)
    {
        await using var tx = await _context.Database.BeginTransactionAsync();
        try
        {
            var dueDate = loan.DueDate!.Value;
            _context.LoanReminders.Add(new LoanReminder
            {
                LoanId = loan.Id,
                Type = "H1",
                DueDateSnapshot = dueDate,
                SentAt = now,
            });

            await _notificationRepo.CreateAsync(
                loan.UserId,
                "LoanReminderH1",
                $"Besok jatuh tempo: '{loan.Book!.Title}'",
                $"Tenggat besok ({dueDate.ToLocalTime():dddd, dd MMMM yyyy}). Segera kembalikan atau perpanjang.",
                $"/customer/buku-saya?loanId={loan.Id}");

            await _context.SaveChangesAsync();
            await tx.CommitAsync();
            sent++;

            await SafeSendEmailAsync(
                loan.User!.Email,
                $"Besok jatuh tempo: '{loan.Book.Title}'",
                BuildDueReminderH1Body(loan.User.FullName, loan.Book.Title, dueDate));
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger?.LogError(ex, "Gagal kirim H1 reminder untuk loan {LoanId}", loan.Id);
        }
    }

    return sent;
}
```

- [ ] **Step 2: (skip commit, lanjut Task 11 untuk compile akhir)**

---

## Task 11: LoanRepo — Overdue reminder method

**Files:**
- Modify: `Library.Infrastructure/Repo/LoanRepo.cs`

- [ ] **Step 1: Implement Overdue method**

Di `LoanRepo.cs`, **setelah** method `SendDueReminderH1Async`, tambahkan:

```csharp
public async Task<int> SendOverdueRemindersAsync()
{
    var now = DateTime.UtcNow;
    var capStart = now.AddDays(-OverdueReminderCapDays);
    var todayStart = new DateTime(now.Year, now.Month, now.Day, 0, 0, 0, DateTimeKind.Utc);

    var candidates = await _context.Loans
        .Include(l => l.Book)
        .Include(l => l.User)
        .Where(l => l.Status == "Active"
            && l.DueDate != null
            && l.DueDate < now
            && l.DueDate >= capStart
            && l.User != null && !l.User.IsPrivileged
            && !_context.LoanReminders.Any(r =>
                r.LoanId == l.Id && r.Type == "Overdue" && r.DueDateSnapshot >= todayStart))
        .ToListAsync();

    if (candidates.Count == 0) return 0;

    int sent = 0;
    foreach (var loan in candidates)
    {
        await using var tx = await _context.Database.BeginTransactionAsync();
        try
        {
            var dueDate = loan.DueDate!.Value;
            var daysOverdue = (int)Math.Max(1, Math.Ceiling((now - dueDate).TotalDays));

            _context.LoanReminders.Add(new LoanReminder
            {
                LoanId = loan.Id,
                Type = "Overdue",
                DueDateSnapshot = todayStart,
                SentAt = now,
            });

            await _notificationRepo.CreateAsync(
                loan.UserId,
                "LoanOverdue",
                $"Terlambat {daysOverdue} hari — kembalikan '{loan.Book!.Title}'",
                $"Buku sudah terlambat {daysOverdue} hari dari tenggat ({dueDate.ToLocalTime():dd MMMM yyyy}). Segera kembalikan untuk menghindari sanksi.",
                $"/customer/buku-saya?loanId={loan.Id}");

            await _context.SaveChangesAsync();
            await tx.CommitAsync();
            sent++;

            await SafeSendEmailAsync(
                loan.User!.Email,
                $"Terlambat {daysOverdue} hari — segera kembalikan '{loan.Book.Title}'",
                BuildOverdueReminderBody(loan.User.FullName, loan.Book.Title, dueDate, daysOverdue));
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger?.LogError(ex, "Gagal kirim Overdue reminder untuk loan {LoanId}", loan.Id);
        }
    }

    return sent;
}
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors.

- [ ] **Step 3: Commit (gabungan Task 9 + 10 + 11)**

```bash
git add Library.Infrastructure/Repo/LoanRepo.cs Library.Infrastructure/Repo/Interfaces/ILoanRepo.cs
git commit -m "feat: LoanRepo due reminder methods (H-3, H-1, overdue) with idempotency"
```

---

## Task 12: Wire job into PendingLoanLifecycleService

**Files:**
- Modify: `LibraryManagement.API/Services/CleanupExpiredQueueService.cs` (berisi class `PendingLoanLifecycleService`)

- [ ] **Step 1: Tambah pemanggilan di RunAsync**

Buka file. Di method `RunAsync`, **setelah** baris `var resumed = await loanRepo.AutoExpirePostponedLoansAsync(); if (...) _logger.LogInformation("Auto-resume ...");`, tambahkan:

```csharp
var h3 = await loanRepo.SendDueReminderH3Async();
if (h3 > 0)
    _logger.LogInformation("Dikirim {Count} reminder H-3.", h3);

var h1 = await loanRepo.SendDueReminderH1Async();
if (h1 > 0)
    _logger.LogInformation("Dikirim {Count} reminder H-1.", h1);

var od = await loanRepo.SendOverdueRemindersAsync();
if (od > 0)
    _logger.LogInformation("Dikirim {Count} reminder Overdue.", od);
```

- [ ] **Step 2: Verify compile**

Run: `dotnet build`
Expected: 3 projects, 0 errors.

- [ ] **Step 3: Smoke test (manual, opsional sebelum frontend ada)**

1. Di DB, seed manual: pilih satu Active loan tanpa `IsPrivileged`, ubah `DueDate` jadi `NOW() + INTERVAL '2 days'` (masuk window H-3).
2. Untuk speed test: ubah `_interval = TimeSpan.FromHours(1);` jadi `TimeSpan.FromSeconds(30)` sementara di `PendingLoanLifecycleService.cs`.
3. Start API: `dotnet run --project LibraryManagement.API`
4. Tunggu ~30 detik. Lihat log → harus muncul `"Dikirim 1 reminder H-3."`
5. Cek DB: `SELECT * FROM loan_reminders;` → ada 1 row type `H3`. `SELECT * FROM notifications;` → ada 1 row type `LoanReminderH3`.
6. Tunggu 30 detik lagi → log TIDAK menambah (idempotent).
7. **Penting**: kembalikan `_interval` ke `TimeSpan.FromHours(1)` sebelum commit.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.API/Services/CleanupExpiredQueueService.cs
git commit -m "feat: wire due-date reminders into PendingLoanLifecycleService"
```

---

## Task 13: Frontend — notification types

**Files:**
- Create: `LibraryManagement.Web/library-frontend/types/notification.ts`

- [ ] **Step 1: Create file**

```typescript
export type NotificationType =
  | "LoanReminderH3"
  | "LoanReminderH1"
  | "LoanOverdue"
  | string; // forward-compat untuk type baru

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
```

- [ ] **Step 2: Verify compile**

Run dari `library-frontend/`: `npx tsc --noEmit`
Expected: `No errors found`.

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/types/notification.ts
git commit -m "feat(fe): notification types"
```

---

## Task 14: Frontend — notification service

**Files:**
- Create: `LibraryManagement.Web/library-frontend/services/notification.ts`

- [ ] **Step 1: Create file**

```typescript
import { API_BASE_URL } from "./base";
import type {
  NotificationListResponse,
  UnreadCountResponse,
  MarkAllResponse,
} from "@/types/notification";

const URL = `${API_BASE_URL}/notifications`;

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getNotifications = async (
  unreadOnly = false,
  page = 1,
  pageSize = 20
): Promise<NotificationListResponse> => {
  const query = new URLSearchParams({
    unreadOnly: String(unreadOnly),
    page: String(page),
    pageSize: String(pageSize),
  });
  const res = await fetch(`${URL}?${query.toString()}`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal memuat notifikasi: ${res.status}`);
  return res.json();
};

export const getUnreadCount = async (): Promise<UnreadCountResponse> => {
  const res = await fetch(`${URL}/unread-count`, {
    cache: "no-store",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal memuat unread count: ${res.status}`);
  return res.json();
};

export const markNotificationRead = async (id: number): Promise<void> => {
  const res = await fetch(`${URL}/${id}/read`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal mark read: ${res.status}`);
};

export const markAllNotificationsRead = async (): Promise<MarkAllResponse> => {
  const res = await fetch(`${URL}/read-all`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(`Gagal mark all read: ${res.status}`);
  return res.json();
};
```

> **Note**: Cek `services/base.ts` untuk pastikan `API_BASE_URL` di-export. Jika nama berbeda (mis. `BASE_URL`), sesuaikan import.

- [ ] **Step 2: Verify compile**

Run: `npx tsc --noEmit`
Expected: `No errors found`.

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/services/notification.ts
git commit -m "feat(fe): notification API service"
```

---

## Task 15: Frontend — NotificationBell component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/NotificationBell.tsx`

- [ ] **Step 1: Create file**

```typescript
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
        /* revert silently or ignore */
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
```

- [ ] **Step 2: Verify compile**

Run: `npx tsc --noEmit`
Expected: `No errors found`.

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/NotificationBell.tsx
git commit -m "feat(fe): NotificationBell component"
```

---

## Task 16: Integrate NotificationBell into customer layout

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/layout.tsx`

- [ ] **Step 1: Import component**

Buka `app/customer/layout.tsx`. Tambahkan import di bagian atas:

```typescript
import NotificationBell from "@/components/NotificationBell";
```

- [ ] **Step 2: Sisipkan di header**

Cari elemen header customer (biasanya berisi profile dropdown). Sisipkan `<NotificationBell />` **sebelum** profile dropdown / avatar element. Contoh integrasi (sesuaikan dengan struktur JSX existing):

```tsx
<div className="flex items-center gap-3">
  <NotificationBell />
  {/* existing profile dropdown */}
  <div ref={dropdownRef} className="relative">
    ...
  </div>
</div>
```

> **Jika layout existing tidak punya container flex untuk header items**, bungkus elemen profile yang sudah ada bersama `<NotificationBell />` dalam satu `<div className="flex items-center gap-3">`.

- [ ] **Step 3: Verify compile**

Run: `npx tsc --noEmit`
Expected: `No errors found`.

- [ ] **Step 4: Smoke test di browser**

1. Start API + frontend
2. Login sebagai customer yang punya notif di DB (seed dari Task 12, atau buat manual)
3. Buka `/customer/dashboard` (atau halaman customer lain)
4. Bell harus muncul di header dengan badge `1`
5. Klik bell → panel muncul, list 1 notif dengan icon Clock + title H-3
6. Klik notif → navigate ke `/customer/buku-saya?loanId=...`, notif terhapus dari unread
7. Kembali ke halaman customer, bell badge kosong
8. Jalankan job lagi → notif baru muncul, klik "Tandai semua dibaca" → semua jadi read

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/layout.tsx
git commit -m "feat(fe): wire NotificationBell into customer layout"
```

---

## Task 17: Full notifications page

**Files:**
- Create: `LibraryManagement.Web/library-frontend/app/customer/notifikasi/page.tsx`

- [ ] **Step 1: Create file**

```typescript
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
```

- [ ] **Step 2: Verify compile**

Run: `npx tsc --noEmit`
Expected: `No errors found`.

- [ ] **Step 3: Smoke test**

1. Buka `/customer/notifikasi` (lewat link "Lihat semua" di bell, atau langsung URL)
2. List notif muncul dengan format card
3. Toggle "Belum dibaca" → hanya unread muncul
4. Klik notif → navigate + mark read
5. Pagination muncul jika ada >20 notif
6. Tombol "Tandai semua" works

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/notifikasi/page.tsx
git commit -m "feat(fe): full notifications page with filter & pagination"
```

---

## Task 18: End-to-end manual smoke test

- [ ] **Step 1: Reset environment**

1. Pastikan `_interval` di `PendingLoanLifecycleService` = `TimeSpan.FromHours(1)` (kembalikan dari Task 12 step 7)
2. Bersihkan tabel test: `DELETE FROM loan_reminders; DELETE FROM notifications;`

- [ ] **Step 2: Seed scenarios**

Pilih 4 Active loan (atau buat baru), set DueDate via SQL:
```sql
-- H-3 window: 2 hari ke depan
UPDATE loans SET due_date = NOW() + INTERVAL '2 days' WHERE id = <id1>;
-- H-1 window: 12 jam ke depan
UPDATE loans SET due_date = NOW() + INTERVAL '12 hours' WHERE id = <id2>;
-- Overdue 3 hari
UPDATE loans SET due_date = NOW() - INTERVAL '3 days' WHERE id = <id3>;
-- Overdue 20 hari (di luar cap, tidak boleh kena reminder)
UPDATE loans SET due_date = NOW() - INTERVAL '20 days' WHERE id = <id4>;
```

Pastikan user untuk loan-loan tersebut **bukan IsPrivileged**.

- [ ] **Step 3: Trigger job manual**

Cara cepat: ubah `_interval` ke `TimeSpan.FromSeconds(15)` sementara, restart API, tunggu 15 detik, kembalikan setelah verifikasi.

- [ ] **Step 4: Verifikasi DB**

```sql
SELECT loan_id, type FROM loan_reminders ORDER BY loan_id, type;
```
Expected rows:
- `<id1>` → `H3` (mungkin juga `H1` jika 2 hari ≤ 1 day false → seharusnya hanya H3)
- `<id2>` → `H3` dan `H1` (12 jam ≤ 1 day → masuk H1; juga ≤ 3 day → masuk H3)
- `<id3>` → `Overdue`
- `<id4>` → tidak ada (>14 hari)

```sql
SELECT user_id, type, title FROM notifications ORDER BY user_id, type;
```
Expected 4 rows total (H3 untuk id1, H3+H1 untuk id2, Overdue untuk id3).

- [ ] **Step 5: Verifikasi idempotency**

Tunggu 1 cycle lagi → tidak ada penambahan row di `loan_reminders` maupun `notifications`.

- [ ] **Step 6: Verifikasi UI**

1. Login sebagai user `<id1>` → bell badge `1` → buka panel → notif H-3 muncul → klik → navigate
2. Login sebagai user `<id3>` → bell badge `1` → notif Overdue (red icon) muncul

- [ ] **Step 7: Verifikasi email (jika SMTP terhubung di Dev)**

Cek inbox user untuk 3 user pertama → email sesuai template (H-3 kuning, H-1 merah, Overdue merah).

- [ ] **Step 8: Verifikasi extension flow**

1. Untuk loan `<id1>`, ajukan extension request → admin approve → DueDate maju (mis. +7 hari, jadi 9 hari ke depan)
2. Tunggu 1 cycle → tidak ada reminder baru (di luar window 3 hari)
3. Update manual: `UPDATE loans SET due_date = NOW() + INTERVAL '2 days' WHERE id = <id1>;`
4. Tunggu 1 cycle → **harus** muncul row H3 baru (snapshot beda dari yang lama)

- [ ] **Step 9: Reset interval**

Kembalikan `_interval = TimeSpan.FromHours(1)` jika sempat diubah.

- [ ] **Step 10: Final commit (jika ada cleanup)**

Tidak ada perubahan kode di task ini, kecuali jika ada interval yang lupa dikembalikan:
```bash
git add LibraryManagement.API/Services/CleanupExpiredQueueService.cs
git commit -m "chore: restore HostedService interval to 1h"
```

---

## Done

Setelah semua task selesai:
- 2 tabel baru (`notifications`, `loan_reminders`)
- 1 repo baru (`NotificationRepo`)
- 3 method job baru di `LoanRepo`
- 1 controller baru (4 endpoints)
- 1 component bell + 1 halaman full list
- HostedService existing diperpanjang dengan 3 panggilan

Fitur reminder due-date untuk Active loan **siap untuk QA**.
