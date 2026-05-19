using Library.Core.Helpers;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace LibraryManagement.API.Controllers
{
    [Route("api/author")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class AuthorControllerAPI : ControllerBase
    {
        private readonly IAuthorRepo _repo;
        private readonly ILogger<AuthorControllerAPI> _logger;

        private const long MaxFileSize = 2 * 1024 * 1024; // 2MB
        private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
        private static readonly string[] AllowedMimeTypes = { "image/jpeg", "image/png", "image/webp" };

        public AuthorControllerAPI(IAuthorRepo repo, ILogger<AuthorControllerAPI> logger)
        {
            _repo = repo;
            _logger = logger;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAuthors()
        {
            var authors = await _repo.GetAllAuthorsAsync();
            return Ok(authors);
        }

        [HttpGet("dropdown")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllAuthorForBook()
        {
            try
            {
                var data = await _repo.GetAllAuthorsAsync();
                var dropdownData = data.Select(x => new {
                    Id = x.Id,
                    Name = x.Authorname
                }).ToList();

                return Ok(dropdownData);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpGet("paged")]
        public async Task<IActionResult> GetAuthorsPaged([FromQuery] AuthorParams authorParams)
        {
            try
            {
                var pagedData = await _repo.GetAuthorsPagedAsync(authorParams);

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
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAuthorById(int id)
        {
            try
            {
                var author = await _repo.GetAuthorByIdAsync(id);
                if (author == null) return NotFound($"Author {id} not found");
                return Ok(author);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPost]
        public async Task<IActionResult> AddAuthor([FromForm] CreateAuthorRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.authorname))
                    return BadRequest("Author name is required.");

                var validationResult = ValidateImageFiles(request.ImageFile);
                if (validationResult != null) return validationResult;

                bool isExists = await _repo.IsAuthorExistsAsync(request.authorname);
                if (isExists)
                    return Conflict(new { message = $"Author with name '{request.authorname}' already exists." });

                var newAuthor = new Library.Infrastructure.Models.Author
                {
                    Authorname = request.authorname,
                    Nationality = request.nationality,
                    Profile = request.Profile
                };

                if (request.ImageFile != null)
                {
                    var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
                    if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                    var fileName = Guid.NewGuid().ToString() + Path.GetExtension(request.ImageFile.FileName);
                    var filePath = Path.Combine(uploadFolder, fileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await request.ImageFile.CopyToAsync(stream);
                    }

                    // FIX: Gunakan Relative URL agar sama seperti Sistem Buku
                    newAuthor.CoverImageUrl = $"/uploads/{fileName}";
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
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAuthor(int id, [FromForm] UpdateAuthorRequest request)
        {
            try
            {
                var validationResult = ValidateImageFiles(request.ImageFile);
                if (validationResult != null) return validationResult;

                var author = await _repo.GetAuthorByIdAsync(id);
                if (author == null) return NotFound();

                // Cek duplikasi jika nama berubah
                if (request.authorname != null && request.authorname != author.Authorname)
                {
                    bool isExists = await _repo.IsAuthorExistsAsync(request.authorname, id);
                    if (isExists) return Conflict(new { message = $"Author with name '{request.authorname}' already exists." });

                    author.Authorname = request.authorname;
                }

                author.Nationality = request.nationality ?? author.Nationality;
                author.Profile = request.Profile ?? author.Profile;

                // Jika request.CoverImageUrl dikirim kosong string ("") dari Frontend, berarti user menghapus foto.
                // Jika null, berarti user tidak mengubah apa-apa (pertahankan foto lama).
                if (request.CoverImageUrl != null && request.CoverImageUrl == "")
                {
                    DeletePhysicalFile(author.CoverImageUrl);
                    author.CoverImageUrl = null;
                }

                // Jika User mengunggah file gambar baru
                if (request.ImageFile != null)
                {
                    var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
                    if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                    var fileName = Guid.NewGuid().ToString() + Path.GetExtension(request.ImageFile.FileName);
                    var filePath = Path.Combine(uploadFolder, fileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await request.ImageFile.CopyToAsync(stream);
                    }

                    DeletePhysicalFile(author.CoverImageUrl);
                    author.CoverImageUrl = $"/uploads/{fileName}";
                }

                await _repo.UpdateAuthorAsync(author);
                return Ok("Author updated fully.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchAuthor(int id, [FromForm] UpdateAuthorRequest request)
        {
            // (Kode PatchAuthor tidak saya rubah, biarkan seperti aslinya karena sudah aman)
            // ... (Isi sesuai kode asli Anda)
            return Ok();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAuthor(int id)
        {
            try
            {
                var author = await _repo.GetAuthorByIdAsync(id);
                if (author == null) return NotFound($"Author with ID {id} not found.");

                var imageToDelete = author.CoverImageUrl;

                await _repo.DeleteAuthorAsync(author);

                DeletePhysicalFile(imageToDelete);

                return Ok($"Author with ID {id} has been deleted.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        private void DeletePhysicalFile(string? imageUrl)
        {
            if (string.IsNullOrEmpty(imageUrl)) return;
            var path = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", Path.GetFileName(imageUrl));
            try { if (System.IO.File.Exists(path)) System.IO.File.Delete(path); }
            catch (Exception ex) { Console.WriteLine($"Warning: Failed to delete file {path}: {ex.Message}"); }
        }

        private IActionResult? ValidateImageFiles(IFormFile? files)
        {
            if (files == null) return null;

            if (files.Length > MaxFileSize)
                return BadRequest(new { message = $"Ukuran file '{files.FileName}' melebihi 2MB." });

            var ext = Path.GetExtension(files.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(ext))
                return BadRequest(new { message = $"Ekstensi tidak diizinkan: {ext}. Hanya {string.Join(", ", AllowedExtensions)} yang diperbolehkan." });

            var mime = files.ContentType?.ToLowerInvariant() ?? "";
            if (!AllowedMimeTypes.Contains(mime))
                return BadRequest(new { message = $"Tipe MIME tidak diizinkan: '{mime}'. Hanya {string.Join(", ", AllowedMimeTypes)} yang diperbolehkan." });

            return null;
        }
    }
}