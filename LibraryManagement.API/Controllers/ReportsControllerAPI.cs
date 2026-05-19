using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/reports")]
    [ApiController]
    [Authorize]
    public class ReportsControllerAPI : ControllerBase
    {
        private static readonly string[] ValidReasons = new[]
        {
            "Spam", "TidakSenonoh", "Pelecehan", "InformasiSalah", "Lainnya"
        };

        private static readonly string[] ValidTargets = new[] { "Review", "Reply" };

        private readonly IReviewReportRepo _reportRepo;
        private readonly IReviewRepo _reviewRepo;
        private readonly IReviewReplyRepo _replyRepo;
        private readonly ILogger<ReportsControllerAPI> _logger;

        public ReportsControllerAPI(
            IReviewReportRepo reportRepo,
            IReviewRepo reviewRepo,
            IReviewReplyRepo replyRepo,
            ILogger<ReportsControllerAPI> logger)
        {
            _reportRepo = reportRepo;
            _reviewRepo = reviewRepo;
            _replyRepo = replyRepo;
            _logger = logger;
        }

        // POST: api/reports
        [HttpPost]
        public async Task<IActionResult> CreateReport([FromBody] CreateReportRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out var userId)) return Unauthorized();

            if (!ValidTargets.Contains(request.TargetType))
                return BadRequest(new { message = "Tipe target tidak valid." });
            if (!ValidReasons.Contains(request.Reason))
                return BadRequest(new { message = "Alasan tidak valid." });

            if (request.Reason == "Lainnya" && string.IsNullOrWhiteSpace(request.CustomReason))
                return BadRequest(new { message = "Mohon jelaskan alasan laporan Anda." });

            try
            {
                // Validasi target ada & bukan milik sendiri
                if (request.TargetType == "Review")
                {
                    var review = await _reviewRepo.GetByIdAsync(request.TargetId);
                    if (review == null || review.IsDeleted)
                        return NotFound(new { message = "Ulasan tidak ditemukan." });
                    if (review.UserId == userId)
                        return BadRequest(new { message = "Anda tidak dapat melaporkan ulasan sendiri." });
                }
                else
                {
                    var reply = await _replyRepo.GetByIdAsync(request.TargetId);
                    if (reply == null || reply.IsDeleted)
                        return NotFound(new { message = "Balasan tidak ditemukan." });
                    if (reply.UserId == userId)
                        return BadRequest(new { message = "Anda tidak dapat melaporkan balasan sendiri." });
                }

                if (await _reportRepo.HasUserReportedAsync(request.TargetType, request.TargetId, userId))
                    return BadRequest(new { message = "Anda sudah melaporkan komentar ini sebelumnya." });

                await _reportRepo.AddReportAsync(
                    request.TargetType,
                    request.TargetId,
                    userId,
                    request.Reason,
                    request.Reason == "Lainnya" ? request.CustomReason?.Trim() : null
                );

                return Ok(new { message = "Laporan terkirim. Tim kami akan meninjau dalam waktu dekat." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating report by user {UserId}", userId);
                return StatusCode(500, new { message = "Gagal mengirim laporan." });
            }
        }
    }
}
