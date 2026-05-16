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

        public FinesController(IFineRepo fineRepo)
        {
            _fineRepo = fineRepo;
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
                return StatusCode(500, new { message = "Terjadi kesalahan server.", error = ex.Message });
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
                return BadRequest(new { message = ex.Message });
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
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
