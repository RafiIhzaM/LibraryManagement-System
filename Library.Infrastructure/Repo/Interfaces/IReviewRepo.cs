using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IReviewRepo
    {
        Task<bool> HasReturnedBookAsync(int userId, int bookId);
        Task<Review?> GetUserReviewAsync(int userId, int bookId);
        Task<Review?> GetByIdAsync(int reviewId);
        Task<Review> UpsertReviewAsync(int userId, int bookId, int rating, string? comment);
        Task<(List<Review> Items, int TotalCount)> GetBookReviewsPagedAsync(int bookId, int page, int pageSize, string sort = "newest");
        Task<bool> SoftDeleteAsync(int reviewId, int deletedByUserId);
    }
}
