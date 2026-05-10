using Microsoft.AspNetCore.Mvc;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/book")]
    [ApiController]
    public class RecommendationControllerAPI : ControllerBase
    {
        private readonly IBookRepo _repo;
        private readonly ILogger<RecommendationControllerAPI> _logger;

        public RecommendationControllerAPI(IBookRepo repo, ILogger<RecommendationControllerAPI> logger)
        {
            _repo = repo;
            _logger = logger;
        }

        [HttpGet("{id}/similar")]
        [AllowAnonymous]
        public async Task<IActionResult> GetSimilarBooks(int id)
        {
            try
            {
                var books = await _repo.GetSimilarBooksAsync(id);
                var result = books.Select(b => new BookRecommendationResponse
                {
                    Id = b.Id,
                    Title = b.Title,
                    AuthorName = b.Authors.FirstOrDefault()?.Authorname ?? "Penulis Anonim",
                    AverageRating = b.AverageRating,
                    ReviewCount = b.ReviewCount,
                    MainCoverUrl = b.BookImages.FirstOrDefault(img => img.IsPrimary == true)?.ImageUrl
                                   ?? b.BookImages.FirstOrDefault()?.ImageUrl
                });
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting similar books for bookId {BookId}", id);
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpGet("recommendations")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetPersonalRecommendations()
        {
            try
            {
                var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!int.TryParse(userIdStr, out var userId))
                    return Unauthorized(new { message = "Token tidak valid." });

                var books = await _repo.GetPersonalRecommendationsAsync(userId);
                var result = books.Select(b => new BookRecommendationResponse
                {
                    Id = b.Id,
                    Title = b.Title,
                    AuthorName = b.Authors.FirstOrDefault()?.Authorname ?? "Penulis Anonim",
                    AverageRating = b.AverageRating,
                    ReviewCount = b.ReviewCount,
                    MainCoverUrl = b.BookImages.FirstOrDefault(img => img.IsPrimary == true)?.ImageUrl
                                   ?? b.BookImages.FirstOrDefault()?.ImageUrl
                });
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting personal recommendations");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }
    }
}
