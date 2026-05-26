using Library.Core.Exceptions;
using Library.Core.Helpers;
using Library.Core.Interfaces;
using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Library.Infrastructure.Repositories
{
    public class LoanRepo : ILoanRepo
    {
        private readonly LibraryDbContext _context;
        private readonly IEmailService _emailService;
        private readonly INotificationRepo _notificationRepo;
        private readonly ILogger<LoanRepo>? _logger;

        private const int LoanDurationDays = 21;
        private const int ExtensionDurationDays = 7;
        private const int MaxExtensions = 2;
        private const int MaxActiveLoans = 3;
        private const int MaxQueuePerBook = 3;
        private const int PendingPickupDays = 7;
        private const int PenaltyDays = 3;
        private const int ReminderBeforeDays = 2;
        private const int OverdueReminderCapDays = 14;
        // Worst case loan cycle: 21 normal + 14 (2x extension)
        private const int WorstCaseLoanDays = 35;
        private const int MinPostponeDays = 1;
        private const int MaxPostponeDays = 3;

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

        // ===== Helpers =====

        private static void EnsureNotPenalized(User user)
        {
            if (user.PenaltyUntil.HasValue && user.PenaltyUntil.Value > DateTime.UtcNow)
            {
                var until = user.PenaltyUntil.Value.ToLocalTime().ToString("dd MMM yyyy HH:mm");
                throw new BusinessRuleException($"Anda sedang dalam masa penalti hingga {until}. Tidak bisa meminjam atau masuk antrian.");
            }
        }

        // Fire-and-forget: kirim email di background agar response API tidak terblokir SMTP (~2-5 detik).
        // Caller boleh tetap pakai `await SafeSendEmailAsync(...)` — task ini langsung selesai.
        private Task SafeSendEmailAsync(string toEmail, string subject, string body)
        {
            var emailService = _emailService;
            var logger = _logger;
            _ = Task.Run(async () =>
            {
                try
                {
                    await emailService.SendEmailAsync(toEmail, subject, body);
                }
                catch (Exception ex)
                {
                    logger?.LogError(ex, "Gagal mengirim email ke {Email}", toEmail);
                }
            });
            return Task.CompletedTask;
        }

        private static string BuildPickupEmailBody(string userName, string bookTitle, DateTime pickupDeadline, bool fromQueue)
        {
            var deadlineStr = pickupDeadline.ToLocalTime().ToString("dddd, dd MMMM yyyy HH:mm");
            var introLine = fromQueue
                ? $"Kabar baik! Buku <b>{bookTitle}</b> yang Anda antri sekarang sudah tersedia."
                : $"Permintaan pinjam buku <b>{bookTitle}</b> telah kami terima.";

            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
                    <h2 style='color:#C89B7B;margin-top:0;'>Ttik Pandang</h2>
                    <p>Halo <b>{userName}</b>,</p>
                    <p>{introLine}</p>
                    <p>Silakan datang ke perpustakaan untuk mengambil buku Anda sebelum:</p>
                    <div style='background:#fef3c7;border-left:4px solid #f59e0b;padding:12px 16px;margin:12px 0;font-size:15px;'>
                    <b>Batas pengambilan:</b> {deadlineStr}
                    </div>
                    <p>Jika buku tidak diambil dalam <b>{PendingPickupDays} hari</b>, permintaan akan otomatis dibatalkan dan akun Anda akan terkena penalti <b>{PenaltyDays} hari</b> (tidak dapat meminjam atau masuk antrian).</p>
                    <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis oleh sistem. Mohon tidak membalas email ini.</p>
                </div>";
        }

        private static string BuildReminderEmailBody(string userName, string bookTitle, DateTime pickupDeadline, int daysLeft)
        {
            var deadlineStr = pickupDeadline.ToLocalTime().ToString("dddd, dd MMMM yyyy HH:mm");
            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
                  <h2 style='color:#dc2626;margin-top:0;'>Pengingat Pengambilan Buku</h2>
                  <p>Halo <b>{userName}</b>,</p>
                  <p>Ini adalah pengingat bahwa buku <b>{bookTitle}</b> yang sudah Anda pesan harus segera diambil.</p>
                  <div style='background:#fee2e2;border-left:4px solid #dc2626;padding:12px 16px;margin:12px 0;'>
                    <b>Sisa waktu: {daysLeft} hari</b><br/>
                    Batas pengambilan: {deadlineStr}
                  </div>
                  <p>Jika tidak diambil sebelum batas waktu, permintaan akan dibatalkan otomatis dan akun Anda akan terkena penalti <b>{PenaltyDays} hari</b>.</p>
                  <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis oleh sistem.</p>
                </div>";
        }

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

        private static string BuildRejectionEmailBody(string userName, string bookTitle, DateTime borrowDate, string reason, bool automatic)
        {
            var dateStr = borrowDate.ToLocalTime().ToString("dd MMMM yyyy HH:mm");
            var safeReason = System.Net.WebUtility.HtmlEncode(reason).Replace("\n", "<br/>");
            var headline = automatic ? "Permintaan Peminjaman Dibatalkan" : "Permintaan Peminjaman Ditolak";
            var introLine = automatic
                ? $"Permintaan peminjaman buku <b>{bookTitle}</b> yang Anda ajukan pada {dateStr} telah <b>dibatalkan otomatis</b> oleh sistem."
                : $"Mohon maaf, permintaan peminjaman buku <b>{bookTitle}</b> yang Anda ajukan pada {dateStr} <b>ditolak</b> oleh admin perpustakaan.";

            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
                  <h2 style='color:#dc2626;margin-top:0;'>{headline}</h2>
                  <p>Halo <b>{userName}</b>,</p>
                  <p>{introLine}</p>
                  <div style='background:#fef2f2;border-left:4px solid #dc2626;padding:12px 16px;margin:12px 0;font-size:14px;'>
                    <b>Alasan:</b><br/>
                    {safeReason}
                  </div>
                  <p>Stok buku telah dikembalikan. Anda dapat mengajukan peminjaman ulang setelah kondisi memenuhi.</p>
                  <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis oleh sistem. Mohon tidak membalas email ini.</p>
                </div>";
        }

        // ===== Borrow =====

        public async Task<Loan> BorrowBookAsync(int userId, int bookId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) throw new BusinessRuleException("User tidak ditemukan.");
            if (user.Status != "Active") throw new BusinessRuleException("Akun Anda sedang ditangguhkan. Tidak bisa meminjam buku.");

            var book = await _context.Books
                .Include(b => b.BookImages)
                .FirstOrDefaultAsync(b => b.Id == bookId);
            if (book == null) throw new BusinessRuleException("Buku tidak ditemukan.");
            if (book.AvailableStock <= 0) throw new BusinessRuleException("Maaf, stok buku ini sedang habis dipinjam.");

            // Customer khusus bypass semua aturan selama stok masih ada → langsung Active, tanpa DueDate
            if (user.IsPrivileged)
            {
                var nowPriv = DateTime.UtcNow;
                var privLoan = new Loan
                {
                    UserId = userId,
                    BookId = bookId,
                    BorrowDate = nowPriv,
                    DueDate = null,
                    Status = "Active",
                    ReminderSent = false
                };
                _context.Loans.Add(privLoan);
                book.AvailableStock -= 1;
                await _context.SaveChangesAsync();

                privLoan.User = user;
                privLoan.Book = book;
                return privLoan;
            }

            EnsureNotPenalized(user);

            if (book.IsLocked) throw new BusinessRuleException("Buku ini hanya tersedia untuk dibaca di tempat dan tidak dapat dipinjam pulang.");

            var existingLoan = await _context.Loans
                .FirstOrDefaultAsync(l => l.UserId == userId && l.BookId == bookId
                    && (l.Status == "Active" || l.Status == "Pending"));
            if (existingLoan != null)
                throw new BusinessRuleException("Anda sudah memiliki peminjaman aktif atau permintaan yang sedang diproses untuk buku ini.");

            var activeCount = await _context.Loans
                .CountAsync(l => l.UserId == userId && (l.Status == "Active" || l.Status == "Pending"));
            if (activeCount >= MaxActiveLoans)
                throw new BusinessRuleException($"Batas peminjaman tercapai. Anda hanya dapat meminjam maksimal {MaxActiveLoans} buku sekaligus.");

            var now = DateTime.UtcNow;
            var newLoan = new Loan
            {
                UserId = userId,
                BookId = bookId,
                BorrowDate = now,
                DueDate = now.AddDays(LoanDurationDays),
                Status = "Pending",
                ReminderSent = false
            };

            _context.Loans.Add(newLoan);
            book.AvailableStock -= 1;
            await _context.SaveChangesAsync();

            newLoan.User = user;
            newLoan.Book = book;

            var pickupDeadline = now.AddDays(PendingPickupDays);
            await SafeSendEmailAsync(
                user.Email,
                $"Buku '{book.Title}' menunggu pengambilan",
                BuildPickupEmailBody(user.FullName, book.Title, pickupDeadline, fromQueue: false)
            );

            return newLoan;
        }

        public async Task<IEnumerable<Loan>> GetMyLoansAsync(int userId)
        {
            return await _context.Loans
                .Include(l => l.Book).ThenInclude(b => b.BookImages)
                .Include(l => l.ExtensionRequests)
                .Where(l => l.UserId == userId)
                .OrderByDescending(l => l.BorrowDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Loan>> GetAllLoansAsync()
        {
            return await _context.Loans
                .Include(l => l.User)
                .Include(l => l.Book)
                .Include(l => l.ExtensionRequests)
                .OrderByDescending(l => l.BorrowDate)
                .ToListAsync();
        }

        public async Task<PagedResult<Loan>> GetLoansPagedAsync(string status, int page, int pageSize, string? search)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 100) pageSize = 10;

            IQueryable<Loan> query = _context.Loans
                .Include(l => l.User)
                .Include(l => l.Book).ThenInclude(b => b.BookImages)
                .Include(l => l.ExtensionRequests);

            // Tab "Returned" (Riwayat Selesai) menampilkan Returned + Rejected
            query = status == "Returned"
                ? query.Where(l => l.Status == "Returned" || l.Status == "Rejected")
                : query.Where(l => l.Status == status);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(l =>
                    (l.User != null && l.User.FullName.ToLower().Contains(s)) ||
                    (l.Book != null && l.Book.Title.ToLower().Contains(s)));
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(l => l.BorrowDate)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResult<Loan>
            {
                Items = items,
                TotalCount = total,
                PageNumber = page,
                PageSize = pageSize
            };
        }

        public async Task<LoanSummaryResult> GetLoansSummaryAsync()
        {
            var pending = await _context.Loans.CountAsync(l => l.Status == "Pending");
            var postponed = await _context.Loans.CountAsync(l => l.Status == "Postponed");
            var active = await _context.Loans.CountAsync(l => l.Status == "Active");
            var returnedHistory = await _context.Loans.CountAsync(l => l.Status == "Returned" || l.Status == "Rejected");
            var pendingExt = await _context.LoanExtensionRequests.CountAsync(r => r.Status == "Pending");
            var unpaidFines = await _context.Fines.CountAsync(f => f.Status == "Unpaid");
            var queueUsers = await _context.BookQueues.CountAsync(q => q.Status == "Waiting");

            return new LoanSummaryResult
            {
                Pending = pending,
                Postponed = postponed,
                Active = active,
                ReturnedHistory = returnedHistory,
                PendingExtensions = pendingExt,
                UnpaidFines = unpaidFines,
                QueueUsers = queueUsers
            };
        }

        public async Task<Loan> ApproveLoanAsync(int loanId)
        {
            var loan = await _context.Loans.FindAsync(loanId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Pending") throw new BusinessRuleException("Hanya peminjaman berstatus Pending yang bisa disetujui.");

            loan.Status = "Active";
            loan.DueDate = DateTime.UtcNow.AddDays(LoanDurationDays);

            await _context.SaveChangesAsync();
            return loan;
        }

        public async Task<Loan> RejectLoanAsync(int loanId, string reason)
        {
            if (string.IsNullOrWhiteSpace(reason) || reason.Trim().Length < 3)
                throw new BusinessRuleException("Alasan penolakan minimal 3 karakter.");

            var loan = await _context.Loans
                .Include(l => l.Book)
                .Include(l => l.User)
                .FirstOrDefaultAsync(l => l.Id == loanId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Pending") throw new BusinessRuleException("Hanya peminjaman berstatus Pending yang bisa ditolak.");

            await using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                loan.Status = "Rejected";
                loan.Book.AvailableStock += 1;
                await _context.SaveChangesAsync();

                await ProcessNextInQueueAsync(loan.BookId, loan.Book);

                await transaction.CommitAsync();

                if (loan.User != null)
                {
                    await SafeSendEmailAsync(
                        loan.User.Email,
                        $"Peminjaman buku '{loan.Book.Title}' ditolak",
                        BuildRejectionEmailBody(loan.User.FullName, loan.Book.Title, loan.BorrowDate, reason.Trim(), automatic: false)
                    );
                }

                return loan;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<Loan> ReturnLoanAsync(int loanId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .Include(l => l.ExtensionRequests)
                .FirstOrDefaultAsync(l => l.Id == loanId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Active") throw new BusinessRuleException("Buku ini tidak sedang dalam status dipinjam.");

            await using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var returnTime = DateTime.UtcNow;
                var gracePeriod = TimeSpan.FromHours(2);

                loan.Status = "Returned";
                loan.ReturnDate = returnTime;
                loan.Book.AvailableStock += 1;

                var pendingRequest = loan.ExtensionRequests.FirstOrDefault(r => r.Status == "Pending");
                if (pendingRequest != null)
                {
                    pendingRequest.Status = "Rejected";
                    pendingRequest.RejectionReason = "Dibatalkan otomatis karena buku telah dikembalikan.";
                    pendingRequest.ReviewedAt = returnTime;
                }

                // Customer khusus (IsPrivileged) tidak punya DueDate → skip seluruh logika denda
                if (loan.DueDate.HasValue && returnTime > loan.DueDate.Value.ToUniversalTime() + gracePeriod)
                {
                    var dueDate = loan.DueDate.Value.ToUniversalTime();
                    var pausedHours = loan.ExtensionRequests
                        .Where(r => r.CreatedAt > dueDate)
                        .Sum(r =>
                        {
                            var endTime = r.ReviewedAt ?? returnTime;
                            return (endTime - r.CreatedAt).TotalHours;
                        });

                    var overdueSpan = returnTime - dueDate - TimeSpan.FromHours(pausedHours);
                    if (overdueSpan > gracePeriod)
                    {
                        var daysLate = (int)Math.Ceiling(overdueSpan.TotalDays);
                        _context.Fines.Add(new Fine
                        {
                            LoanId = loan.Id,
                            UserId = loan.UserId,
                            Amount = daysLate * 1000m,
                            Status = "Unpaid",
                            CreatedAt = returnTime
                        });
                    }
                }

                await _context.SaveChangesAsync();
                await ProcessNextInQueueAsync(loan.BookId, loan.Book);

                await transaction.CommitAsync();
                return loan;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // ===== Extension Request Flow =====

        public async Task<LoanExtensionRequest> SubmitExtensionRequestAsync(int loanId, int userId, string photoUrl)
        {
            var loan = await _context.Loans
                .Include(l => l.ExtensionRequests)
                .FirstOrDefaultAsync(l => l.Id == loanId);

            if (loan == null || loan.UserId != userId)
                throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Active")
                throw new BusinessRuleException("Hanya peminjaman aktif yang bisa diperpanjang.");
            if (!loan.DueDate.HasValue)
                throw new BusinessRuleException("Peminjaman ini tidak memiliki batas waktu, tidak perlu diperpanjang.");
            if (DateTime.UtcNow > loan.DueDate.Value)
                throw new BusinessRuleException("Tidak bisa memperpanjang buku yang sudah melewati tenggat waktu.");
            if (loan.ExtensionCount >= MaxExtensions)
                throw new BusinessRuleException($"Batas perpanjangan sudah habis. Setiap buku hanya bisa diperpanjang maksimal {MaxExtensions} kali.");
            var pending = loan.ExtensionRequests.FirstOrDefault(r => r.Status == "Pending");
            if (pending != null)
                throw new BusinessRuleException("Anda sudah mengirim permintaan perpanjangan yang masih diproses admin.");

            var request = new LoanExtensionRequest
            {
                LoanId = loanId,
                PhotoUrl = photoUrl,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };
            _context.LoanExtensionRequests.Add(request);
            await _context.SaveChangesAsync();
            return request;
        }

        public async Task<LoanExtensionRequest> ApproveExtensionAsync(int requestId)
        {
            var request = await _context.LoanExtensionRequests
                .Include(r => r.Loan)
                .FirstOrDefaultAsync(r => r.Id == requestId);
            if (request == null) throw new BusinessRuleException("Permintaan perpanjangan tidak ditemukan.");
            if (request.Status != "Pending") throw new BusinessRuleException("Permintaan ini sudah diproses sebelumnya.");
            if (request.Loan.ExtensionCount >= MaxExtensions)
                throw new BusinessRuleException("Batas perpanjangan untuk peminjaman ini sudah habis.");

            request.Status = "Approved";
            request.ReviewedAt = DateTime.UtcNow;
            if (request.Loan.DueDate.HasValue)
                request.Loan.DueDate = request.Loan.DueDate.Value.AddDays(ExtensionDurationDays);
            request.Loan.ExtensionCount += 1;

            await _context.SaveChangesAsync();
            return request;
        }

        public async Task<LoanExtensionRequest> RejectExtensionAsync(int requestId, string reason)
        {
            if (string.IsNullOrWhiteSpace(reason))
                throw new BusinessRuleException("Alasan penolakan wajib diisi.");

            var request = await _context.LoanExtensionRequests.FindAsync(requestId);
            if (request == null) throw new BusinessRuleException("Permintaan perpanjangan tidak ditemukan.");
            if (request.Status != "Pending") throw new BusinessRuleException("Permintaan ini sudah diproses sebelumnya.");

            request.Status = "Rejected";
            request.RejectionReason = reason.Trim();
            request.ReviewedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return request;
        }

        public async Task<IEnumerable<LoanExtensionRequest>> GetPendingExtensionsAsync()
        {
            return await _context.LoanExtensionRequests
                .Include(r => r.Loan).ThenInclude(l => l.User)
                .Include(r => r.Loan).ThenInclude(l => l.Book)
                .Where(r => r.Status == "Pending")
                .OrderBy(r => r.CreatedAt)
                .ToListAsync();
        }

        public async Task<IEnumerable<LoanExtensionRequest>> GetExtensionsForLoanAsync(int loanId)
        {
            return await _context.LoanExtensionRequests
                .Where(r => r.LoanId == loanId)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }

        // ===== Queue Flow =====

        public async Task<BookQueue> JoinQueueAsync(int userId, int bookId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) throw new BusinessRuleException("User tidak ditemukan.");
            if (user.Status != "Active") throw new BusinessRuleException("Akun Anda sedang ditangguhkan. Tidak bisa masuk antrian.");
            if (!user.IsPrivileged) EnsureNotPenalized(user);

            var book = await _context.Books
                .Include(b => b.BookImages)
                .FirstOrDefaultAsync(b => b.Id == bookId);
            if (book == null) throw new BusinessRuleException("Buku tidak ditemukan.");
            if (book.IsLocked && !user.IsPrivileged) throw new BusinessRuleException("Buku ini hanya tersedia untuk dibaca di tempat dan tidak dapat diantri.");
            if (book.AvailableStock > 0)
                throw new BusinessRuleException("Stok buku masih tersedia. Silakan pinjam langsung.");

            var existingLoan = await _context.Loans.AnyAsync(l => l.UserId == userId && l.BookId == bookId
                && (l.Status == "Active" || l.Status == "Pending"));
            if (existingLoan)
                throw new BusinessRuleException("Anda sudah memiliki peminjaman aktif untuk buku ini.");

            var existingQueue = await _context.BookQueues.AnyAsync(q => q.UserId == userId && q.BookId == bookId && q.Status == "Waiting");
            if (existingQueue)
                throw new BusinessRuleException("Anda sudah berada dalam antrian untuk buku ini.");

            var waitingCount = await _context.BookQueues.CountAsync(q => q.BookId == bookId && q.Status == "Waiting");
            if (waitingCount >= MaxQueuePerBook)
                throw new BusinessRuleException("Antrian untuk buku ini sudah penuh.");

            var entry = new BookQueue
            {
                BookId = bookId,
                UserId = userId,
                Status = "Waiting",
                CreatedAt = DateTime.UtcNow,
                // Antrian tidak punya batas waktu user-facing — set jauh ke depan sebagai safety net
                ExpiresAt = DateTime.UtcNow.AddYears(1)
            };

            _context.BookQueues.Add(entry);
            await _context.SaveChangesAsync();

            entry.Book = book;
            entry.User = user;
            return entry;
        }

        public async Task<IEnumerable<BookQueue>> GetMyQueueAsync(int userId)
        {
            return await _context.BookQueues
                .Include(q => q.Book).ThenInclude(b => b.BookImages)
                .Where(q => q.UserId == userId && q.Status == "Waiting")
                .OrderByDescending(q => q.IsPriority)
                .ThenBy(q => q.CreatedAt)
                .ToListAsync();
        }

        public async Task CancelQueueAsync(int queueId, int userId)
        {
            var entry = await _context.BookQueues
                .FirstOrDefaultAsync(q => q.Id == queueId && q.UserId == userId);
            if (entry == null) throw new BusinessRuleException("Antrian tidak ditemukan.");
            if (entry.Status != "Waiting") throw new BusinessRuleException("Antrian ini sudah tidak aktif.");

            entry.Status = "Expired";
            await _context.SaveChangesAsync();
        }

        public async Task<IEnumerable<BookQueue>> GetAllQueuesAsync()
        {
            return await _context.BookQueues
                .Include(q => q.Book).ThenInclude(b => b!.BookImages)
                .Include(q => q.User)
                .Where(q => q.Status == "Waiting")
                .OrderBy(q => q.BookId)
                .ThenByDescending(q => q.IsPriority)
                .ThenBy(q => q.CreatedAt)
                .ToListAsync();
        }

        public async Task RemoveFromQueueByAdminAsync(int queueId, string reason)
        {
            if (string.IsNullOrWhiteSpace(reason) || reason.Trim().Length < 3)
                throw new BusinessRuleException("Alasan minimal 3 karakter.");

            var entry = await _context.BookQueues
                .Include(q => q.Book)
                .Include(q => q.User)
                .FirstOrDefaultAsync(q => q.Id == queueId);
            if (entry == null) throw new BusinessRuleException("Antrian tidak ditemukan.");
            if (entry.Status != "Waiting") throw new BusinessRuleException("Antrian ini sudah tidak aktif.");

            entry.Status = "Expired";
            await _context.SaveChangesAsync();

            if (entry.User != null && entry.Book != null)
            {
                await SafeSendEmailAsync(
                    entry.User.Email,
                    $"Anda dikeluarkan dari antrian buku '{entry.Book.Title}'",
                    BuildQueueRemovalEmail(entry.User.FullName, entry.Book.Title, reason.Trim())
                );
            }
        }

        private static string BuildQueueRemovalEmail(string userName, string bookTitle, string reason)
        {
            var safeReason = System.Net.WebUtility.HtmlEncode(reason).Replace("\n", "<br/>");
            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
                  <h2 style='color:#dc2626;margin-top:0;'>Dikeluarkan dari Antrian</h2>
                  <p>Halo <b>{userName}</b>,</p>
                  <p>Mohon maaf, Anda telah dikeluarkan dari antrian peminjaman buku <b>{bookTitle}</b> oleh admin perpustakaan.</p>
                  <div style='background:#fef2f2;border-left:4px solid #dc2626;padding:12px 16px;margin:12px 0;font-size:14px;'>
                    <b>Alasan:</b><br/>
                    {safeReason}
                  </div>
                  <p>Anda tetap dapat masuk antrian kembali untuk buku ini di lain waktu.</p>
                  <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis oleh sistem.</p>
                </div>";
        }

        // ===== Postpone Flow =====

        public async Task<Loan> PostponeLoanAsync(int loanId, int days, string reason)
        {
            if (days < MinPostponeDays || days > MaxPostponeDays)
                throw new BusinessRuleException($"Durasi penundaan harus antara {MinPostponeDays}-{MaxPostponeDays} hari.");
            if (string.IsNullOrWhiteSpace(reason) || reason.Trim().Length < 3)
                throw new BusinessRuleException("Alasan penundaan minimal 3 karakter.");

            var loan = await _context.Loans
                .Include(l => l.Book)
                .FirstOrDefaultAsync(l => l.Id == loanId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Pending") throw new BusinessRuleException("Hanya peminjaman berstatus Pending yang bisa ditunda.");

            loan.Status = "Postponed";
            loan.PostponedUntil = DateTime.UtcNow.AddDays(days);
            loan.PostponedReason = reason.Trim();
            // Stok tetap dipotong (di-hold untuk user ini selama Postponed)

            await _context.SaveChangesAsync();
            return loan;
        }

        public async Task CancelPostponedByUserAsync(int loanId, int userId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .FirstOrDefaultAsync(l => l.Id == loanId && l.UserId == userId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Postponed") throw new BusinessRuleException("Peminjaman ini tidak sedang ditunda.");

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                loan.Status = "Rejected";
                loan.Book.AvailableStock += 1;
                await _context.SaveChangesAsync();

                await ProcessNextInQueueAsync(loan.BookId, loan.Book);

                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task CancelPendingByUserAsync(int loanId, int userId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .FirstOrDefaultAsync(l => l.Id == loanId && l.UserId == userId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Pending") throw new BusinessRuleException("Hanya peminjaman dengan status Menunggu Pengambilan yang dapat dibatalkan.");

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                loan.Status = "Rejected";
                loan.Book.AvailableStock += 1;
                await _context.SaveChangesAsync();

                await ProcessNextInQueueAsync(loan.BookId, loan.Book);

                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task ReleasePostponedToQueueAsync(int loanId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .Include(l => l.User)
                .FirstOrDefaultAsync(l => l.Id == loanId);
            if (loan == null) throw new BusinessRuleException("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Postponed") throw new BusinessRuleException("Peminjaman ini tidak sedang ditunda.");
            if (loan.Book.IsLocked) throw new BusinessRuleException("Buku ini terkunci dan tidak bisa diantri.");

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                // Tutup Loan Postponed, kembalikan stok
                loan.Status = "Rejected";
                loan.Book.AvailableStock += 1;

                // Buat entry BookQueue dengan priority — akan diproses pertama saat buku tersedia
                var queueEntry = new BookQueue
                {
                    BookId = loan.BookId,
                    UserId = loan.UserId,
                    Status = "Waiting",
                    IsPriority = true,
                    CreatedAt = DateTime.UtcNow,
                    ExpiresAt = DateTime.UtcNow.AddYears(1)
                };
                _context.BookQueues.Add(queueEntry);

                await _context.SaveChangesAsync();
                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<int> AutoExpirePostponedLoansAsync()
        {
            var now = DateTime.UtcNow;
            var expired = await _context.Loans
                .Include(l => l.Book)
                .Where(l => l.Status == "Postponed" && l.PostponedUntil != null && l.PostponedUntil < now)
                .ToListAsync();

            if (expired.Count == 0) return 0;

            foreach (var loan in expired)
            {
                // Reset BorrowDate supaya pickup deadline 7-hari dihitung ulang dari sekarang
                loan.Status = "Pending";
                loan.BorrowDate = now;
                loan.DueDate = now.AddDays(LoanDurationDays);
                loan.PostponedUntil = null;
                loan.PostponedReason = null;
                loan.ReminderSent = false;
            }

            await _context.SaveChangesAsync();
            return expired.Count;
        }

        public async Task<BookQueueStatus> GetBookQueueStatusAsync(int bookId, int? userId)
        {
            var book = await _context.Books.FindAsync(bookId);
            if (book == null) throw new BusinessRuleException("Buku tidak ditemukan.");

            var waitingEntries = await _context.BookQueues
                .Where(q => q.BookId == bookId && q.Status == "Waiting")
                .OrderBy(q => q.CreatedAt)
                .ToListAsync();

            int? userPosition = null;
            bool isUserQueued = false;
            DateTime? penaltyUntil = null;

            if (userId.HasValue)
            {
                var userEntry = waitingEntries.FirstOrDefault(q => q.UserId == userId.Value);
                if (userEntry != null)
                {
                    isUserQueued = true;
                    userPosition = waitingEntries.IndexOf(userEntry) + 1;
                }

                var user = await _context.Users.FindAsync(userId.Value);
                if (user?.PenaltyUntil.HasValue == true && user.PenaltyUntil.Value > DateTime.UtcNow)
                    penaltyUntil = user.PenaltyUntil.Value;
            }

            int? estimatedDays = null;
            if (userPosition.HasValue)
            {
                estimatedDays = userPosition.Value * WorstCaseLoanDays;
            }

            return new BookQueueStatus
            {
                AvailableStock = book.AvailableStock,
                QueueCount = waitingEntries.Count,
                IsQueueFull = waitingEntries.Count >= MaxQueuePerBook,
                IsUserQueued = isUserQueued,
                UserPosition = userPosition,
                EstimatedWaitDays = estimatedDays,
                PenaltyUntil = penaltyUntil
            };
        }

        // ===== Background Service Operations =====

        public async Task<int> AutoCancelExpiredPendingLoansAsync()
        {
            var threshold = DateTime.UtcNow.AddDays(-PendingPickupDays);

            var expired = await _context.Loans
                .Include(l => l.Book)
                .Include(l => l.User)
                .Where(l => l.Status == "Pending" && l.BorrowDate < threshold)
                .ToListAsync();

            if (expired.Count == 0) return 0;

            int processed = 0;
            foreach (var loan in expired)
            {
                await using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    var now = DateTime.UtcNow;
                    loan.Status = "Rejected";
                    loan.Book.AvailableStock += 1;

                    var user = loan.User!;
                    user.PenaltyUntil = now.AddDays(PenaltyDays);

                    await _context.SaveChangesAsync();
                    await ProcessNextInQueueAsync(loan.BookId, loan.Book);

                    await transaction.CommitAsync();
                    processed++;

                    await SafeSendEmailAsync(
                        user.Email,
                        $"Peminjaman buku '{loan.Book!.Title}' dibatalkan otomatis",
                        BuildRejectionEmailBody(
                            user.FullName,
                            loan.Book.Title,
                            loan.BorrowDate,
                            $"Buku tidak diambil dalam {PendingPickupDays} hari sejak permintaan. Akun Anda terkena penalti {PenaltyDays} hari (tidak dapat meminjam atau masuk antrian).",
                            automatic: true)
                    );
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    _logger?.LogError(ex, "Gagal auto-cancel loan {LoanId}", loan.Id);
                }
            }

            return processed;
        }

        public async Task<int> SendPendingReminderEmailsAsync()
        {
            var now = DateTime.UtcNow;
            var reminderStart = now.AddDays(-(PendingPickupDays - ReminderBeforeDays)); // BorrowDate > now - 5d
            var reminderEnd = now.AddDays(-(PendingPickupDays - ReminderBeforeDays - 1)); // BorrowDate < now - 4d

            // Cari Pending yang BorrowDate berada di window H-2 (5-6 hari setelah borrow) dan reminder belum dikirim
            var candidates = await _context.Loans
                .Include(l => l.Book)
                .Include(l => l.User)
                .Where(l => l.Status == "Pending"
                    && !l.ReminderSent
                    && l.BorrowDate <= reminderStart
                    && l.BorrowDate > now.AddDays(-PendingPickupDays))
                .ToListAsync();

            if (candidates.Count == 0) return 0;

            int sent = 0;
            foreach (var loan in candidates)
            {
                var deadline = loan.BorrowDate.AddDays(PendingPickupDays);
                var daysLeft = Math.Max(1, (int)Math.Ceiling((deadline - now).TotalDays));

                await SafeSendEmailAsync(
                    loan.User!.Email,
                    $"Pengingat: Ambil buku '{loan.Book!.Title}' dalam {daysLeft} hari",
                    BuildReminderEmailBody(loan.User.FullName, loan.Book.Title, deadline, daysLeft)
                );

                loan.ReminderSent = true;
                sent++;
            }

            await _context.SaveChangesAsync();
            return sent;
        }

        public async Task<int> SendDueReminderH3Async()
        {
            var now = DateTime.UtcNow;
            var windowEnd = now.AddDays(3);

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

        // ===== Private Helpers =====

        private async Task ProcessNextInQueueAsync(int bookId, Book book)
        {
            var waitingEntries = await _context.BookQueues
                .Include(q => q.User)
                .Where(q => q.BookId == bookId && q.Status == "Waiting")
                .OrderByDescending(q => q.IsPriority)
                .ThenBy(q => q.CreatedAt)
                .ToListAsync();

            foreach (var entry in waitingEntries)
            {
                var user = entry.User;
                if (user == null) continue;

                // Customer khusus bypass semua cek (penalty, max loan, anti-duplikasi)
                if (!user.IsPrivileged)
                {
                    if (user.PenaltyUntil.HasValue && user.PenaltyUntil.Value > DateTime.UtcNow)
                        continue;

                    var activeCount = await _context.Loans
                        .CountAsync(l => l.UserId == entry.UserId && (l.Status == "Active" || l.Status == "Pending"));
                    var hasSameBook = await _context.Loans
                        .AnyAsync(l => l.UserId == entry.UserId && l.BookId == bookId
                            && (l.Status == "Active" || l.Status == "Pending"));

                    if (activeCount >= MaxActiveLoans || hasSameBook)
                    {
                        entry.Status = "Expired";
                        continue;
                    }
                }

                var now = DateTime.UtcNow;
                // Customer khusus dapat giliran antrian → langsung Active, tanpa DueDate, tanpa email pickup
                var isPriv = user.IsPrivileged;
                var newLoan = new Loan
                {
                    UserId = entry.UserId,
                    BookId = bookId,
                    BorrowDate = now,
                    DueDate = isPriv ? (DateTime?)null : now.AddDays(LoanDurationDays),
                    Status = isPriv ? "Active" : "Pending",
                    ReminderSent = false
                };
                _context.Loans.Add(newLoan);
                book.AvailableStock -= 1;

                entry.Status = "Converted";
                entry.ConvertedAt = now;

                await _context.SaveChangesAsync();

                if (!isPriv)
                {
                    var deadline = now.AddDays(PendingPickupDays);
                    await SafeSendEmailAsync(
                        user.Email,
                        $"Buku '{book.Title}' siap diambil!",
                        BuildPickupEmailBody(user.FullName, book.Title, deadline, fromQueue: true)
                    );
                }
                return;
            }

            await _context.SaveChangesAsync();
        }
    }
}
