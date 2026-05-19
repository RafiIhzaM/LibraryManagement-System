using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagement.API.Controllers
{
    [Route("api/dashboard")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class DashboardControllerAPI : ControllerBase
    {
        private readonly LibraryDbContext _context;

        public DashboardControllerAPI(LibraryDbContext context)
        {
            _context = context;
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var stats = new DashboardStatsResponse
            {
                TotalBooks = await _context.Books.CountAsync(),
                TotalAuthors = await _context.Authors.CountAsync(),
                TotalPublishers = await _context.Publishers.CountAsync(),
                TotalGenres = await _context.Genres.CountAsync()
            };

            return Ok(stats);
        }

        [HttpGet("top-books")]
        public async Task<IActionResult> GetTopBooks([FromQuery] string period = "all")
        {
            DateTime? cutoff = period switch
            {
                "1m" => DateTime.UtcNow.AddMonths(-1),
                "3m" => DateTime.UtcNow.AddMonths(-3),
                _    => null
            };

            // ── Top Borrowed ──
            // Hanya hitung loan yang sudah disetujui admin (Active/Returned/Overdue).
            // Pending, Postponed, Rejected tidak dihitung karena belum/tidak terjadi peminjaman riil.
            var approvedStatuses = new[] { "Active", "Returned", "Overdue" };
            var loansQuery = _context.Loans.Where(l => approvedStatuses.Contains(l.Status));
            if (cutoff.HasValue)
                loansQuery = loansQuery.Where(l => l.BorrowDate >= cutoff.Value);

            var borrowGroups = await loansQuery
                .GroupBy(l => l.BookId)
                .Select(g => new { BookId = g.Key, TotalBorrows = g.Count() })
                .OrderByDescending(g => g.TotalBorrows)
                .Take(5)
                .ToListAsync();

            var borrowedBookIds = borrowGroups.Select(g => g.BookId).ToList();
            var borrowedBooks = await _context.Books
                .Where(b => borrowedBookIds.Contains(b.Id))
                .Select(b => new
                {
                    b.Id,
                    b.Title,
                    AuthorName = b.Authors.Select(a => a.Authorname).FirstOrDefault() ?? "Penulis Anonim",
                    MainCoverUrl = b.BookImages
                        .Where(img => img.IsPrimary == true)
                        .Select(img => img.ImageUrl)
                        .FirstOrDefault()
                        ?? b.BookImages.Select(img => img.ImageUrl).FirstOrDefault()
                })
                .ToListAsync();

            var topBorrowed = borrowGroups
                .Select(g =>
                {
                    var book = borrowedBooks.FirstOrDefault(b => b.Id == g.BookId);
                    return new TopBorrowedItem
                    {
                        Id = g.BookId,
                        Title = book?.Title ?? "—",
                        AuthorName = book?.AuthorName ?? "Penulis Anonim",
                        MainCoverUrl = book?.MainCoverUrl,
                        TotalBorrows = g.TotalBorrows
                    };
                })
                .ToList();

            // ── Top Rated ──
            // Query dari Reviews agar bisa hitung rata-rata dalam periode tertentu.
            // Filter IsDeleted=false agar review yang dihapus admin (misal spam) tidak ikut terhitung.
            var reviewsQuery = _context.Reviews.Where(r => !r.IsDeleted);
            if (cutoff.HasValue)
                reviewsQuery = reviewsQuery.Where(r => r.CreatedAt >= cutoff.Value);

            var ratedAggregates = await reviewsQuery
                .GroupBy(r => r.BookId)
                .Select(g => new { BookId = g.Key, AvgRating = g.Average(r => (double)r.Rating), Count = g.Count() })
                .ToListAsync();

            // Prefer buku dengan ≥2 review (lebih representatif).
            // Jika belum ada, fallback ke semua buku yang memiliki ≥1 review.
            var ratedGroups = ratedAggregates.Where(g => g.Count >= 2)
                .OrderByDescending(g => g.AvgRating)
                .ThenByDescending(g => g.Count)
                .Take(5)
                .ToList();

            if (ratedGroups.Count == 0)
            {
                ratedGroups = ratedAggregates
                    .OrderByDescending(g => g.AvgRating)
                    .ThenByDescending(g => g.Count)
                    .Take(5)
                    .ToList();
            }

            var ratedBookIds = ratedGroups.Select(g => g.BookId).ToList();
            var ratedBooks = await _context.Books
                .Where(b => ratedBookIds.Contains(b.Id))
                .Select(b => new
                {
                    b.Id,
                    b.Title,
                    AuthorName = b.Authors.Select(a => a.Authorname).FirstOrDefault() ?? "Penulis Anonim",
                    MainCoverUrl = b.BookImages
                        .Where(img => img.IsPrimary == true)
                        .Select(img => img.ImageUrl)
                        .FirstOrDefault()
                        ?? b.BookImages.Select(img => img.ImageUrl).FirstOrDefault()
                })
                .ToListAsync();

            var topRated = ratedGroups
                .Select(g =>
                {
                    var book = ratedBooks.FirstOrDefault(b => b.Id == g.BookId);
                    return new TopRatedItem
                    {
                        Id = g.BookId,
                        Title = book?.Title ?? "—",
                        AuthorName = book?.AuthorName ?? "Penulis Anonim",
                        MainCoverUrl = book?.MainCoverUrl,
                        AverageRating = Math.Round(g.AvgRating, 1),
                        ReviewCount = g.Count
                    };
                })
                .ToList();

            return Ok(new TopBooksResponse
            {
                TopBorrowed = topBorrowed,
                TopRated = topRated
            });
        }

    }
}
