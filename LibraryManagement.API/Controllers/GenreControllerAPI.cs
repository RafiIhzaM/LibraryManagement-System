using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace LibraryManagement.API.Controllers
{
    [Route("api/genre")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class GenreControllerAPI : ControllerBase
    {
        private readonly IGenreRepo _repo;
        private readonly ILogger<GenreControllerAPI> _logger;

        public GenreControllerAPI(IGenreRepo repo, ILogger<GenreControllerAPI> logger)
        {
            _repo = repo;
            _logger = logger;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetGenre()
        {
            var genre = await _repo.GetAllGenreAsync();
            return Ok(genre);
        }

        [HttpGet("dropdown")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllGenreForBook()
        {
            var data = await _repo.GetAllGenreAsync();

            var dropdownData = data.Select(x => new {
                Id = x.Id,
                Name = x.Name
            }).ToList();

            return Ok(dropdownData);
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetGenreById(int id)
        {
            try
            {
                _logger.LogInformation($"Fetching genre with ID: {id}");

                var genre = await _repo.GetGenreByIdAsync(id);
                if (genre == null) return NotFound($"Genre {id} not found");
                return Ok(genre);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching genre with ID: {id}");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPost]
        public async Task<IActionResult> AddGenre([FromBody] CreateGenreRequest request)
        {
            try
            {
                _logger.LogInformation("Adding a new genre.");

                if (request == null || string.IsNullOrWhiteSpace(request.Name))
                {
                    return BadRequest("Genre name is required.");
                }

                var name = request.Name.Trim();
                var genre = new Library.Infrastructure.Models.Genre
                {
                    Name = name,
                    Slug = name.ToLower().Replace(" ", "-")
                };

                var newGenre = await _repo.AddGenreAsync(genre);
                return Ok(newGenre);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error occurred while adding a new genre.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateGenre(int id, [FromBody] UpdateGenreRequest request)
        {
            try
            {
                _logger.LogInformation($"Updating genre with ID: {id}");

                var genre = await _repo.GetGenreByIdAsync(id);
                if (genre == null) return NotFound();

                genre.Name = request.Name ?? genre.Name;
                genre.Slug = genre.Name.ToLower().Replace(" ", "-");

                await _repo.UpdateGenreAsync(genre);
                return Ok("Genre updated fully.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating genre with ID: {id}");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchGenre(int id, [FromBody] UpdateGenreRequest request)
        {
            try
            {
                _logger.LogInformation($"Patching genre with ID: {id}");

                var genre = await _repo.GetGenreByIdAsync(id);
                if (genre == null) return NotFound();

                if (request.Name != null)
                    genre.Name = request.Name;
                    genre.Slug = genre.Name.ToLower().Replace(" ", "-");

                await _repo.UpdateGenreAsync(genre);

                return Ok(new
                {
                    Message = "Genre updated partially successfully",
                    UpdatedBookId = genre.Id,
                    CurrentName = genre.Name,
                    CurrentSlug = genre.Slug
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error patching genre with ID: {id}");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteGenre(int id)
        {
            try
            {
                _logger.LogInformation($"Deleting genre with ID: {id}");

                var author = await _repo.GetGenreByIdAsync(id);
                if (author == null)
                {
                    return NotFound($"Genre with ID {id} not found.");
                }

                // Hapus
                await _repo.DeleteGenreAsync(author);

                return Ok($"Genre with ID {id} has been deleted.");
            }
            catch
            {
                _logger.LogError($"Error occurred while deleting genre with ID: {id}");
                return StatusCode(500, "Internal server error while attempting to delete genre.");
            }
        }
    }
}
