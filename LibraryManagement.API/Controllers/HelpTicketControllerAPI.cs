using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/tickets")]
    [ApiController]
    [Authorize]
    public class HelpTicketControllerAPI : ControllerBase
    {
        private readonly IHelpTicketRepo _repo;

        public HelpTicketControllerAPI(IHelpTicketRepo repo) => _repo = repo;

        private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        private string GetUserRole() => User.FindFirstValue(ClaimTypes.Role)!;

        // POST /api/tickets — Customer buat tiket baru
        [HttpPost]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CreateTicket([FromBody] CreateTicketRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Subject) || string.IsNullOrWhiteSpace(request.Message))
                return BadRequest(new { message = "Subjek dan pesan tidak boleh kosong." });

            var userId = GetUserId();
            var existing = await _repo.GetActiveTicketByUserAsync(userId);
            if (existing != null)
                return BadRequest(new { message = "Anda masih memiliki tiket aktif. Selesaikan tiket tersebut terlebih dahulu." });

            var ticket = await _repo.CreateTicketAsync(userId, request.Subject.Trim(), request.Message.Trim());
            return Ok(new { id = ticket.Id, message = "Tiket berhasil dibuat." });
        }

        // GET /api/tickets/my — Customer lihat semua tiket miliknya
        [HttpGet("my")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetMyTickets()
        {
            var tickets = await _repo.GetTicketsByUserAsync(GetUserId());
            return Ok(tickets.Select(t => new HelpTicketListItem
            {
                Id = t.Id,
                Subject = t.Subject,
                Status = t.Status,
                CustomerName = t.User?.FullName ?? "",
                AssignedAdminId = t.AssignedAdminId,
                AssignedAdminName = t.AssignedAdmin?.FullName,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt
            }));
        }

        // GET /api/tickets/admin/all — Admin lihat semua tiket
        [HttpGet("admin/all")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetAllTickets()
        {
            var tickets = await _repo.GetAllTicketsAsync();
            return Ok(tickets.Select(t => new HelpTicketListItem
            {
                Id = t.Id,
                Subject = t.Subject,
                Status = t.Status,
                CustomerName = t.User?.FullName ?? "",
                AssignedAdminId = t.AssignedAdminId,
                AssignedAdminName = t.AssignedAdmin?.FullName,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt
            }));
        }

        // GET /api/tickets/admin/unread-count — Badge sidebar admin (per-admin: hanya tiket yang belum diambil siapapun atau dipegang admin ini)
        [HttpGet("admin/unread-count")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> GetUnreadCount()
        {
            return Ok(new { count = await _repo.GetUnreadCountAsync(GetUserId()) });
        }

        // GET /api/tickets/my/unread-count — Badge sidebar customer
        [HttpGet("my/unread-count")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> GetCustomerUnreadCount()
        {
            return Ok(new { count = await _repo.GetCustomerUnreadCountAsync(GetUserId()) });
        }

        // POST /api/tickets/my/mark-read — Tandai semua tiket customer sebagai sudah dibaca
        [HttpPost("my/mark-read")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> MarkRead()
        {
            await _repo.MarkCustomerReadAsync(GetUserId());
            return Ok();
        }

        // GET /api/tickets/{id} — Detail tiket + semua pesan
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetTicket(int id)
        {
            var ticket = await _repo.GetTicketByIdAsync(id);
            if (ticket == null) return NotFound(new { message = "Tiket tidak ditemukan." });

            if (GetUserRole() == "Customer" && ticket.UserId != GetUserId())
                return Forbid();

            var messages = await _repo.GetMessagesByTicketIdAsync(id);
            return Ok(new HelpTicketResponse
            {
                Id = ticket.Id,
                UserId = ticket.UserId,
                CustomerName = ticket.User?.FullName ?? "",
                Subject = ticket.Subject,
                Status = ticket.Status,
                AssignedAdminId = ticket.AssignedAdminId,
                AssignedAdminName = ticket.AssignedAdmin?.FullName,
                CreatedAt = ticket.CreatedAt,
                UpdatedAt = ticket.UpdatedAt,
                Messages = messages.Select(m => new TicketMessageResponse
                {
                    Id = m.Id,
                    SenderId = m.SenderId,
                    SenderName = m.Sender?.FullName ?? "",
                    SenderRole = m.SenderRole,
                    Message = m.Message,
                    CreatedAt = m.CreatedAt
                }).ToList()
            });
        }

        // GET /api/tickets/{id}/messages?since={iso} — Polling pesan baru
        [HttpGet("{id:int}/messages")]
        public async Task<IActionResult> GetMessages(int id, [FromQuery] DateTime? since)
        {
            var ticket = await _repo.GetTicketByIdAsync(id);
            if (ticket == null) return NotFound();
            if (GetUserRole() == "Customer" && ticket.UserId != GetUserId()) return Forbid();

            var messages = since.HasValue
                ? await _repo.GetNewMessagesByTicketIdAsync(id, since.Value)
                : await _repo.GetMessagesByTicketIdAsync(id);

            return Ok(messages.Select(m => new TicketMessageResponse
            {
                Id = m.Id,
                SenderId = m.SenderId,
                SenderName = m.Sender?.FullName ?? "",
                SenderRole = m.SenderRole,
                Message = m.Message,
                CreatedAt = m.CreatedAt
            }));
        }

        // POST /api/tickets/{id}/messages — Kirim pesan
        [HttpPost("{id:int}/messages")]
        public async Task<IActionResult> SendMessage(int id, [FromBody] SendMessageRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Message))
                return BadRequest(new { message = "Pesan tidak boleh kosong." });

            var ticket = await _repo.GetTicketByIdAsync(id);
            if (ticket == null) return NotFound(new { message = "Tiket tidak ditemukan." });
            if (ticket.Status == "Closed")
                return BadRequest(new { message = "Tiket ini sudah ditutup." });

            var userId = GetUserId();
            var role = GetUserRole();

            if (role == "Customer" && ticket.UserId != userId)
                return Forbid();

            if (role == "Admin")
            {
                if (ticket.AssignedAdminId != null && ticket.AssignedAdminId != userId)
                    return StatusCode(403, new { message = "Tiket ini sedang ditangani oleh admin lain." });

                if (ticket.AssignedAdminId == null)
                    await _repo.AssignAdminAsync(id, userId);
            }
            // SuperAdmin: bypass — boleh chat di tiket manapun tanpa ambil alih AssignedAdminId

            var msg = await _repo.SendMessageAsync(id, userId, role, request.Message.Trim());
            return Ok(new TicketMessageResponse
            {
                Id = msg.Id,
                SenderId = msg.SenderId,
                SenderName = msg.Sender?.FullName ?? "",
                SenderRole = msg.SenderRole,
                Message = msg.Message,
                CreatedAt = msg.CreatedAt
            });
        }

        // POST /api/tickets/{id}/close — Admin tutup tiket
        [HttpPost("{id:int}/close")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> CloseTicket(int id)
        {
            var ticket = await _repo.GetTicketByIdAsync(id);
            if (ticket == null) return NotFound(new { message = "Tiket tidak ditemukan." });
            if (ticket.Status == "Closed")
                return BadRequest(new { message = "Tiket sudah ditutup." });
            if (GetUserRole() != "SuperAdmin" && ticket.AssignedAdminId != null && ticket.AssignedAdminId != GetUserId())
                return StatusCode(403, new { message = "Hanya admin yang menangani tiket ini yang dapat menutupnya." });

            await _repo.CloseTicketAsync(id);
            return Ok(new { message = "Tiket berhasil ditutup." });
        }

        // SuperAdmin override: tutup tiket apapun tanpa peduli siapa yang menangani
        [HttpPost("{id:int}/force-close")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> ForceCloseTicket(int id)
        {
            var ticket = await _repo.GetTicketByIdAsync(id);
            if (ticket == null) return NotFound(new { message = "Tiket tidak ditemukan." });
            if (ticket.Status == "Closed")
                return BadRequest(new { message = "Tiket sudah ditutup." });

            await _repo.CloseTicketAsync(id);
            return Ok(new { message = "Tiket berhasil ditutup oleh SuperAdmin." });
        }
    }
}
