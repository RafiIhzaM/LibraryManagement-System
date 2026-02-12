using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.API.Controllers
{
    [Route("api/genre")]
    [ApiController]
    public class GenreControllerAPI : ControllerBase
    {
        private readonly IGenreRepo _repo;

        public GenreControllerAPI(IGenreRepo repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetGenre()
        {
            var genre = await _repo.GetAllGenreAsync();
            return Ok(genre);
        }

        [HttpGet("dropdown")]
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
        public async Task<IActionResult> GetGenreById(int id)
        {
            var genre = await _repo.GetGenreByIdAsync(id);
            if (genre == null) return NotFound($"Genre {id} not found");
            return Ok(genre);
        }

        [HttpPost]
        public async Task<IActionResult> AddGenre([FromBody] Library.Infrastructure.Models.Genre genre)
        {
            if (string.IsNullOrWhiteSpace(genre.Name))
            {
                return BadRequest("Genre name is required.");
            }

            genre.Slug = genre.Name.ToLower().Replace(" ", "-");

            var newAuthor = await _repo.AddGenreAsync(genre);
            return Ok(newAuthor);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateGenre(int id, [FromBody] UpdateGenreRequest request)
        {
            var genre = await _repo.GetGenreByIdAsync(id);
            if (genre == null) return NotFound();

            genre.Name = request.Name ?? genre.Name;
            genre.Slug = genre.Name.ToLower().Replace(" ", "-");

            await _repo.UpdateGenreAsync(genre);
            return Ok("Genre updated fully.");
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchGenre(int id, [FromBody] UpdateGenreRequest request)
        {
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

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteGenre(int id)
        {
            var author = await _repo.GetGenreByIdAsync(id);
            if (author == null)
            {
                return NotFound($"Genre with ID {id} not found.");
            }

            // Hapus
            await _repo.DeleteGenreAsync(author);

            return Ok($"Genre with ID {id} has been deleted.");
        }
    }
}
