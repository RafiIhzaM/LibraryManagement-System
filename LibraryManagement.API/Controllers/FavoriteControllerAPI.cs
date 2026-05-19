using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Library.Infrastructure.Repo.Interfaces;

namespace LibraryManagement.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // Wajib login untuk semua endpoint di controller ini
    public class FavoritesController : ControllerBase
    {
        private readonly IFavoriteRepo _favoriteRepo;
        private readonly ILogger<FavoritesController> _logger;

        // Gunakan Repo, bukan DbContext
        public FavoritesController(IFavoriteRepo favoriteRepo, ILogger<FavoritesController> logger)
        {
            _favoriteRepo = favoriteRepo;
            _logger = logger;
        }

        // POST: api/favorites/toggle
        // Fungsi ini akan Menambah jika belum ada, atau Menghapus jika sudah ada
        [HttpPost("toggle")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> ToggleFavorite([FromBody] BorrowBookRequest request)
        {
            try
            {
                var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (!int.TryParse(userIdStr, out int userId)) return Unauthorized(new { message = "Sesi tidak valid." });

                // Cek apakah buku sudah difavoritkan
                var existingFav = await _favoriteRepo.GetFavoriteAsync(userId, request.BookId);

                if (existingFav != null)
                {
                    // Jika sudah ada -> Hapus (Un-favorite)
                    await _favoriteRepo.DeleteFavoriteAsync(existingFav);
                    return Ok(new { message = "Dihapus dari favorit.", isFavorite = false });
                }
                else
                {
                    // Jika belum ada -> Tambah (Favorite)
                    var newFav = new Favorite
                    {
                        UserId = userId,
                        BookId = request.BookId
                    };
                    await _favoriteRepo.AddFavoriteAsync(newFav);
                    return Ok(new { message = "Ditambahkan ke favorit!", isFavorite = true });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error toggling favorite");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        // GET: api/favorites/check/{bookId}
        [HttpGet("check/{bookId}")]
        public async Task<IActionResult> CheckIsFavorite(int bookId)
        {
            try
            {
                var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                // Jika tidak ada user ID (misal token kadaluarsa), anggap saja false
                if (!int.TryParse(userIdStr, out int userId)) return Ok(new { isFavorite = false });

                bool isFav = await _favoriteRepo.CheckIsFavoriteAsync(userId, bookId);
                return Ok(new { isFavorite = isFav });
            }
            catch
            {
                // Jika error, kembalikan false agar UI tidak crash
                return Ok(new { isFavorite = false });
            }
        }

        // GET: api/favorites/my-favorites
        [HttpGet("my-favorites")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyFavorites()
        {
            try
            {
                var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (!int.TryParse(userIdStr, out int userId)) return Unauthorized(new { message = "Sesi tidak valid." });

                var favorites = await _favoriteRepo.GetMyFavoritesAsync(userId);

                // Format data untuk Frontend (Mapping ke Anonymous Object / DTO)
                var result = favorites.Select(f => new
                {
                    id = f.Book.Id,
                    title = f.Book.Title,
                    author = f.Book.Authors.FirstOrDefault()?.Authorname ?? "Penulis Anonim",
                    category = f.Book.Category?.Name,
                    image = f.Book.BookImages.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl
                            ?? f.Book.BookImages.FirstOrDefault()?.ImageUrl
                });

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching favorites");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }
    }
}