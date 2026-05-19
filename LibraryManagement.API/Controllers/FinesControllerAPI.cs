using Library.Core.Exceptions;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class FinesController : ControllerBase
    {
        private readonly IFineRepo _fineRepo;
        private readonly ILogger<FinesController> _logger;

        public FinesController(IFineRepo fineRepo, ILogger<FinesController> logger)
        {
            _fineRepo = fineRepo;
            _logger = logger;
        }

        [HttpGet("my-fines")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyFines()
        {
            try
            {
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                    return Unauthorized(new { message = "Sesi tidak valid." });

                var fines = await _fineRepo.GetMyFinesAsync(userId);
                var response = fines.Select(f => new FineResponse
                {
                    Id = f.Id,
                    LoanId = f.LoanId,
                    UserId = f.UserId,
                    UserName = f.User.FullName,
                    BookTitle = f.Loan.Book.Title,
                    Amount = f.Amount,
                    Status = f.Status,
                    CreatedAt = f.CreatedAt,
                    PaidAt = f.PaidAt
                });

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching my fines");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpGet("all")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetAllFines([FromQuery] string? status)
        {
            try
            {
                var fines = await _fineRepo.GetAllFinesAsync(status);
                var response = fines.Select(f => new FineResponse
                {
                    Id = f.Id,
                    LoanId = f.LoanId,
                    UserId = f.UserId,
                    UserName = f.User.FullName,
                    UserEmail = f.User.Email,
                    UserPhone = f.User.PhoneNumber,
                    BookTitle = f.Loan.Book.Title,
                    Amount = f.Amount,
                    Status = f.Status,
                    CreatedAt = f.CreatedAt,
                    PaidAt = f.PaidAt
                });

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching all fines");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpPut("pay/{fineId}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> MarkAsPaid(int fineId)
        {
            try
            {
                var result = await _fineRepo.MarkAsPaidAsync(fineId);
                return Ok(new { message = "Denda berhasil ditandai lunas.", status = result.Status, paidAt = result.PaidAt });
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "MarkAsPaid failed for fineId {FineId}", fineId);
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }
    }
}
