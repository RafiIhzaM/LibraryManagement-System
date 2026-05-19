using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IReviewReportRepo
    {
        Task<ReviewReport> AddReportAsync(string targetType, int targetId, int reporterUserId, string reason, string? customReason);
        Task<bool> HasUserReportedAsync(string targetType, int targetId, int reporterUserId);
        Task<Dictionary<(string, int), int>> GetReportCountsAsync(string targetType, IEnumerable<int> targetIds);
        Task<(List<ReviewReport> Items, int TotalCount)> GetPagedAsync(string? status, int page, int pageSize);
        Task<ReviewReport?> GetByIdAsync(int reportId);
        Task<int> GetPendingCountAsync();
        Task<bool> DismissAsync(int reportId, int adminUserId);
        Task ResolveByTargetAsync(string targetType, int targetId, int adminUserId);
    }
}
