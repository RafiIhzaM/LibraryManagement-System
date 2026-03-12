using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Library.Infrastructure.Repo.Interfaces;
using static LibraryManagement.API.DTOs.UsersResponse;

namespace LibraryManagement.API.Controllers
{
    [Route("api/users")]
    [ApiController]
    // [Authorize] // Uncomment ini nanti jika konfigurasi JWT di Program.cs sudah selesai
    public class UsersControllerAPI : ControllerBase
    {
        private readonly IUserRepo _repo;
        private readonly ILogger<UsersControllerAPI> _logger;

        public UsersControllerAPI(IUserRepo repo, ILogger<UsersControllerAPI> logger)
        {
            _repo = repo;
            _logger = logger;
        }

        // GET: api/users
        // Idealnya ini diberi [Authorize(Roles = "Admin")] agar member biasa tidak bisa melihat list semua user
        [HttpGet]
        public async Task<IActionResult> GetAllUsers()
        {
            var users = await _repo.GetAllUsersAsync();
            var response = users.Select(u => new UserResponse
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                Role = u.Role,
                CreatedAt = u.CreatedAt
            }).ToList();

            return Ok(response);
        }

        // GET: api/users/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUserById(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            var response = new UserResponse
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                CreatedAt = user.CreatedAt
            };

            return Ok(response);
        }

        // PUT: api/users/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserRequest request)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            // Validasi duplikasi email jika email diubah
            if (!string.IsNullOrWhiteSpace(request.Email) && request.Email != user.Email)
            {
                bool isEmailTaken = await _repo.IsEmailExistsAsync(request.Email, id);
                if (isEmailTaken) return Conflict(new { message = "Email sudah digunakan oleh akun lain." });

                user.Email = request.Email;
            }

            if (!string.IsNullOrWhiteSpace(request.FullName))
                user.FullName = request.FullName;

            if (!string.IsNullOrWhiteSpace(request.Role) && User.IsInRole("Admin"))
                user.Role = request.Role; // Catatan: Pastikan hanya role tertentu (misal Admin) yang bisa mengubah ini

            await _repo.UpdateUserAsync(user);

            return Ok(new { message = "Profil berhasil diupdate." });
        }

        // DELETE: api/users/{id}
        // [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            await _repo.DeleteUserAsync(user);

            return Ok(new { message = "User berhasil dihapus." });
        }
    }
}