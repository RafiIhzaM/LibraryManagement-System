namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IReviewLikeRepo
    {
        Task<(bool Liked, int TotalLikes)> ToggleLikeAsync(string targetType, int targetId, int userId);
        Task<Dictionary<int, int>> GetLikeCountsAsync(string targetType, IEnumerable<int> targetIds);
        Task<HashSet<int>> GetUserLikedTargetsAsync(string targetType, IEnumerable<int> targetIds, int userId);
    }
}
