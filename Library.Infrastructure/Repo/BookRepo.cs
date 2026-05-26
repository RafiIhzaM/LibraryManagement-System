using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Library.Core.Exceptions;
using Library.Core.Helpers;
using Library.Core.Interfaces;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Library.Infrastructure.Repo.Interfaces;

namespace Library.Infrastructure.Repo
{
    public class BookRepo : IBookRepo
    {
        private readonly LibraryDbContext _context;
        private readonly IEmailService? _emailService;
        private readonly ILogger<BookRepo>? _logger;

        public BookRepo(LibraryDbContext context, IEmailService? emailService = null, ILogger<BookRepo>? logger = null)
        {
            _context = context;
            _emailService = emailService;
            _logger = logger;
        }

        public async Task<Book> AddBookAsync(Book book, List<int> authorIds, List<int> genreIds, List<string> imageUrls)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                // 1. Handle Authors (Direct Many-to-Many)
                // We find the existing Authors in DB and attach them to the Book
                if (authorIds != null && authorIds.Any())
                {
                    var authors = await _context.Authors
                                                .Where(a => authorIds.Contains(a.Id))
                                                .ToListAsync();

                    foreach (var author in authors)
                    {
                        // This magic line automatically inserts into 'book_authors' table
                        book.Authors.Add(author);
                    }
                }

                // 2. Handle Genres (Direct Many-to-Many)
                if (genreIds != null && genreIds.Any())
                {
                    var genres = await _context.Genres
                                               .Where(g => genreIds.Contains(g.Id))
                                               .ToListAsync();

                    foreach (var genre in genres)
                    {
                        book.Genres.Add(genre);
                    }
                }

                if(imageUrls != null && imageUrls.Any())
                {
                    for (int i = 0; i < imageUrls.Count; i++)
                    {
                        var bookImage = new BookImage
                        {
                            BookId = book.Id,
                            ImageUrl = imageUrls[i],
                            IsPrimary = i == 0 // First image is main cover
                        };

                        book.BookImages.Add(bookImage);
                    }
                }

                _context.Books.Add(book);

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return book;
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw; // Rethrow exception agar bisa ditangani di service/controller
            }
        }

        public async Task<List<Book>> GetAllBooksAsync()
        {
            return await _context.Books
                .Include(b => b.Category)
                .Include(b => b.Authors) 
                .Include(b => b.Genres)
                .Include(b => b.BookImages)
                .Include(b => b.Publisher)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<PagedResult<Book>> GetBooksPagedAsync(BookParams Params)
        {
            // 1. Inisialisasi Query langsung dari Context (IQueryable)
            // Jangan panggil GetAllBooksAsync(), tapi bangun query dari awal
            var query = _context.Books
                .Include(b => b.Category)
                .Include(b => b.Authors)
                .Include(b => b.Publisher)
                .Include(b => b.BookImages)
                .Include(b => b.Genres)
                .AsNoTracking()
                .AsQueryable(); // PENTING: Menandakan ini belum dieksekusi

            // 2. FILTERING (Search)
            if (!string.IsNullOrWhiteSpace(Params.Search))
            {
                var searchLower = Params.Search.ToLower();
                query = query.Where(b =>
                    b.Title.ToLower().Contains(searchLower) ||
                    b.Authors.Any(a => a.Authorname.ToLower().Contains(searchLower)) ||
                    (b.Isbn != null && b.Isbn.Contains(searchLower))
                );
            }

            if (Params.Categories != null && Params.Categories.Any())
            {
                // Ubah semua input jadi huruf kecil agar aman
                var lowerCats = Params.Categories.Select(c => c.ToLower()).ToList();

                query = query.Where(b => b.Category != null && lowerCats.Contains(b.Category.Name.ToLower()));
            }

            // --- TAMBAHKAN FILTERING GENRE ---
            if (Params.Genres != null && Params.Genres.Any())
            {
                var lowerGenres = Params.Genres.Select(g => g.ToLower()).ToList();

                // Cari buku yang punya minimal 1 genre yang dicentang user
                query = query.Where(b => b.Genres.Any(g => lowerGenres.Contains(g.Name.ToLower())));
            }

            // --- FILTER RATING (>= MinRating) ---
            if (Params.MinRating.HasValue && Params.MinRating.Value > 0)
            {
                var minRating = Params.MinRating.Value;
                query = query.Where(b => b.AverageRating >= minRating);
            }

            // --- FILTER AVAILABILITY ---
            if (!string.IsNullOrWhiteSpace(Params.Availability))
            {
                var availability = Params.Availability.Trim().ToLower();
                if (availability == "available")
                    query = query.Where(b => b.AvailableStock > 0);
                else if (availability == "borrowed")
                    query = query.Where(b => b.AvailableStock <= 0);
            }

            // 3. SORTING
            // PENTING: Handle null atau string kosong pada SortBy
            var sortBy = Params.SortBy?.ToLower() ?? "title"; // Default ke title

            switch (sortBy)
            {
                case "title":
                    query = Params.SortOrder == "desc" ? query.OrderByDescending(b => b.Title) : query.OrderBy(b => b.Title);
                    break;
                case "year":
                case "edition": // Asumsi sort by edition/year
                    query = Params.SortOrder == "desc" ? query.OrderByDescending(b => b.Edition) : query.OrderBy(b => b.Edition);
                    break;
                default:
                    query = query.OrderByDescending(b => b.Id); // Default sorting ID
                    break;
            }

            // 4. HITUNG TOTAL (Query Count ke DB)
            // Karena query masih IQueryable, CountAsync() BISA jalan
            var totalCount = await query.CountAsync();

            // 5. PAGING (Query Limit/Offset ke DB)
            // Skip & Take akan diterjemahkan jadi SQL: OFFSET x LIMIT y
            var items = await query
                .Skip((Params.PageNumber - 1) * Params.PageSize)
                .Take(Params.PageSize)
                .ToListAsync(); // Sekarang ToListAsync() BISA jalan

            return new PagedResult<Book>
            {
                Items = items,
                TotalCount = totalCount,
                PageNumber = Params.PageNumber,
                PageSize = Params.PageSize
            };
        }

        public async Task<Book?> GetBookByIdAsync(int id)
        {
            return await _context.Books
                .Include(b => b.Category)
                .Include(b => b.Publisher)
                .Include(b => b.Authors)
                .Include(b => b.Genres)
                .Include(b => b.BookImages) 
                .FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task UpdateBookAsync(Book book, List<int>? newAuthorIds, List<int>? newGenreIds)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                _context.Books.Update(book);

                if (newAuthorIds != null)
                {
                    // Load relasi authors yang ada di DB saat ini (wajib diload agar EF tahu apa yang mau dihapus)
                    await _context.Entry(book).Collection(b => b.Authors).LoadAsync();

                    // Hapus semua relasi author lama
                    book.Authors.Clear();

                    // Ambil Author baru berdasarkan ID dari parameter
                    var authorsToAdd = await _context.Authors
                        .Where(a => newAuthorIds.Contains(a.Id))
                        .ToListAsync();

                    // Masukkan Author baru
                    foreach (var author in authorsToAdd)
                    {
                        book.Authors.Add(author);
                    }
                }

                // 3. Update Relasi Genres
                if (newGenreIds != null)
                {
                    // Load relasi genres yang ada di DB
                    await _context.Entry(book).Collection(b => b.Genres).LoadAsync();

                    // Hapus semua relasi genre lama
                    book.Genres.Clear();

                    // Ambil Genre baru
                    var genresToAdd = await _context.Genres
                        .Where(g => newGenreIds.Contains(g.Id))
                        .ToListAsync();

                    // Masukkan Genre baru
                    foreach (var genre in genresToAdd)
                    {
                        book.Genres.Add(genre);
                    }
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task DeleteBookAsync(Book book)
        {
            _context.Books.Remove(book);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> IsIsbnExistsAsync(string isbn, int? excludeId = null)
        {
            var cleanIsbn = isbn?.Trim();
            if (string.IsNullOrWhiteSpace(cleanIsbn) || cleanIsbn == "-") return false;

            return await _context.Books
                .AsNoTracking()
                .Where(b => !excludeId.HasValue || b.Id != excludeId.Value)
                .AnyAsync(b => b.Isbn == cleanIsbn);
        }

        public async Task<bool> IsTitleAuthorDuplicateAsync(string title, List<int> authorIds, int? excludeId = null)
        {
            if (string.IsNullOrWhiteSpace(title) || authorIds == null || authorIds.Count == 0) return false;

            var lowerTitle = title.ToLower();
            return await _context.Books
                .AsNoTracking()
                .Where(b => (!excludeId.HasValue || b.Id != excludeId.Value)
                         && b.Title.ToLower() == lowerTitle
                         && b.Authors.Any(a => authorIds.Contains(a.Id)))
                .AnyAsync();
        }

        public async Task<List<Book>> GetRandomBooksAsync(int count)
        {
            return await _context.Books
                .Include(b => b.Authors)
                .Include(b => b.BookImages)
                .OrderBy(r => Guid.NewGuid())
                .Take(count)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<List<Book>> GetSimilarBooksAsync(int bookId)
        {
            var target = await _context.Books
                .Include(b => b.Authors)
                .Include(b => b.Genres)
                .AsNoTracking()
                .FirstOrDefaultAsync(b => b.Id == bookId);

            if (target == null) return new List<Book>();

            var authorIds = target.Authors.Select(a => a.Id).ToList();
            var genreIds = target.Genres.Select(g => g.Id).ToList();

            return await _context.Books
                .Include(b => b.Authors)
                .Include(b => b.BookImages)
                .Where(b => b.Id != bookId &&
                       (b.Authors.Any(a => authorIds.Contains(a.Id)) ||
                        b.Genres.Any(g => genreIds.Contains(g.Id))))
                .OrderByDescending(b => b.AverageRating)
                .ThenByDescending(b => b.ReviewCount)
                .Take(8)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<List<Book>> GetPersonalRecommendationsAsync(int userId)
        {
            var favBookIds = await _context.Favorites
                .Where(f => f.UserId == userId)
                .Select(f => f.BookId)
                .ToListAsync();

            var loanBookIds = await _context.Loans
                .Where(l => l.UserId == userId)
                .Select(l => l.BookId)
                .ToListAsync();

            var excludedIds = favBookIds.Union(loanBookIds).ToHashSet();

            // Cold start: belum ada riwayat sama sekali
            if (!excludedIds.Any())
            {
                return await _context.Books
                    .Include(b => b.Authors)
                    .Include(b => b.BookImages)
                    .OrderByDescending(b => b.ReviewCount)
                    .ThenByDescending(b => b.AverageRating)
                    .Take(8)
                    .AsNoTracking()
                    .ToListAsync();
            }

            // Kumpulkan genre ID dari buku yang pernah diinteraksi
            var preferredGenreIds = await _context.Books
                .Include(b => b.Genres)
                .Where(b => excludedIds.Contains(b.Id))
                .SelectMany(b => b.Genres.Select(g => g.Id))
                .Distinct()
                .ToListAsync();

            var recommendations = await _context.Books
                .Include(b => b.Authors)
                .Include(b => b.BookImages)
                .Where(b => !excludedIds.Contains(b.Id) &&
                       b.Genres.Any(g => preferredGenreIds.Contains(g.Id)))
                .OrderByDescending(b => b.AverageRating)
                .ThenByDescending(b => b.ReviewCount)
                .Take(8)
                .AsNoTracking()
                .ToListAsync();

            // Fallback ke trending jika hasil terlalu sedikit
            if (recommendations.Count < 4)
            {
                return await _context.Books
                    .Include(b => b.Authors)
                    .Include(b => b.BookImages)
                    .Where(b => !excludedIds.Contains(b.Id))
                    .OrderByDescending(b => b.ReviewCount)
                    .ThenByDescending(b => b.AverageRating)
                    .Take(8)
                    .AsNoTracking()
                    .ToListAsync();
            }

            return recommendations;
        }

        public async Task<LockResult> ToggleLockAsync(int bookId, bool locked)
        {
            var book = await _context.Books.FirstOrDefaultAsync(b => b.Id == bookId);
            if (book == null) throw new BusinessRuleException("Buku tidak ditemukan.");

            var result = new LockResult { IsLocked = locked };

            if (book.IsLocked == locked) return result;

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                book.IsLocked = locked;

                List<Loan> rejectedLoans = new();
                List<BookQueue> clearedQueues = new();

                if (locked)
                {
                    rejectedLoans = await _context.Loans
                        .Include(l => l.User)
                        .Where(l => l.BookId == bookId && l.Status == "Pending")
                        .ToListAsync();

                    foreach (var loan in rejectedLoans)
                    {
                        loan.Status = "Rejected";
                        book.AvailableStock += 1;
                    }

                    clearedQueues = await _context.BookQueues
                        .Include(q => q.User)
                        .Where(q => q.BookId == bookId && q.Status == "Waiting")
                        .ToListAsync();

                    foreach (var q in clearedQueues)
                    {
                        q.Status = "Expired";
                    }
                }

                await _context.SaveChangesAsync();
                await tx.CommitAsync();

                result.RejectedPendingCount = rejectedLoans.Count;
                result.ClearedQueueCount = clearedQueues.Count;

                if (locked && _emailService != null)
                {
                    foreach (var loan in rejectedLoans)
                    {
                        if (loan.User == null) continue;
                        await SafeSendEmailAsync(loan.User.Email,
                            $"Permintaan peminjaman '{book.Title}' dibatalkan",
                            BuildLockNotificationEmail(loan.User.FullName, book.Title, isPending: true));
                    }
                    foreach (var q in clearedQueues)
                    {
                        if (q.User == null) continue;
                        await SafeSendEmailAsync(q.User.Email,
                            $"Antrian buku '{book.Title}' dibatalkan",
                            BuildLockNotificationEmail(q.User.FullName, book.Title, isPending: false));
                    }
                }

                return result;
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        // Fire-and-forget: kirim email di background agar response API tidak terblokir SMTP.
        private Task SafeSendEmailAsync(string toEmail, string subject, string body)
        {
            if (_emailService == null) return Task.CompletedTask;
            var emailService = _emailService;
            var logger = _logger;
            _ = Task.Run(async () =>
            {
                try { await emailService.SendEmailAsync(toEmail, subject, body); }
                catch (Exception ex) { logger?.LogError(ex, "Gagal kirim email ke {Email}", toEmail); }
            });
            return Task.CompletedTask;
        }

        private static string BuildLockNotificationEmail(string userName, string bookTitle, bool isPending)
        {
            var contextLine = isPending
                ? $"Permintaan peminjaman buku <b>{bookTitle}</b> Anda telah dibatalkan."
                : $"Antrian Anda untuk buku <b>{bookTitle}</b> telah dihapus.";

            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 16px; color: #222;'>
                  <h2 style='color:#0369a1;margin-top:0;'>Buku Dijadikan Koleksi Baca di Tempat</h2>
                  <p>Halo <b>{userName}</b>,</p>
                  <p>{contextLine}</p>
                  <div style='background:#e0f2fe;border-left:4px solid #0369a1;padding:12px 16px;margin:12px 0;font-size:14px;'>
                    <b>Alasan:</b><br/>
                    Buku ini telah ditetapkan sebagai koleksi <b>baca di tempat</b> oleh admin dan tidak tersedia untuk dipinjam pulang.
                  </div>
                  <p>Anda tetap dapat membaca buku ini langsung di perpustakaan Griya Literasi Kemirahan. <b>Tidak ada penalti</b> yang dikenakan.</p>
                  <p>Mohon maaf atas ketidaknyamanan.</p>
                  <p style='color:#666;font-size:13px;margin-top:24px;'>Email ini dikirim otomatis oleh sistem.</p>
                </div>";
        }
    }
}
