using Library.Core.Exceptions;
using Library.Core.Helpers;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/superadmin")]
    [ApiController]
    [Authorize(Roles = "SuperAdmin")]
    public class SuperAdminControllerAPI : ControllerBase
    {
        private readonly IUserRepo _userRepo;
        private readonly ILogger<SuperAdminControllerAPI> _logger;

        public SuperAdminControllerAPI(IUserRepo userRepo, ILogger<SuperAdminControllerAPI> logger)
        {
            _userRepo = userRepo;
            _logger = logger;
        }

        private int GetCurrentUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] string? role = null,
            [FromQuery] string? status = null,
            [FromQuery] bool? isPrivileged = null,
            [FromQuery] string? search = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var result = await _userRepo.GetUsersPagedAsync(role, status, isPrivileged, search, page, pageSize);
            return Ok(new PagedResult<UserManagementResponse>
            {
                Items = result.Items.Select(u => new UserManagementResponse
                {
                    Id = u.Id,
                    FullName = u.FullName,
                    Email = u.Email,
                    PhoneNumber = u.PhoneNumber,
                    Role = u.Role,
                    Status = u.Status,
                    IsPrivileged = u.IsPrivileged,
                    CreatedAt = u.CreatedAt,
                    PenaltyUntil = u.PenaltyUntil
                }).ToList(),
                TotalCount = result.TotalCount,
                PageNumber = result.PageNumber,
                PageSize = result.PageSize
            });
        }

        [HttpGet("users/{id}/activity")]
        public async Task<IActionResult> GetUserActivity(int id)
        {
            var user = await _userRepo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            var activity = await _userRepo.CheckUserActivityAsync(id);
            return Ok(new
            {
                userId = id,
                activeLoans = activity.ActiveLoans,
                unpaidFines = activity.UnpaidFines,
                pendingLoans = activity.PendingLoans,
                postponedLoans = activity.PostponedLoans,
                queueEntries = activity.QueueEntries,
                canDeactivate = activity.CanDeactivate
            });
        }

        [HttpPut("users/{id}/toggle-active")]
        public async Task<IActionResult> ToggleActive(int id)
        {
            var user = await _userRepo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });

            // Proteksi: tidak bisa nonaktifkan diri sendiri
            if (id == GetCurrentUserId())
                return BadRequest(new { message = "Anda tidak dapat menonaktifkan akun Anda sendiri." });

            // SuperAdmin tidak bisa di-toggle oleh siapapun (termasuk SuperAdmin lain) via endpoint ini
            if (user.Role == "SuperAdmin")
                return BadRequest(new { message = "Akun SuperAdmin hanya dapat dikelola melalui database secara langsung." });

            try
            {
                if (user.Status == "Active")
                {
                    if (user.Role == "Customer")
                    {
                        await _userRepo.DeactivateCustomerAsync(id);
                    }
                    else if (user.Role == "Admin")
                    {
                        await _userRepo.UnassignAdminTicketsAsync(id);
                        user.Status = "Inactive";
                        await _userRepo.UpdateUserAsync(user);
                    }
                    return Ok(new { message = "User berhasil dinonaktifkan.", status = "Inactive" });
                }
                else
                {
                    user.Status = "Active";
                    await _userRepo.UpdateUserAsync(user);
                    return Ok(new { message = "User berhasil diaktifkan kembali.", status = "Active" });
                }
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ToggleStatus failed");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpPut("users/{id}/toggle-privileged")]
        public async Task<IActionResult> TogglePrivileged(int id)
        {
            var user = await _userRepo.GetUserByIdAsync(id);
            if (user == null) return NotFound(new { message = "User tidak ditemukan." });
            if (user.Role != "Customer")
                return BadRequest(new { message = "Status Khusus hanya berlaku untuk Customer." });

            user.IsPrivileged = !user.IsPrivileged;
            await _userRepo.UpdateUserAsync(user);

            return Ok(new
            {
                message = user.IsPrivileged
                    ? "Customer berhasil dijadikan KHUSUS."
                    : "Status KHUSUS berhasil dicabut.",
                isPrivileged = user.IsPrivileged
            });
        }

        [HttpPost("users/admin/create")]
        public async Task<IActionResult> CreateAdmin([FromBody] CreateAdminRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.FullName) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
                return BadRequest(new { message = "Nama, email, dan password wajib diisi." });

            if (request.Password.Length < 6)
                return BadRequest(new { message = "Password minimal 6 karakter." });

            if (await _userRepo.IsEmailExistsAsync(request.Email))
                return Conflict(new { message = "Email sudah digunakan oleh akun lain." });

            var admin = new User
            {
                FullName = request.FullName.Trim(),
                Email = request.Email.Trim().ToLower(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = "Admin",
                Status = "Active",
                PhoneNumber = request.PhoneNumber?.Trim(),
                CreatedAt = DateTime.UtcNow
            };
            await _userRepo.AddUserAsync(admin);

            return Ok(new { message = "Admin baru berhasil dibuat.", id = admin.Id });
        }
    }
}
