using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IReviewReplyRepo
    {
        Task<ReviewReply> AddReplyAsync(int reviewId, int userId, string content);
        Task<ReviewReply?> GetByIdAsync(int replyId);
        Task<ReviewReply?> UpdateReplyAsync(int replyId, int userId, string content);
        Task<bool> SoftDeleteAsync(int replyId, int deletedByUserId);
        Task<List<ReviewReply>> GetRepliesForReviewsAsync(IEnumerable<int> reviewIds);
        Task<int> GetBookIdByReviewIdAsync(int reviewId);
    }
}
