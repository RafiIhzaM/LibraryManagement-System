using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repositories
{
    public class NotificationRepo : INotificationRepo
    {
        private readonly LibraryDbContext _context;

        public NotificationRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<(List<Notification> Items, int TotalCount, int UnreadCount)> GetPagedAsync(
            int userId, bool unreadOnly, int page, int pageSize)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 100) pageSize = 20;

            var baseQuery = _context.Notifications.Where(n => n.UserId == userId);

            var unreadCount = await baseQuery.CountAsync(n => !n.IsRead);

            var query = unreadOnly ? baseQuery.Where(n => !n.IsRead) : baseQuery;
            var totalCount = await query.CountAsync();

            var items = await query
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, totalCount, unreadCount);
        }

        public Task<int> GetUnreadCountAsync(int userId)
            => _context.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);

        public async Task<bool> MarkAsReadAsync(int userId, int notificationId)
        {
            var notif = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);
            if (notif == null) return false;
            if (notif.IsRead) return true;

            notif.IsRead = true;
            notif.ReadAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<int> MarkAllAsReadAsync(int userId)
        {
            var now = DateTime.UtcNow;
            var unread = await _context.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ToListAsync();

            foreach (var n in unread)
            {
                n.IsRead = true;
                n.ReadAt = now;
            }

            await _context.SaveChangesAsync();
            return unread.Count;
        }

        public async Task<Notification> CreateAsync(int userId, string type, string title, string body, string? linkUrl)
        {
            var notif = new Notification
            {
                UserId = userId,
                Type = type,
                Title = title,
                Body = body,
                LinkUrl = linkUrl,
                IsRead = false,
                CreatedAt = DateTime.UtcNow,
            };
            _context.Notifications.Add(notif);
            await _context.SaveChangesAsync();
            return notif;
        }
    }
}
