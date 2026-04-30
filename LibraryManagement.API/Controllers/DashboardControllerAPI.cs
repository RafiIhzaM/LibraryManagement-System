using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagement.API.Controllers
{
    [Route("api/dashboard")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class DashboardControllerAPI : ControllerBase
    {
        private readonly LibraryDbContext _context;

        public DashboardControllerAPI(LibraryDbContext context)
        {
            _context = context;
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var stats = new DashboardStatsResponse
            {
                TotalBooks = await _context.Books.CountAsync(),
                TotalAuthors = await _context.Authors.CountAsync(),
                TotalPublishers = await _context.Publishers.CountAsync(), 
                TotalGenres = await _context.Genres.CountAsync()         
            };

            return Ok(stats);
        }


    }
}
