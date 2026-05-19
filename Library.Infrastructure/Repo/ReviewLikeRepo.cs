using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class ReviewLikeRepo : IReviewLikeRepo
    {
        private readonly LibraryDbContext _context;

        public ReviewLikeRepo(LibraryDbContext context) => _context = context;

        public async Task<(bool Liked, int TotalLikes)> ToggleLikeAsync(string targetType, int targetId, int userId)
        {
            var existing = await _context.ReviewLikes
                .FirstOrDefaultAsync(l => l.TargetType == targetType && l.TargetId == targetId && l.UserId == userId);

            bool liked;
            if (existing != null)
            {
                _context.ReviewLikes.Remove(existing);
                liked = false;
            }
            else
            {
                _context.ReviewLikes.Add(new ReviewLike
                {
                    TargetType = targetType,
                    TargetId = targetId,
                    UserId = userId,
                    CreatedAt = DateTime.UtcNow
                });
                liked = true;
            }
            await _context.SaveChangesAsync();

            var total = await _context.ReviewLikes
                .CountAsync(l => l.TargetType == targetType && l.TargetId == targetId);

            return (liked, total);
        }

        public async Task<Dictionary<int, int>> GetLikeCountsAsync(string targetType, IEnumerable<int> targetIds)
        {
            var ids = targetIds.ToList();
            if (ids.Count == 0) return new Dictionary<int, int>();

            return await _context.ReviewLikes
                .AsNoTracking()
                .Where(l => l.TargetType == targetType && ids.Contains(l.TargetId))
                .GroupBy(l => l.TargetId)
                .Select(g => new { TargetId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.TargetId, x => x.Count);
        }

        public async Task<HashSet<int>> GetUserLikedTargetsAsync(string targetType, IEnumerable<int> targetIds, int userId)
        {
            var ids = targetIds.ToList();
            if (ids.Count == 0) return new HashSet<int>();

            var liked = await _context.ReviewLikes
                .AsNoTracking()
                .Where(l => l.TargetType == targetType && l.UserId == userId && ids.Contains(l.TargetId))
                .Select(l => l.TargetId)
                .ToListAsync();

            return new HashSet<int>(liked);
        }
    }
}
