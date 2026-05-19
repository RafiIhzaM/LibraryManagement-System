using Library.Core.Exceptions;
using Library.Core.Helpers;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repositories;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class LoansController : ControllerBase
    {
        private readonly ILoanRepo _loanRepo;
        private readonly ILogger<LoansController> _logger;

        private static readonly string[] AllowedImageExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
        private const long MaxPhotoSize = 2 * 1024 * 1024; // 2MB

        public LoansController(ILoanRepo loanRepo, ILogger<LoansController> logger)
        {
            _loanRepo = loanRepo;
            _logger = logger;
        }

        private int? GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(claim, out int id) ? id : null;
        }

        private static ExtensionRequestResponse MapExtension(LoanExtensionRequest r, bool includeLoanInfo = false)
        {
            var dto = new ExtensionRequestResponse
            {
                Id = r.Id,
                LoanId = r.LoanId,
                PhotoUrl = r.PhotoUrl,
                Status = r.Status,
                RejectionReason = r.RejectionReason,
                CreatedAt = r.CreatedAt,
                ReviewedAt = r.ReviewedAt
            };

            if (includeLoanInfo && r.Loan != null)
            {
                dto.BookTitle = r.Loan.Book?.Title;
                dto.BookCoverUrl = r.Loan.Book?.BookImages?.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl ?? "";
                dto.UserName = r.Loan.User?.FullName;
                dto.UserEmail = r.Loan.User?.Email;
                dto.UserPhone = r.Loan.User?.PhoneNumber;
                dto.DueDate = r.Loan.DueDate;
                dto.ExtensionCount = r.Loan.ExtensionCount;
            }

            return dto;
        }

        private static LoanResponse MapLoan(Loan loan, bool includeUser = true)
        {
            return new LoanResponse
            {
                LoanId = loan.Id,
                BookId = loan.BookId,
                BookTitle = loan.Book?.Title ?? "",
                BookCoverUrl = loan.Book?.BookImages?.FirstOrDefault(i => i.IsPrimary.GetValueOrDefault())?.ImageUrl ?? "",
                UserId = loan.UserId,
                UserName = includeUser ? (loan.User?.FullName ?? "") : "",
                UserEmail = includeUser ? loan.User?.Email : null,
                UserPhone = includeUser ? loan.User?.PhoneNumber : null,
                UserIsPrivileged = loan.User?.IsPrivileged ?? false,
                BorrowDate = loan.BorrowDate,
                DueDate = loan.DueDate,
                ReturnDate = loan.ReturnDate,
                Status = loan.Status,
                ExtensionCount = loan.ExtensionCount,
                PostponedUntil = loan.PostponedUntil,
                PostponedReason = loan.PostponedReason,
                ExtensionRequests = loan.ExtensionRequests?
                    .OrderByDescending(r => r.CreatedAt)
                    .Select(r => MapExtension(r))
                    .ToList() ?? new List<ExtensionRequestResponse>()
            };
        }

        [HttpPost("borrow")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> BorrowBook([FromBody] BorrowBookRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid. Silakan login kembali." });

                var loan = await _loanRepo.BorrowBookAsync(userId.Value, request.BookId);
                var response = MapLoan(loan);
                response.Message = "Berhasil! Buku ditambahkan ke daftar pinjaman Anda.";
                return Ok(response);
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("my-books")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyBooks()
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });

                var loans = await _loanRepo.GetMyLoansAsync(userId.Value);
                var response = loans.Select(l => MapLoan(l, includeUser: false)).ToList();
                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching my loans");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpGet("all")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetAllLoans()
        {
            try
            {
                var loans = await _loanRepo.GetAllLoansAsync();
                var response = loans.Select(l => MapLoan(l)).ToList();
                return Ok(response);
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("paged")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetLoansPaged(
            [FromQuery] string status = "Pending",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null)
        {
            try
            {
                var result = await _loanRepo.GetLoansPagedAsync(status, page, pageSize, search);
                return Ok(new PagedResult<LoanResponse>
                {
                    Items = result.Items.Select(l => MapLoan(l)).ToList(),
                    TotalCount = result.TotalCount,
                    PageNumber = result.PageNumber,
                    PageSize = result.PageSize
                });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpGet("summary")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetLoansSummary()
        {
            try
            {
                var s = await _loanRepo.GetLoansSummaryAsync();
                return Ok(new
                {
                    pending = s.Pending,
                    postponed = s.Postponed,
                    active = s.Active,
                    returnedHistory = s.ReturnedHistory,
                    pendingExtensions = s.PendingExtensions,
                    unpaidFines = s.UnpaidFines,
                    queueUsers = s.QueueUsers
                });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("approve/{id}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> ApproveLoan(int id)
        {
            try
            {
                var result = await _loanRepo.ApproveLoanAsync(id);
                return Ok(new { message = "Peminjaman disetujui.", status = result.Status });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("reject/{id}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> RejectLoan(int id, [FromBody] RejectLoanRequest dto)
        {
            try
            {
                var result = await _loanRepo.RejectLoanAsync(id, dto.Reason);
                return Ok(new { message = "Peminjaman ditolak. Stok buku dikembalikan.", status = result.Status });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("postpone/{id}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> PostponeLoan(int id, [FromBody] PostponeLoanRequest dto)
        {
            try
            {
                var result = await _loanRepo.PostponeLoanAsync(id, dto.Days, dto.Reason);
                return Ok(new
                {
                    message = $"Peminjaman ditunda selama {dto.Days} hari.",
                    status = result.Status,
                    postponedUntil = result.PostponedUntil
                });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("postpone/{id}/release-to-queue")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> ReleasePostponedToQueue(int id)
        {
            try
            {
                await _loanRepo.ReleasePostponedToQueueAsync(id);
                return Ok(new { message = "Berhasil dipindahkan ke antrian prioritas. Stok buku dikembalikan." });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("postpone/{id}/cancel")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CancelPostpone(int id)
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });
                await _loanRepo.CancelPostponedByUserAsync(id, userId.Value);
                return Ok(new { message = "Permintaan peminjaman dibatalkan." });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("pending/{id}/cancel")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CancelPending(int id)
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });
                await _loanRepo.CancelPendingByUserAsync(id, userId.Value);
                return Ok(new { message = "Peminjaman berhasil dibatalkan." });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpGet("queue/all")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetAllQueues()
        {
            try
            {
                var entries = await _loanRepo.GetAllQueuesAsync();
                var grouped = entries
                    .GroupBy(q => new { q.BookId, BookTitle = q.Book?.Title ?? "", Cover = q.Book?.BookImages?.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl ?? "" })
                    .Select(g => new
                    {
                        bookId = g.Key.BookId,
                        bookTitle = g.Key.BookTitle,
                        bookCoverUrl = g.Key.Cover,
                        queueCount = g.Count(),
                        entries = g.Select((q, idx) => new
                        {
                            id = q.Id,
                            position = idx + 1,
                            userId = q.UserId,
                            userName = q.User?.FullName ?? "",
                            userEmail = q.User?.Email ?? "",
                            isPriority = q.IsPriority,
                            createdAt = q.CreatedAt
                        }).ToList()
                    })
                    .OrderByDescending(g => g.queueCount)
                    .ToList();

                return Ok(grouped);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error grouping queue data");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpDelete("queue/{id}/by-admin")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> RemoveQueueByAdmin(int id, [FromBody] RejectLoanRequest dto)
        {
            try
            {
                await _loanRepo.RemoveFromQueueByAdminAsync(id, dto.Reason);
                return Ok(new { message = "User dikeluarkan dari antrian. Email pemberitahuan terkirim." });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpDelete("queue/{id}")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CancelQueue(int id)
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });
                await _loanRepo.CancelQueueAsync(id, userId.Value);
                return Ok(new { message = "Anda keluar dari antrian." });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("return/{id}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> ReturnLoan(int id)
        {
            try
            {
                var result = await _loanRepo.ReturnLoanAsync(id);
                return Ok(new { message = "Buku berhasil dikembalikan. Stok bertambah.", status = result.Status });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        // ===== Extension Request Endpoints =====

        [HttpPost("{id}/extension-request")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> SubmitExtensionRequest(int id, [FromForm] SubmitExtensionRequest dto)
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });

                if (dto.Photo == null || dto.Photo.Length == 0)
                    return BadRequest(new { message = "Foto bukti fisik buku wajib diunggah." });

                if (dto.Photo.Length > MaxPhotoSize)
                    return BadRequest(new { message = "Ukuran foto maksimal 2MB." });

                var ext = Path.GetExtension(dto.Photo.FileName).ToLowerInvariant();
                if (!AllowedImageExtensions.Contains(ext))
                    return BadRequest(new { message = $"Format foto tidak didukung. Gunakan: {string.Join(", ", AllowedImageExtensions)}" });

                var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
                if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                var fileName = $"ext_{Guid.NewGuid()}{ext}";
                var filePath = Path.Combine(uploadFolder, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await dto.Photo.CopyToAsync(stream);
                }

                var photoUrl = $"/uploads/{fileName}";

                try
                {
                    var result = await _loanRepo.SubmitExtensionRequestAsync(id, userId.Value, photoUrl);
                    return Ok(MapExtension(result));
                }
                catch
                {
                    // Hapus file jika gagal save ke DB
                    try { if (System.IO.File.Exists(filePath)) System.IO.File.Delete(filePath); } catch { }
                    throw;
                }
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("extensions/pending")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetPendingExtensions()
        {
            try
            {
                var requests = await _loanRepo.GetPendingExtensionsAsync();
                var response = requests.Select(r => MapExtension(r, includeLoanInfo: true)).ToList();
                return Ok(response);
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("extensions/{requestId}/approve")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> ApproveExtension(int requestId)
        {
            try
            {
                var result = await _loanRepo.ApproveExtensionAsync(requestId);
                return Ok(new { message = "Perpanjangan disetujui.", dueDate = result.Loan?.DueDate });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("extensions/{requestId}/reject")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> RejectExtension(int requestId, [FromBody] RejectExtensionRequest dto)
        {
            try
            {
                var result = await _loanRepo.RejectExtensionAsync(requestId, dto.Reason);
                return Ok(new { message = "Perpanjangan ditolak.", reason = result.RejectionReason });
            }
            catch (BusinessRuleException ex) { return BadRequest(new { message = ex.Message }); }
        }

        // ===== Queue Endpoints =====

        [HttpPost("queue/{bookId}")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> JoinQueue(int bookId)
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });

                var entry = await _loanRepo.JoinQueueAsync(userId.Value, bookId);

                var allWaiting = await _loanRepo.GetMyQueueAsync(userId.Value);
                var myEntry = allWaiting.FirstOrDefault(q => q.Id == entry.Id);

                var status = await _loanRepo.GetBookQueueStatusAsync(bookId, userId);
                var position = status.UserPosition ?? 1;

                return Ok(new QueueItemResponse
                {
                    Id = entry.Id,
                    BookId = entry.BookId,
                    BookTitle = entry.Book?.Title ?? "",
                    BookCoverUrl = entry.Book?.BookImages?.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl ?? "",
                    Position = position,
                    QueueCount = status.QueueCount,
                    EstimatedWaitDays = position * 21,
                    ExpiresAt = entry.ExpiresAt,
                    CreatedAt = entry.CreatedAt,
                    Status = entry.Status
                });
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("queue/status/{bookId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetQueueStatus(int bookId)
        {
            try
            {
                var userId = GetUserId();
                var status = await _loanRepo.GetBookQueueStatusAsync(bookId, userId);
                return Ok(new BookQueueStatusResponse
                {
                    AvailableStock = status.AvailableStock,
                    QueueCount = status.QueueCount,
                    IsQueueFull = status.IsQueueFull,
                    IsUserQueued = status.IsUserQueued,
                    UserPosition = status.UserPosition,
                    EstimatedWaitDays = status.EstimatedWaitDays
                });
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("my-queue")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyQueue()
        {
            try
            {
                var userId = GetUserId();
                if (userId == null) return Unauthorized(new { message = "Sesi tidak valid." });

                var entries = await _loanRepo.GetMyQueueAsync(userId.Value);
                var entriesList = entries.ToList();

                var result = new List<QueueItemResponse>();
                for (int i = 0; i < entriesList.Count; i++)
                {
                    var e = entriesList[i];
                    var status = await _loanRepo.GetBookQueueStatusAsync(e.BookId, userId);
                    var position = status.UserPosition ?? (i + 1);

                    result.Add(new QueueItemResponse
                    {
                        Id = e.Id,
                        BookId = e.BookId,
                        BookTitle = e.Book?.Title ?? "",
                        BookCoverUrl = e.Book?.BookImages?.FirstOrDefault(i2 => i2.IsPrimary == true)?.ImageUrl ?? "",
                        Position = position,
                        QueueCount = status.QueueCount,
                        EstimatedWaitDays = position * 21,
                        ExpiresAt = e.ExpiresAt,
                        CreatedAt = e.CreatedAt,
                        Status = e.Status,
                        IsPriority = e.IsPriority
                    });
                }

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching queue status");
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }
    }
}
