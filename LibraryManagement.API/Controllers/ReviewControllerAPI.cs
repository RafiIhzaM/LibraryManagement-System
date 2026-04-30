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
        private readonly IReviewRepo _reviewRepo;
        private readonly ILogger<ReviewControllerAPI> _logger;

        public ReviewControllerAPI(IReviewRepo reviewRepo, ILogger<ReviewControllerAPI> logger)
        {
            _reviewRepo = reviewRepo;
            _logger = logger;
        }

        // POST: api/reviews
        [HttpPost]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> SubmitReview([FromBody] SubmitReviewRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            if (request.Rating < 1 || request.Rating > 5)
                return BadRequest(new { message = "Rating harus antara 1 dan 5." });

            try
            {
                bool hasReturned = await _reviewRepo.HasReturnedBookAsync(userId, request.BookId);
                if (!hasReturned)
                    return StatusCode(403, new { message = "Anda hanya dapat mengulas buku yang sudah dikembalikan." });

                var review = await _reviewRepo.UpsertReviewAsync(userId, request.BookId, request.Rating, request.Comment);

                return Ok(new ReviewResponse
                {
                    Id = review.Id,
                    UserId = review.UserId,
                    UserName = review.User?.FullName ?? "",
                    BookId = review.BookId,
                    Rating = review.Rating,
                    Comment = review.Comment,
                    CreatedAt = review.CreatedAt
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
        public async Task<IActionResult> GetBookReviews(int bookId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 50) pageSize = 10;

            try
            {
                var (items, total) = await _reviewRepo.GetBookReviewsPagedAsync(bookId, page, pageSize);

                return Ok(new ReviewPagedResponse
                {
                    Items = items.Select(r => new ReviewResponse
                    {
                        Id = r.Id,
                        UserId = r.UserId,
                        UserName = r.User?.FullName ?? "",
                        BookId = r.BookId,
                        Rating = r.Rating,
                        Comment = r.Comment,
                        CreatedAt = r.CreatedAt
                    }).ToList(),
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
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var review = await _reviewRepo.GetUserReviewAsync(userId, bookId);
            if (review == null) return NotFound();

            return Ok(new ReviewResponse
            {
                Id = review.Id,
                UserId = review.UserId,
                UserName = review.User?.FullName ?? "",
                BookId = review.BookId,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAt = review.CreatedAt
            });
        }
    }
}
