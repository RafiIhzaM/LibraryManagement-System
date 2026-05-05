using Library.Infrastructure.Repositories;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    // Wajib login untuk meminjam buku
    [Authorize]
    public class LoansController : ControllerBase
    {
        private readonly ILoanRepo _loanRepo;

        public LoansController(ILoanRepo loanRepo)
        {
            _loanRepo = loanRepo;
        }

        [HttpPost("borrow")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> BorrowBook([FromBody] BorrowBookRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                // 1. Ekstrak User ID dari Token JWT dengan AMAN
                // Kita ambil dari "ClaimTypes.NameIdentifier" yang Anda set di AuthController
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                {
                    return Unauthorized(new { message = "Sesi tidak valid. Silakan login kembali." });
                }

                // 2. Panggil Repository (Hanya passing integer)
                // Repo mengembalikan Entity Loan
                var loanEntity = await _loanRepo.BorrowBookAsync(userId, request.BookId);

                // 3. Mapping Entity menjadi DTO Response
                var response = new LoanResponse
                {
                    LoanId = loanEntity.Id,
                    BookId = loanEntity.BookId,
                    BookTitle = loanEntity.Book.Title, // Diambil dari objek yang di-'tempelkan' di Repo

                    // Opsional: Ambil cover utama jika ada
                    BookCoverUrl = loanEntity.Book.BookImages?.FirstOrDefault(i => i.IsPrimary.GetValueOrDefault())?.ImageUrl ?? "",

                    UserId = loanEntity.UserId,
                    UserName = loanEntity.User.FullName,
                    BorrowDate = loanEntity.BorrowDate,
                    DueDate = loanEntity.DueDate,
                    Status = loanEntity.Status,
                    Message = "Berhasil! Buku ditambahkan ke daftar pinjaman Anda."
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                // Jika validasi di repo gagal (misal: stok habis), lempar BadRequest
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("my-books")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyBooks()
        {
            try
            {
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                    return Unauthorized(new { message = "Sesi tidak valid." });

                var loans = await _loanRepo.GetMyLoansAsync(userId);

                // Map ke DTO
                var response = loans.Select(loan => new LoanResponse
                {
                    LoanId = loan.Id,
                    BookId = loan.BookId,
                    BookTitle = loan.Book.Title,
                    BookCoverUrl = loan.Book.BookImages?.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl ?? "",
                    BorrowDate = loan.BorrowDate,
                    DueDate = loan.DueDate,
                    ReturnDate = loan.ReturnDate,
                    Status = loan.Status,
                    ExtensionCount = loan.ExtensionCount
                }).ToList();

                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Terjadi kesalahan server.", error = ex.Message });
            }
        }

        // GET: api/loans/all
        // Hanya Admin yang bisa melihat semua transaksi
        [HttpGet("all")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllLoans()
        {
            try
            {
                var loans = await _loanRepo.GetAllLoansAsync();
                var response = loans.Select(loan => new LoanResponse
                {
                    LoanId = loan.Id,
                    BookId = loan.BookId,
                    BookTitle = loan.Book.Title,
                    UserId = loan.UserId,
                    UserName = loan.User.FullName,
                    UserEmail = loan.User.Email,
                    UserPhone = loan.User.PhoneNumber,
                    BorrowDate = loan.BorrowDate,
                    DueDate = loan.DueDate,
                    ReturnDate = loan.ReturnDate,
                    Status = loan.Status
                });
                return Ok(response);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/loans/approve/{id}
        [HttpPut("approve/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ApproveLoan(int id)
        {
            try
            {
                var result = await _loanRepo.ApproveLoanAsync(id);
                return Ok(new { message = "Peminjaman disetujui.", status = result.Status });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/loans/reject/{id}
        [HttpPut("reject/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RejectLoan(int id)
        {
            try
            {
                var result = await _loanRepo.RejectLoanAsync(id);
                return Ok(new { message = "Peminjaman ditolak. Stok buku dikembalikan.", status = result.Status });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/loans/return/{id}
        [HttpPut("return/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ReturnLoan(int id)
        {
            try
            {
                var result = await _loanRepo.ReturnLoanAsync(id);
                return Ok(new { message = "Buku berhasil dikembalikan. Stok bertambah.", status = result.Status });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/loans/{id}/extend
        [HttpPut("{id}/extend")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> ExtendLoan(int id)
        {
            try
            {
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                    return Unauthorized(new { message = "Sesi tidak valid." });

                var result = await _loanRepo.ExtendLoanAsync(id, userId);
                return Ok(new
                {
                    message = "Peminjaman berhasil diperpanjang 7 hari.",
                    dueDate = result.DueDate,
                    extensionCount = result.ExtensionCount
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}