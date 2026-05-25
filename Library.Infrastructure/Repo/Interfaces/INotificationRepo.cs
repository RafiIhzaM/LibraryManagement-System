using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repositories
{
    public interface INotificationRepo
    {
        Task<(List<Notification> Items, int TotalCount, int UnreadCount)> GetPagedAsync(
            int userId, bool unreadOnly, int page, int pageSize);

        Task<int> GetUnreadCountAsync(int userId);

        Task<bool> MarkAsReadAsync(int userId, int notificationId);

        Task<int> MarkAllAsReadAsync(int userId);

        Task<Notification> CreateAsync(int userId, string type, string title, string body, string? linkUrl);
    }
}
