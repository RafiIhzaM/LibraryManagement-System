using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using static LibraryManagement.API.DTOs.UsersResponse;

namespace LibraryManagement.API.Controllers
{
    [Route("api/users")]
    [ApiController]
    [Authorize]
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
        [HttpGet]
        [Authorize(Roles = "Admin,SuperAdmin")]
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
        [Authorize(Roles = "Admin,SuperAdmin")]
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
        [Authorize(Roles = "Admin,SuperAdmin")]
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

            // Role change: hanya SuperAdmin yang boleh mengubah role.
            // Mencegah Admin biasa eskalasi diri sendiri / user lain ke SuperAdmin.
            if (!string.IsNullOrWhiteSpace(request.Role) && request.Role != user.Role)
            {
                if (!User.IsInRole("SuperAdmin"))
                    return Forbid();

                var callerIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (int.TryParse(callerIdStr, out int callerId) && callerId == id)
                    return BadRequest(new { message = "Anda tidak dapat mengubah role akun Anda sendiri." });

                var allowedRoles = new[] { "Customer", "Admin", "SuperAdmin" };
                if (!allowedRoles.Contains(request.Role))
                    return BadRequest(new { message = "Role tidak valid." });

                user.Role = request.Role;
            }

            await _repo.UpdateUserAsync(user);

            return Ok(new { message = "Profil berhasil diupdate." });
        }

        // DELETE: api/users/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var user = await _repo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            await _repo.DeleteUserAsync(user);

            return Ok(new { message = "User berhasil dihapus." });
        }

        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var user = await _repo.GetUserByIdAsync(userId);
            if (user == null) return NotFound("User tidak ditemukan.");

            // Jangan kirim PasswordHash ke Frontend!
            return Ok(new
            {
                id = user.Id,
                fullName = user.FullName,
                email = user.Email,
                phoneNumber = user.PhoneNumber,
                role = user.Role,
                status = user.Status,
                createdAt = user.CreatedAt
            });
        }

        // PUT: api/users/profile
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            try
            {
                var user = await _repo.GetUserByIdAsync(userId);
                if (user == null) return NotFound("User tidak ditemukan.");

                user.FullName = request.FullName;
                user.PhoneNumber = request.PhoneNumber;

                if (!string.IsNullOrEmpty(request.CurrentPassword) && !string.IsNullOrEmpty(request.NewPassword))
                {
                    bool isPasswordValid = BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash);
                    if (!isPasswordValid)
                        return BadRequest(new { message = "Password saat ini salah." });

                    user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
                }

                await _repo.UpdateUserAsync(user);

                return Ok(new { message = "Profil berhasil diperbarui!", fullName = user.FullName });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating profile for user ID: {UserId}", userId);
                return StatusCode(500, new { message = "Gagal memperbarui profil. Silakan coba lagi." });
            }
        }
    }
}