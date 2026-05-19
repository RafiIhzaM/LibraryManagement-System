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

        public async Task<Review?> GetByIdAsync(int reviewId)
        {
            return await _context.Reviews
                .Include(r => r.User)
                .Include(r => r.Book)
                .FirstOrDefaultAsync(r => r.Id == reviewId);
        }

        public async Task<Review> UpsertReviewAsync(int userId, int bookId, int rating, string? comment)
        {
            var existing = await _context.Reviews
                .FirstOrDefaultAsync(r => r.UserId == userId && r.BookId == bookId);

            bool isUpdate = existing != null;
            if (existing != null)
            {
                existing.Rating = rating;
                existing.Comment = comment;
                existing.UpdatedAt = DateTime.UtcNow;
                existing.IsDeleted = false;
                existing.DeletedByUserId = null;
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

            await RecalculateBookRatingAsync(bookId);

            await _context.Entry(existing).Reference(r => r.User).LoadAsync();
            return existing;
        }

        public async Task<(List<Review> Items, int TotalCount)> GetBookReviewsPagedAsync(int bookId, int page, int pageSize, string sort = "newest")
        {
            var baseQuery = _context.Reviews
                .AsNoTracking()
                .Include(r => r.User)
                .Where(r => r.BookId == bookId);

            IQueryable<Review> ordered = sort == "top"
                ? baseQuery.OrderByDescending(r =>
                    _context.ReviewLikes.Count(l => l.TargetType == "Review" && l.TargetId == r.Id) +
                    _context.ReviewReplies.Count(rep => rep.ReviewId == r.Id && !rep.IsDeleted))
                  .ThenByDescending(r => r.CreatedAt)
                : baseQuery.OrderByDescending(r => r.CreatedAt);

            var total = await baseQuery.CountAsync();
            var items = await ordered
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, total);
        }

        public async Task<bool> SoftDeleteAsync(int reviewId, int deletedByUserId)
        {
            var review = await _context.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId);
            if (review == null || review.IsDeleted) return false;

            review.IsDeleted = true;
            review.DeletedByUserId = deletedByUserId;
            await _context.SaveChangesAsync();

            await RecalculateBookRatingAsync(review.BookId);
            return true;
        }

        private async Task RecalculateBookRatingAsync(int bookId)
        {
            var book = await _context.Books.FindAsync(bookId);
            if (book == null) return;

            var ratings = await _context.Reviews
                .Where(r => r.BookId == bookId && !r.IsDeleted)
                .Select(r => r.Rating)
                .ToListAsync();

            book.AverageRating = ratings.Count > 0
                ? (decimal)Math.Round(ratings.Average(), 2)
                : 0;
            book.ReviewCount = ratings.Count;
            await _context.SaveChangesAsync();
        }
    }
}
