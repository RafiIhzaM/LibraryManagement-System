using System.Security.Claims;
using Library.Infrastructure.Repositories;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.API.Controllers
{
    [ApiController]
    [Route("api/notifications")]
    [Authorize]
    public class NotificationsControllerAPI : ControllerBase
    {
        private readonly INotificationRepo _repo;

        public NotificationsControllerAPI(INotificationRepo repo)
        {
            _repo = repo;
        }

        private int? GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(claim, out int id) ? id : null;
        }

        [HttpGet]
        public async Task<IActionResult> List(
            [FromQuery] bool unreadOnly = false,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var (items, totalCount, unreadCount) = await _repo.GetPagedAsync(userId.Value, unreadOnly, page, pageSize);

            var dto = new NotificationListResponse
            {
                Items = items.Select(n => new NotificationDto
                {
                    Id = n.Id,
                    Type = n.Type,
                    Title = n.Title,
                    Body = n.Body,
                    LinkUrl = n.LinkUrl,
                    IsRead = n.IsRead,
                    ReadAt = n.ReadAt,
                    CreatedAt = n.CreatedAt,
                }).ToList(),
                TotalCount = totalCount,
                UnreadCount = unreadCount,
                Page = page < 1 ? 1 : page,
                PageSize = pageSize,
                TotalPages = pageSize > 0 ? (int)Math.Ceiling((double)totalCount / pageSize) : 0,
            };
            return Ok(dto);
        }

        [HttpGet("unread-count")]
        public async Task<IActionResult> UnreadCount()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var count = await _repo.GetUnreadCountAsync(userId.Value);
            return Ok(new UnreadCountResponse { Count = count });
        }

        [HttpPut("{id:int}/read")]
        public async Task<IActionResult> MarkRead(int id)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var ok = await _repo.MarkAsReadAsync(userId.Value, id);
            if (!ok) return NotFound();
            return NoContent();
        }

        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllRead()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();
            var n = await _repo.MarkAllAsReadAsync(userId.Value);
            return Ok(new MarkAllResponse { MarkedCount = n });
        }
    }
}
