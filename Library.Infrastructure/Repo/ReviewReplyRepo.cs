using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class ReviewReplyRepo : IReviewReplyRepo
    {
        private readonly LibraryDbContext _context;

        public ReviewReplyRepo(LibraryDbContext context) => _context = context;

        public async Task<ReviewReply> AddReplyAsync(int reviewId, int userId, string content)
        {
            var reply = new ReviewReply
            {
                ReviewId = reviewId,
                UserId = userId,
                Content = content,
                CreatedAt = DateTime.UtcNow
            };
            _context.ReviewReplies.Add(reply);
            await _context.SaveChangesAsync();
            await _context.Entry(reply).Reference(r => r.User).LoadAsync();
            return reply;
        }

        public async Task<ReviewReply?> GetByIdAsync(int replyId)
        {
            return await _context.ReviewReplies
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.Id == replyId);
        }

        public async Task<ReviewReply?> UpdateReplyAsync(int replyId, int userId, string content)
        {
            var reply = await _context.ReviewReplies.FirstOrDefaultAsync(r => r.Id == replyId);
            if (reply == null || reply.UserId != userId || reply.IsDeleted) return null;

            reply.Content = content;
            reply.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            await _context.Entry(reply).Reference(r => r.User).LoadAsync();
            return reply;
        }

        public async Task<bool> SoftDeleteAsync(int replyId, int deletedByUserId)
        {
            var reply = await _context.ReviewReplies.FirstOrDefaultAsync(r => r.Id == replyId);
            if (reply == null || reply.IsDeleted) return false;

            reply.IsDeleted = true;
            reply.DeletedByUserId = deletedByUserId;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<ReviewReply>> GetRepliesForReviewsAsync(IEnumerable<int> reviewIds)
        {
            var ids = reviewIds.ToList();
            if (ids.Count == 0) return new List<ReviewReply>();

            return await _context.ReviewReplies
                .AsNoTracking()
                .Include(r => r.User)
                .Where(r => ids.Contains(r.ReviewId))
                .OrderBy(r => r.CreatedAt)
                .ToListAsync();
        }

        public async Task<int> GetBookIdByReviewIdAsync(int reviewId)
        {
            return await _context.Reviews
                .Where(r => r.Id == reviewId)
                .Select(r => r.BookId)
                .FirstOrDefaultAsync();
        }
    }
}
