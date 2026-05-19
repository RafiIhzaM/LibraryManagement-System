using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class ReviewReportRepo : IReviewReportRepo
    {
        private readonly LibraryDbContext _context;

        public ReviewReportRepo(LibraryDbContext context) => _context = context;

        public async Task<ReviewReport> AddReportAsync(string targetType, int targetId, int reporterUserId, string reason, string? customReason)
        {
            var report = new ReviewReport
            {
                TargetType = targetType,
                TargetId = targetId,
                ReporterUserId = reporterUserId,
                Reason = reason,
                CustomReason = customReason,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };
            _context.ReviewReports.Add(report);
            await _context.SaveChangesAsync();
            return report;
        }

        public async Task<bool> HasUserReportedAsync(string targetType, int targetId, int reporterUserId)
        {
            return await _context.ReviewReports
                .AnyAsync(r => r.TargetType == targetType && r.TargetId == targetId && r.ReporterUserId == reporterUserId);
        }

        public async Task<Dictionary<(string, int), int>> GetReportCountsAsync(string targetType, IEnumerable<int> targetIds)
        {
            var ids = targetIds.ToList();
            if (ids.Count == 0) return new Dictionary<(string, int), int>();

            var rows = await _context.ReviewReports
                .AsNoTracking()
                .Where(r => r.TargetType == targetType && ids.Contains(r.TargetId) && r.Status == "Pending")
                .GroupBy(r => r.TargetId)
                .Select(g => new { TargetId = g.Key, Count = g.Count() })
                .ToListAsync();

            return rows.ToDictionary(x => (targetType, x.TargetId), x => x.Count);
        }

        public async Task<(List<ReviewReport> Items, int TotalCount)> GetPagedAsync(string? status, int page, int pageSize)
        {
            var query = _context.ReviewReports
                .AsNoTracking()
                .Include(r => r.Reporter)
                .AsQueryable();

            if (!string.IsNullOrEmpty(status))
                query = query.Where(r => r.Status == status);

            query = query.OrderByDescending(r => r.CreatedAt).AsQueryable();

            var total = await query.CountAsync();
            var items = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, total);
        }

        public async Task<ReviewReport?> GetByIdAsync(int reportId)
        {
            return await _context.ReviewReports
                .Include(r => r.Reporter)
                .FirstOrDefaultAsync(r => r.Id == reportId);
        }

        public async Task<int> GetPendingCountAsync()
        {
            return await _context.ReviewReports.CountAsync(r => r.Status == "Pending");
        }

        public async Task<bool> DismissAsync(int reportId, int adminUserId)
        {
            var report = await _context.ReviewReports.FirstOrDefaultAsync(r => r.Id == reportId);
            if (report == null || report.Status != "Pending") return false;

            report.Status = "Dismissed";
            report.ResolvedAt = DateTime.UtcNow;
            report.ResolvedByUserId = adminUserId;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task ResolveByTargetAsync(string targetType, int targetId, int adminUserId)
        {
            var reports = await _context.ReviewReports
                .Where(r => r.TargetType == targetType && r.TargetId == targetId && r.Status == "Pending")
                .ToListAsync();

            foreach (var r in reports)
            {
                r.Status = "Resolved";
                r.ResolvedAt = DateTime.UtcNow;
                r.ResolvedByUserId = adminUserId;
            }
            if (reports.Count > 0)
                await _context.SaveChangesAsync();
        }
    }
}
