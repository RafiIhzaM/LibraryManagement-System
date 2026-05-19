using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/admin/reports")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class AdminReportsControllerAPI : ControllerBase
    {
        private readonly IReviewReportRepo _reportRepo;
        private readonly IReviewRepo _reviewRepo;
        private readonly IReviewReplyRepo _replyRepo;
        private readonly ILogger<AdminReportsControllerAPI> _logger;

        public AdminReportsControllerAPI(
            IReviewReportRepo reportRepo,
            IReviewRepo reviewRepo,
            IReviewReplyRepo replyRepo,
            ILogger<AdminReportsControllerAPI> logger)
        {
            _reportRepo = reportRepo;
            _reviewRepo = reviewRepo;
            _replyRepo = replyRepo;
            _logger = logger;
        }

        private int? CurrentAdminId()
        {
            var idStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(idStr, out var id) ? id : null;
        }

        // GET: api/admin/reports?status=Pending&page=1&pageSize=10
        [HttpGet]
        public async Task<IActionResult> GetReports([FromQuery] string? status = "Pending", [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 50) pageSize = 10;
            if (!string.IsNullOrEmpty(status) && status != "Pending" && status != "Resolved" && status != "Dismissed")
                status = "Pending";

            var (items, total) = await _reportRepo.GetPagedAsync(status, page, pageSize);
            var pendingCount = await _reportRepo.GetPendingCountAsync();

            var responses = new List<ReportItemResponse>();
            foreach (var r in items)
            {
                var resp = new ReportItemResponse
                {
                    Id = r.Id,
                    TargetType = r.TargetType,
                    TargetId = r.TargetId,
                    ReporterName = r.Reporter?.FullName ?? "",
                    ReporterUserId = r.ReporterUserId,
                    Reason = r.Reason,
                    CustomReason = r.CustomReason,
                    Status = r.Status,
                    CreatedAt = r.CreatedAt
                };

                if (r.TargetType == "Review")
                {
                    var review = await _reviewRepo.GetByIdAsync(r.TargetId);
                    if (review != null)
                    {
                        resp.TargetContentPreview = review.Comment;
                        resp.TargetAuthorName = review.User?.FullName ?? "";
                        resp.BookId = review.BookId;
                        resp.BookTitle = review.Book?.Title;
                        resp.TargetDeleted = review.IsDeleted;
                    }
                }
                else if (r.TargetType == "Reply")
                {
                    var reply = await _replyRepo.GetByIdAsync(r.TargetId);
                    if (reply != null)
                    {
                        resp.TargetContentPreview = reply.Content;
                        resp.TargetAuthorName = reply.User?.FullName ?? "";
                        resp.TargetDeleted = reply.IsDeleted;
                        var bookId = await _replyRepo.GetBookIdByReviewIdAsync(reply.ReviewId);
                        resp.BookId = bookId;
                    }
                }

                responses.Add(resp);
            }

            return Ok(new ReportPagedResponse
            {
                Items = responses,
                TotalCount = total,
                PendingCount = pendingCount,
                PageNumber = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)total / pageSize)
            });
        }

        // GET: api/admin/reports/pending-count
        [HttpGet("pending-count")]
        public async Task<IActionResult> GetPendingCount()
        {
            var count = await _reportRepo.GetPendingCountAsync();
            return Ok(new { count });
        }

        // PUT: api/admin/reports/{id}/dismiss
        [HttpPut("{id}/dismiss")]
        public async Task<IActionResult> Dismiss(int id)
        {
            var adminId = CurrentAdminId();
            if (adminId == null) return Unauthorized();

            var ok = await _reportRepo.DismissAsync(id, adminId.Value);
            if (!ok) return BadRequest(new { message = "Laporan tidak ditemukan atau sudah ditangani." });
            return Ok(new { message = "Laporan diabaikan." });
        }

        // DELETE: api/admin/reports/target  (delete the underlying comment and resolve all related reports)
        [HttpDelete("target")]
        public async Task<IActionResult> DeleteTarget([FromQuery] string targetType, [FromQuery] int targetId)
        {
            var adminId = CurrentAdminId();
            if (adminId == null) return Unauthorized();

            if (targetType != "Review" && targetType != "Reply")
                return BadRequest(new { message = "Tipe target tidak valid." });

            bool deleted;
            if (targetType == "Review")
                deleted = await _reviewRepo.SoftDeleteAsync(targetId, adminId.Value);
            else
                deleted = await _replyRepo.SoftDeleteAsync(targetId, adminId.Value);

            if (!deleted) return NotFound(new { message = "Konten tidak ditemukan atau sudah dihapus." });

            await _reportRepo.ResolveByTargetAsync(targetType, targetId, adminId.Value);
            return Ok(new { message = "Konten dihapus dan semua laporan terkait diselesaikan." });
        }
    }
}
