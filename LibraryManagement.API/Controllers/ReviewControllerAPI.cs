using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/reviews")]
    [ApiController]
    [Authorize]
    public class ReviewControllerAPI : ControllerBase
    {
        public const int AutoHideThreshold = 5;

        private readonly IReviewRepo _reviewRepo;
        private readonly IReviewReplyRepo _replyRepo;
        private readonly IReviewLikeRepo _likeRepo;
        private readonly IReviewReportRepo _reportRepo;
        private readonly ILogger<ReviewControllerAPI> _logger;

        public ReviewControllerAPI(
            IReviewRepo reviewRepo,
            IReviewReplyRepo replyRepo,
            IReviewLikeRepo likeRepo,
            IReviewReportRepo reportRepo,
            ILogger<ReviewControllerAPI> logger)
        {
            _reviewRepo = reviewRepo;
            _replyRepo = replyRepo;
            _likeRepo = likeRepo;
            _reportRepo = reportRepo;
            _logger = logger;
        }

        private int? CurrentUserId()
        {
            var idStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(idStr, out var id) ? id : null;
        }

        // POST: api/reviews
        [HttpPost]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> SubmitReview([FromBody] SubmitReviewRequest request)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            if (request.Rating < 1 || request.Rating > 5)
                return BadRequest(new { message = "Rating harus antara 1 dan 5." });

            try
            {
                bool hasReturned = await _reviewRepo.HasReturnedBookAsync(userId.Value, request.BookId);
                if (!hasReturned)
                    return StatusCode(403, new { message = "Anda hanya dapat mengulas buku yang sudah dikembalikan." });

                var review = await _reviewRepo.UpsertReviewAsync(userId.Value, request.BookId, request.Rating, request.Comment);

                var likeCount = (await _likeRepo.GetLikeCountsAsync("Review", new[] { review.Id })).GetValueOrDefault(review.Id, 0);
                var hasLiked = (await _likeRepo.GetUserLikedTargetsAsync("Review", new[] { review.Id }, userId.Value)).Contains(review.Id);

                return Ok(new ReviewResponse
                {
                    Id = review.Id,
                    UserId = review.UserId,
                    UserName = review.User?.FullName ?? "",
                    BookId = review.BookId,
                    Rating = review.Rating,
                    Comment = review.Comment,
                    CreatedAt = review.CreatedAt,
                    UpdatedAt = review.UpdatedAt,
                    IsEdited = review.UpdatedAt.HasValue,
                    IsDeleted = review.IsDeleted,
                    LikeCount = likeCount,
                    HasLiked = hasLiked,
                    Replies = new List<ReviewReplyResponse>()
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error submitting review for book {BookId} by user {UserId}", request.BookId, userId);
                return StatusCode(500, new { message = "Gagal menyimpan ulasan. Silakan coba lagi." });
            }
        }

        // GET: api/reviews/book/{bookId}
        [HttpGet("book/{bookId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBookReviews(int bookId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string sort = "newest")
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 50) pageSize = 10;
            if (sort != "newest" && sort != "top") sort = "newest";

            try
            {
                var (items, total) = await _reviewRepo.GetBookReviewsPagedAsync(bookId, page, pageSize, sort);
                var currentUserId = CurrentUserId();

                var reviewIds = items.Select(r => r.Id).ToList();
                var replies = await _replyRepo.GetRepliesForReviewsAsync(reviewIds);
                var replyIds = replies.Select(r => r.Id).ToList();

                var reviewLikeCounts = await _likeRepo.GetLikeCountsAsync("Review", reviewIds);
                var replyLikeCounts = await _likeRepo.GetLikeCountsAsync("Reply", replyIds);

                var userReviewLikes = currentUserId.HasValue
                    ? await _likeRepo.GetUserLikedTargetsAsync("Review", reviewIds, currentUserId.Value)
                    : new HashSet<int>();
                var userReplyLikes = currentUserId.HasValue
                    ? await _likeRepo.GetUserLikedTargetsAsync("Reply", replyIds, currentUserId.Value)
                    : new HashSet<int>();

                var reviewReportCounts = await _reportRepo.GetReportCountsAsync("Review", reviewIds);
                var replyReportCounts = await _reportRepo.GetReportCountsAsync("Reply", replyIds);

                var responses = items.Select(r =>
                {
                    var reportCount = reviewReportCounts.TryGetValue(("Review", r.Id), out var rc) ? rc : 0;
                    var isHidden = reportCount >= AutoHideThreshold && !r.IsDeleted && r.UserId != currentUserId;
                    return new ReviewResponse
                    {
                        Id = r.Id,
                        UserId = r.UserId,
                        UserName = r.User?.FullName ?? "",
                        BookId = r.BookId,
                        Rating = r.Rating,
                        Comment = r.Comment,
                        CreatedAt = r.CreatedAt,
                        UpdatedAt = r.UpdatedAt,
                        IsEdited = r.UpdatedAt.HasValue,
                        IsDeleted = r.IsDeleted,
                        IsHidden = isHidden,
                        LikeCount = reviewLikeCounts.TryGetValue(r.Id, out var lc) ? lc : 0,
                        HasLiked = userReviewLikes.Contains(r.Id),
                        Replies = replies
                            .Where(rep => rep.ReviewId == r.Id)
                            .Select(rep =>
                            {
                                var rRepCount = replyReportCounts.TryGetValue(("Reply", rep.Id), out var rrc) ? rrc : 0;
                                var isReplyHidden = rRepCount >= AutoHideThreshold && !rep.IsDeleted && rep.UserId != currentUserId;
                                return new ReviewReplyResponse
                                {
                                    Id = rep.Id,
                                    ReviewId = rep.ReviewId,
                                    UserId = rep.UserId,
                                    UserName = rep.User?.FullName ?? "",
                                    Content = rep.Content,
                                    CreatedAt = rep.CreatedAt,
                                    UpdatedAt = rep.UpdatedAt,
                                    IsEdited = rep.UpdatedAt.HasValue,
                                    IsDeleted = rep.IsDeleted,
                                    LikeCount = replyLikeCounts.TryGetValue(rep.Id, out var rlc) ? rlc : 0,
                                    HasLiked = userReplyLikes.Contains(rep.Id),
                                    IsHidden = isReplyHidden
                                };
                            })
                            .ToList()
                    };
                }).ToList();

                return Ok(new ReviewPagedResponse
                {
                    Items = responses,
                    TotalCount = total,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = (int)Math.Ceiling((double)total / pageSize)
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching reviews for book {BookId}", bookId);
                return StatusCode(500, new { message = "Gagal memuat ulasan." });
            }
        }

        // GET: api/reviews/my-review/{bookId}
        [HttpGet("my-review/{bookId}")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyReview(int bookId)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            var review = await _reviewRepo.GetUserReviewAsync(userId.Value, bookId);
            if (review == null || review.IsDeleted) return Ok(null);

            return Ok(new ReviewResponse
            {
                Id = review.Id,
                UserId = review.UserId,
                UserName = review.User?.FullName ?? "",
                BookId = review.BookId,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAt = review.CreatedAt,
                UpdatedAt = review.UpdatedAt,
                IsEdited = review.UpdatedAt.HasValue,
                IsDeleted = review.IsDeleted
            });
        }

        // POST: api/reviews/{reviewId}/replies
        [HttpPost("{reviewId}/replies")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CreateReply(int reviewId, [FromBody] CreateReplyRequest request)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(new { message = "Balasan tidak boleh kosong." });
            if (request.Content.Length > 500)
                return BadRequest(new { message = "Balasan maksimal 500 karakter." });

            try
            {
                var review = await _reviewRepo.GetByIdAsync(reviewId);
                if (review == null || review.IsDeleted)
                    return NotFound(new { message = "Ulasan tidak ditemukan." });

                bool hasReturned = await _reviewRepo.HasReturnedBookAsync(userId.Value, review.BookId);
                if (!hasReturned)
                    return StatusCode(403, new { message = "Anda hanya dapat membalas ulasan untuk buku yang sudah Anda kembalikan." });

                var reply = await _replyRepo.AddReplyAsync(reviewId, userId.Value, request.Content.Trim());

                return Ok(new ReviewReplyResponse
                {
                    Id = reply.Id,
                    ReviewId = reply.ReviewId,
                    UserId = reply.UserId,
                    UserName = reply.User?.FullName ?? "",
                    Content = reply.Content,
                    CreatedAt = reply.CreatedAt,
                    UpdatedAt = reply.UpdatedAt,
                    IsEdited = false,
                    IsDeleted = false,
                    LikeCount = 0,
                    HasLiked = false,
                    IsHidden = false
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating reply for review {ReviewId} by user {UserId}", reviewId, userId);
                return StatusCode(500, new { message = "Gagal membuat balasan." });
            }
        }

        // PUT: api/reviews/replies/{id}
        [HttpPut("replies/{id}")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> UpdateReply(int id, [FromBody] UpdateReplyRequest request)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(new { message = "Balasan tidak boleh kosong." });
            if (request.Content.Length > 500)
                return BadRequest(new { message = "Balasan maksimal 500 karakter." });

            var reply = await _replyRepo.UpdateReplyAsync(id, userId.Value, request.Content.Trim());
            if (reply == null) return StatusCode(403, new { message = "Anda tidak dapat mengedit balasan ini." });

            var likeCount = (await _likeRepo.GetLikeCountsAsync("Reply", new[] { reply.Id })).GetValueOrDefault(reply.Id, 0);
            var hasLiked = (await _likeRepo.GetUserLikedTargetsAsync("Reply", new[] { reply.Id }, userId.Value)).Contains(reply.Id);

            return Ok(new ReviewReplyResponse
            {
                Id = reply.Id,
                ReviewId = reply.ReviewId,
                UserId = reply.UserId,
                UserName = reply.User?.FullName ?? "",
                Content = reply.Content,
                CreatedAt = reply.CreatedAt,
                UpdatedAt = reply.UpdatedAt,
                IsEdited = true,
                IsDeleted = reply.IsDeleted,
                LikeCount = likeCount,
                HasLiked = hasLiked,
                IsHidden = false
            });
        }

        // POST: api/reviews/{id}/like
        [HttpPost("{id}/like")]
        [Authorize]
        public async Task<IActionResult> ToggleReviewLike(int id)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            var review = await _reviewRepo.GetByIdAsync(id);
            if (review == null || review.IsDeleted)
                return NotFound(new { message = "Ulasan tidak ditemukan." });

            var (liked, total) = await _likeRepo.ToggleLikeAsync("Review", id, userId.Value);
            return Ok(new { liked, totalLikes = total });
        }

        // POST: api/reviews/replies/{id}/like
        [HttpPost("replies/{id}/like")]
        [Authorize]
        public async Task<IActionResult> ToggleReplyLike(int id)
        {
            var userId = CurrentUserId();
            if (userId == null) return Unauthorized();

            var reply = await _replyRepo.GetByIdAsync(id);
            if (reply == null || reply.IsDeleted)
                return NotFound(new { message = "Balasan tidak ditemukan." });

            var (liked, total) = await _likeRepo.ToggleLikeAsync("Reply", id, userId.Value);
            return Ok(new { liked, totalLikes = total });
        }
    }
}
