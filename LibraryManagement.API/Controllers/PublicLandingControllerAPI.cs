using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace LibraryManagement.API.Controllers
{
    [Route("api/public/landing")]
    [ApiController]
    [AllowAnonymous]
    public class PublicLandingControllerAPI : ControllerBase
    {
        private readonly LibraryDbContext _context;
        private readonly IMemoryCache _cache;
        private readonly IConfiguration _config;
        private readonly ILogger<PublicLandingControllerAPI> _logger;

        public const string CacheKey = "landing-data";
        private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(10);

        public PublicLandingControllerAPI(
            LibraryDbContext context,
            IMemoryCache cache,
            IConfiguration config,
            ILogger<PublicLandingControllerAPI> logger)
        {
            _context = context;
            _cache = cache;
            _config = config;
            _logger = logger;
        }

        [HttpGet]
        public async Task<IActionResult> GetLanding()
        {
            try
            {
                if (_cache.TryGetValue<LandingResponse>(CacheKey, out var cached) && cached != null)
                    return Ok(cached);

                var response = await BuildResponseAsync();
                _cache.Set(CacheKey, response, CacheTtl);
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to build landing data: {Message} | Inner: {Inner}", ex.Message, ex.InnerException?.Message);
                return StatusCode(500, new
                {
                    message = "Gagal memuat data halaman.",
                    error = ex.GetType().Name,
                    detail = ex.Message,
                    inner = ex.InnerException?.Message,
                    stack = ex.StackTrace?.Split('\n').Take(5).ToArray()
                });
            }
        }

        private async Task<LandingResponse> BuildResponseAsync()
        {
            // Mixed schema: kolom DB ada yang "timestamp with time zone" (loans.borrow_date)
            // dan "timestamp without time zone" (books.editor_pick_until).
            // Npgsql 8 mengharuskan Kind=Utc untuk timestamptz dan Kind=Unspecified untuk timestamp.
            var nowUtc = DateTime.UtcNow;
            var nowUnspec = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
            var sevenDaysAgoUtc = DateTime.UtcNow.AddDays(-7);

            // Stats
            var totalBooks = await _context.Books.CountAsync();
            var totalCategories = await _context.Categories.CountAsync();
            var establishedYear = _config.GetValue<int>("LibraryInfo:EstablishedYear", 2022);

            // Editor pick: kolom editor_pick_until adalah "timestamp without time zone" → Unspecified
            var editorPick = await _context.Books
                .Where(b => b.IsEditorPick && (b.EditorPickUntil == null || b.EditorPickUntil > nowUnspec))
                .OrderByDescending(b => b.Id)
                .FirstOrDefaultAsync();

            // Trending: kolom borrow_date adalah "timestamp with time zone" → Utc
            var approvedStatuses = new[] { "Active", "Returned", "Overdue" };
            var trendingBookId = await _context.Loans
                .Where(l => approvedStatuses.Contains(l.Status) && l.BorrowDate >= sevenDaysAgoUtc)
                .GroupBy(l => l.BookId)
                .OrderByDescending(g => g.Count())
                .Select(g => (int?)g.Key)
                .FirstOrDefaultAsync();

            Book? trending = null;
            if (trendingBookId.HasValue)
            {
                trending = await _context.Books.FirstOrDefaultAsync(b => b.Id == trendingBookId.Value);
            }

            // New arrival: latest by CreatedAt then Id
            var newArrival = await _context.Books
                .OrderByDescending(b => b.CreatedAt)
                .ThenByDescending(b => b.Id)
                .FirstOrDefaultAsync();

            // Daily picks: deterministic per-day shuffle, take 4
            var seed = DateTime.UtcNow.Date.GetHashCode();
            var allBookIds = await _context.Books.Select(b => b.Id).ToListAsync();
            var dailyIds = allBookIds
                .OrderBy(id => HashCombine(id, seed))
                .Take(4)
                .ToList();
            var dailyPicks = dailyIds.Count == 0
                ? new List<Book>()
                : await _context.Books.Where(b => dailyIds.Contains(b.Id)).ToListAsync();

            // Top 8 genres by book count (many-to-many via book_genres)
            var genres = await _context.Genres
                .Select(g => new GenreWithCountDto
                {
                    Id = g.Id,
                    Name = g.Name,
                    Slug = g.Slug,
                    BookCount = g.Books.Count()
                })
                .Where(g => g.BookCount > 0)
                .OrderByDescending(g => g.BookCount)
                .ThenBy(g => g.Name)
                .Take(8)
                .ToListAsync();

            return new LandingResponse
            {
                Stats = new LandingStats
                {
                    TotalBooks = totalBooks,
                    TotalCategories = totalCategories,
                    EstablishedYear = establishedYear
                },
                Highlights = new LandingHighlights
                {
                    EditorPick = await MapToCardAsync(editorPick),
                    Trending = await MapToCardAsync(trending),
                    NewArrival = await MapToCardAsync(newArrival)
                },
                DailyPicks = await MapManyToCardsAsync(dailyPicks),
                Genres = genres
            };
        }

        private async Task<BookCardDto?> MapToCardAsync(Book? book)
        {
            if (book == null) return null;
            var list = await MapManyToCardsAsync(new[] { book });
            return list.FirstOrDefault();
        }

        private async Task<List<BookCardDto>> MapManyToCardsAsync(IEnumerable<Book> books)
        {
            var bookList = books.ToList();
            var bookIds = bookList.Select(b => b.Id).ToList();
            if (bookIds.Count == 0) return new List<BookCardDto>();

            // Primary covers
            var primaryCovers = await _context.BookImages
                .Where(bi => bookIds.Contains(bi.BookId) && bi.IsPrimary == true)
                .ToDictionaryAsync(bi => bi.BookId, bi => bi.ImageUrl);

            // First author per book (via join table book_authors)
            var firstAuthors = await _context.Books
                .Where(b => bookIds.Contains(b.Id))
                .Select(b => new
                {
                    BookId = b.Id,
                    AuthorName = b.Authors.OrderBy(a => a.Id).Select(a => a.Authorname).FirstOrDefault()
                })
                .ToDictionaryAsync(x => x.BookId, x => x.AuthorName);

            // Category names
            var categoryIds = bookList.Select(b => b.CategoryId).Distinct().ToList();
            var categoryNames = await _context.Categories
                .Where(c => categoryIds.Contains(c.Id))
                .ToDictionaryAsync(c => c.Id, c => c.Name);

            // Ratings (exclude soft-deleted reviews)
            var ratings = await _context.Reviews
                .Where(r => bookIds.Contains(r.BookId) && !r.IsDeleted)
                .GroupBy(r => r.BookId)
                .Select(g => new
                {
                    BookId = g.Key,
                    Avg = g.Average(r => (double)r.Rating),
                    Cnt = g.Count()
                })
                .ToDictionaryAsync(x => x.BookId, x => new { x.Avg, x.Cnt });

            return bookList.Select(b => new BookCardDto
            {
                Id = b.Id,
                Title = b.Title,
                AuthorName = firstAuthors.GetValueOrDefault(b.Id) ?? "Anonim",
                Edition = b.Edition,
                CoverUrl = primaryCovers.GetValueOrDefault(b.Id),
                CategoryName = categoryNames.ContainsKey(b.CategoryId) ? categoryNames[b.CategoryId] : "Umum",
                AvgRating = ratings.ContainsKey(b.Id) ? ratings[b.Id].Avg : (double?)null,
                ReviewCount = ratings.ContainsKey(b.Id) ? ratings[b.Id].Cnt : 0,
                IsAvailable = b.AvailableStock > 0
            }).ToList();
        }

        private static int HashCombine(int a, int b) => unchecked(a * 31 + b);

        public static void InvalidateCache(IMemoryCache cache) => cache.Remove(CacheKey);
    }
}
