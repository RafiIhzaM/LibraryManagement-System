using Library.Core.Helpers;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagement.API.Controllers
{
    [Route("api/author")]
    [ApiController]
    public class AuthorControllerAPI : ControllerBase
    {
        private readonly IAuthorRepo _repo;

        public AuthorControllerAPI(IAuthorRepo repo)
        {
            _repo = repo;
        }


        [HttpGet]
        public async Task<IActionResult> GetAuthors()
        {
            var authors = await _repo.GetAllAuthorsAsync();
            return Ok(authors);
        }

        [HttpGet("dropdown")]
        public async Task<IActionResult> GetAllAuthorForBook()
        {
            var data = await _repo.GetAllAuthorsAsync();

            var dropdownData = data.Select(x => new {
                Id = x.Id,
                Name = x.Authorname // Pastikan mapping ke 'Name' agar sesuai interface FE
            }).ToList();

            return Ok(dropdownData);
        }

        [HttpGet("paged")] // Route: api/author/paged
        public async Task<IActionResult> GetAuthorsPaged([FromQuery] AuthorParams authorParams)
        {
            var pagedData = await _repo.GetAuthorsPagedAsync(authorParams);

            // Mapping Entity to DTO
            var dataDtos = pagedData.Items.Select(a => new AuthorResponse
            {
                id = a.Id,
                authorname = a.Authorname,
                nationality = a.Nationality,
                Profile = a.Profile,
                CoverImageUrl = a.CoverImageUrl
            }).ToList();

            return Ok(new PagedResult<AuthorResponse>
            {
                Items = dataDtos,
                TotalCount = pagedData.TotalCount,
                PageNumber = pagedData.PageNumber,
                PageSize = pagedData.PageSize
            });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetAuthorById(int id)
        {
            var author = await _repo.GetAuthorByIdAsync(id);
            if (author == null) return NotFound($"Author {id} not found");
            return Ok(author);
        }

        [HttpPost]
        public async Task<IActionResult> AddAuthor([FromForm] CreateAuthorRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.authorname))
            {
                return BadRequest("Author name is required.");
            }

            bool isExists = await _repo.IsAuthorExistsAsync(request.authorname);
            if (isExists)
            {
                return Conflict(new { message = $"Author with name '{request.authorname}' already exists." });
            }

            // Mapping DTO ke Entity Model
            var newAuthor = new Library.Infrastructure.Models.Author
            {
                Authorname = request.authorname,
                Nationality = request.nationality, // Bisa null (aman)
                Profile = request.Profile          // Bisa null (aman)
            };

            // Logic Upload Gambar (Jika ada)
            if (request.ImageFile != null)
            {
                var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "authors");

                // Buat folder jika belum ada
                if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                // Generate nama unik (biar gambar bernama sama tidak bentrok)
                var fileName = Guid.NewGuid().ToString() + Path.GetExtension(request.ImageFile.FileName);
                var filePath = Path.Combine(uploadFolder, fileName);

                // Simpan fisik file ke harddisk server
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await request.ImageFile.CopyToAsync(stream);
                }

                newAuthor.CoverImageUrl = $"{Request.Scheme}://{Request.Host}/authors/{fileName}";
            }

            var createdAuthor = await _repo.AddAuthorAsync(newAuthor);

            return Ok(new CreateAuthorResponse
            {
                id = createdAuthor.Id,
                authorname = createdAuthor.Authorname,
                nationality = createdAuthor.Nationality,
                Profile = createdAuthor.Profile,
                CoverImageUrl = createdAuthor.CoverImageUrl
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAuthor(int id, [FromForm] UpdateAuthorRequest request)
        {
            var author = await _repo.GetAuthorByIdAsync(id);
            if (author == null) return NotFound();

            author.Authorname = request.authorname ?? author.Authorname;
            author.Nationality = request.nationality ?? author.Nationality;
            author.CoverImageUrl = request.CoverImageUrl;
            author.Profile = request.Profile ?? author.Profile;

            if (request.authorname != null && request.authorname != request.authorname)
            {
                bool isExists = await _repo.IsAuthorExistsAsync(request.authorname, id);
                if (isExists)
                {
                    return Conflict(new { message = $"Author with name '{request.authorname}' already exists." });
                }

                author.Authorname = request.authorname;
            }


            if (request.ImageFile != null)
            {
                var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "authors");

                // Buat folder jika belum ada
                if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                // Generate nama unik (biar gambar bernama sama tidak bentrok)
                var fileName = Guid.NewGuid().ToString() + Path.GetExtension(request.ImageFile.FileName);
                var filePath = Path.Combine(uploadFolder, fileName);

                // Simpan fisik file ke harddisk server
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await request.ImageFile.CopyToAsync(stream);
                }

                author.CoverImageUrl = $"{Request.Scheme}://{Request.Host}/authors/{fileName}";                
            }

            await _repo.UpdateAuthorAsync(author);
            return Ok("Author updated fully.");
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchAuthor(int id, [FromForm] UpdateAuthorRequest request)
        {
            var author = await _repo.GetAuthorByIdAsync(id);
            if (author == null) return NotFound();

            if (request.authorname != null && request.authorname != author.Authorname)
            {
                bool isExists = await _repo.IsAuthorExistsAsync(request.authorname, id);
                if (isExists)
                {
                    return Conflict(new { message = $"Author with name '{request.authorname}' already exists." });
                }

                author.Authorname = request.authorname;
            }

            if (request.nationality != null)
                author.Nationality = request.nationality;

            if (request.CoverImageUrl != null)
                author.CoverImageUrl = request.CoverImageUrl;

            if (request.Profile != null)
                author.Profile = request.Profile;

            await _repo.UpdateAuthorAsync(author);

            return Ok(new
            {
                Message = "Author updated partially successfully",
                UpdatedBookId = author.Id,
                CurrentName = author.Authorname
            });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAuthor(int id)
        {
            var author = await _repo.GetAuthorByIdAsync(id);
            if (author == null)
            {
                return NotFound($"Author with ID {id} not found.");
            }

            // Hapus
            await _repo.DeleteAuthorAsync(author);

            return Ok($"Author with ID {id} has been deleted.");
        }
    }
}
