using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class ReviewRepo : IReviewRepo
    {
        private readonly LibraryDbContext _context;

        public ReviewRepo(LibraryDbContext context) => _context = context;

        public async Task<bool> HasReturnedBookAsync(int userId, int bookId)
        {
            return await _context.Loans
                .AnyAsync(l => l.UserId == userId && l.BookId == bookId && l.Status == "Returned");
        }

        public async Task<Review?> GetUserReviewAsync(int userId, int bookId)
        {
            return await _context.Reviews
                .AsNoTracking()
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.UserId == userId && r.BookId == bookId);
        }

        public async Task<Review> UpsertReviewAsync(int userId, int bookId, int rating, string? comment)
        {
            var existing = await _context.Reviews
                .FirstOrDefaultAsync(r => r.UserId == userId && r.BookId == bookId);

            if (existing != null)
            {
                existing.Rating = rating;
                existing.Comment = comment;
            }
            else
            {
                existing = new Review
                {
                    UserId = userId,
                    BookId = bookId,
                    Rating = rating,
                    Comment = comment,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Reviews.Add(existing);
            }

            await _context.SaveChangesAsync();

            // Recalculate average and count on the Book
            var book = await _context.Books.FindAsync(bookId);
            if (book != null)
            {
                var ratings = await _context.Reviews
                    .Where(r => r.BookId == bookId)
                    .Select(r => r.Rating)
                    .ToListAsync();

                book.AverageRating = ratings.Count > 0
                    ? (decimal)Math.Round(ratings.Average(), 2)
                    : 0;
                book.ReviewCount = ratings.Count;
                await _context.SaveChangesAsync();
            }

            await _context.Entry(existing).Reference(r => r.User).LoadAsync();
            return existing;
        }

        public async Task<(List<Review> Items, int TotalCount)> GetBookReviewsPagedAsync(int bookId, int page, int pageSize)
        {
            var query = _context.Reviews
                .AsNoTracking()
                .Include(r => r.User)
                .Where(r => r.BookId == bookId)
                .OrderByDescending(r => r.CreatedAt);

            var total = await query.CountAsync();
            var items = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, total);
        }
    }
}
