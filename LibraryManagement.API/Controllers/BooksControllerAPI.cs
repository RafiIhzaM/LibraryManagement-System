using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Library.Infrastructure.Repo;
using Library.Core.Exceptions;
using Library.Core.Helpers;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace LibraryManagement.API.Controllers
{
    [Route("api/book")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class BooksControllerAPI : ControllerBase
    {
        private readonly IBookRepo _repo;
        private readonly IReviewRepo _reviewRepo;
        private readonly ILogger<BooksControllerAPI> _logger;
        private readonly IMemoryCache _cache;

        // image validation
        private const long MaxFileSize = 2 * 1024 * 1024; // 2 MB (frontend sudah kompres ke ~0.3 MB; ini safety net)
        private const int MaxFileCount = 10;
        private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
        private static readonly string[] AllowedMimeTypes = { "image/jpeg", "image/png", "image/webp" };

        public BooksControllerAPI(IBookRepo repo, IReviewRepo reviewRepo, ILogger<BooksControllerAPI> logger, IMemoryCache cache)
        {
            _repo = repo;
            _reviewRepo = reviewRepo;
            _logger = logger;
            _cache = cache;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetBooks([FromQuery] BookParams bookParams)
        {
            try
            {
                _logger.LogInformation("Fetching paged books with parameters: {@BookParams}", bookParams);

                // Repo mengembalikan PagedResult<Book> (Entity)
                var pagedEntity = await _repo.GetBooksPagedAsync(bookParams);

                // Kita perlu mapping Entity -> DTO Response
                var dataDtos = pagedEntity.Items.Select(b => new BookResponse
                {
                    Id = b.Id,
                    Title = b.Title,
                    Synopsis = b.Synopsis,
                    Isbn = b.Isbn,
                    Languages = b.Languages,
                    Edition = b.Edition,
                    CategoryId = b.CategoryId,
                    PublisherId = b.PublisherId,
                    CategoryName = b.Category?.Name,
                    PublisherName = b.Publisher?.Name,
                    MainCoverUrl = b.BookImages.FirstOrDefault(img => img.IsPrimary == true)?.ImageUrl ?? b.BookImages.FirstOrDefault()?.ImageUrl,
                    BookImages = b.BookImages.Select(img => new BookImageResponse
                    {
                        Id = img.Id,
                        ImageUrl = img.ImageUrl,
                        IsPrimary = img.IsPrimary ?? false
                    }).ToList(),
                    Authors = b.Authors.Select(a => new SimpleItem { Id = a.Id, Name = a.Authorname }).ToList(),
                    Genres = b.Genres.Select(g => new SimpleItem { Id = g.Id, Name = g.Name }).ToList(),
                    AverageRating = b.AverageRating,
                    ReviewCount = b.ReviewCount,
                    IsLocked = b.IsLocked,
                }).ToList();

                // Return PagedResult berisi DTO
                // Kita bisa reuse class PagedResult dari Core karena Generic <T>
                return Ok(new PagedResult<BookResponse>
                {
                    Items = dataDtos,
                    TotalCount = pagedEntity.TotalCount,
                    PageNumber = pagedEntity.PageNumber,
                    PageSize = pagedEntity.PageSize
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while logging book parameters");

                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBookById(int id)
        {
            try
            {
                _logger.LogInformation("Fetching book details for ID: {BookId}", id);

                // 1. Ambil data dari Repo
                var book = await _repo.GetBookByIdAsync(id);

                // 2. Cek jika null
                if (book == null)
                {
                    return NotFound($"Book with ID {id} not found");
                }

                // 2b. Cek eligibility review (hanya untuk user yang login sebagai Customer)
                bool canReview = false;
                if (User.Identity?.IsAuthenticated == true)
                {
                    var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    if (int.TryParse(userIdStr, out int userId))
                    {
                        canReview = await _reviewRepo.HasReturnedBookAsync(userId, id);
                    }
                }

                // 3. Mapping Entity -> DTO (BookResponse)
                // PENTING: Struktur ini harus sama persis dengan 'interface Book' di Frontend
                var response = new BookResponse
                {
                    Id = book.Id,
                    Title = book.Title,
                    Synopsis = book.Synopsis,
                    Isbn = book.Isbn,
                    Edition = book.Edition,
                    Languages = book.Languages,

                    CategoryId = book.CategoryId,
                    PublisherId = book.PublisherId,

                    // Mapping Relasi
                    CategoryName = book.Category?.Name,
                    PublisherName = book.Publisher?.Name,

                    // Mapping Gambar
                    BookImages = book.BookImages.Select(img => new BookImageResponse { Id = img.Id, ImageUrl = img.ImageUrl, IsPrimary = img.IsPrimary ?? false }).ToList(),
                    MainCoverUrl = book.BookImages.FirstOrDefault(img => img.IsPrimary == true)?.ImageUrl
                                   ?? book.BookImages.FirstOrDefault()?.ImageUrl,

                    // Mapping List
                    Authors = book.Authors.Select(a => new SimpleItem
                    {
                        Id = a.Id,
                        Name = a.Authorname
                    }).ToList(),

                    Genres = book.Genres.Select(g => new SimpleItem
                    {
                        Id = g.Id,
                        Name = g.Name
                    }).ToList(),

                    AverageRating = book.AverageRating,
                    ReviewCount = book.ReviewCount,
                    CanReview = canReview,
                    IsLocked = book.IsLocked,
                    IsEditorPick = book.IsEditorPick,
                    EditorPickUntil = book.EditorPickUntil,
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while logging book ID");
                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }
        }

        [HttpPost]
        public async Task<IActionResult> AddBook([FromForm] CreateBookRequest request)
        {
            try
            {
                _logger.LogInformation("Adding new book with title: {BookTitle}", request.Title);

                var validationResult = await ValidateImageFilesAsync(request.ImageFiles);
                if (validationResult != null)
                {
                    return validationResult;
                }

                // 1. Validasi
                if (request.CategoryId == null || request.CategoryId <= 0)
                {
                    return BadRequest("CategoryId is required.");
                }

                if (await _repo.IsIsbnExistsAsync(request.Isbn ?? ""))
                    return Conflict(new { message = $"Buku dengan ISBN '{request.Isbn}' sudah terdaftar." });

                var authorIds = request.AuthorIds ?? new List<int>();
                if (await _repo.IsTitleAuthorDuplicateAsync(request.Title ?? "", authorIds))
                    return Conflict(new { message = $"Buku '{request.Title}' dengan penulis yang sama sudah terdaftar." });

                // 2. PROSES UPLOAD FILE (File -> String URL)
                var processedImageUrls = new List<string>(); // List string untuk dikirim ke Repo

                if (request.ImageFiles != null && request.ImageFiles.Count > 0)
                {
                    // Tentukan folder penyimpanan (wwwroot/uploads)
                    var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");

                    // Buat folder jika belum ada
                    if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                    foreach (var file in request.ImageFiles)
                    {
                        if (file.Length > 0)
                        {
                            // Generate nama unik (biar gambar bernama sama tidak bentrok)
                            var fileName = Guid.NewGuid().ToString() + Path.GetExtension(file.FileName);
                            var filePath = Path.Combine(uploadFolder, fileName);

                            // Simpan fisik file ke harddisk server
                            using (var stream = new FileStream(filePath, FileMode.Create))
                            {
                                await file.CopyToAsync(stream);
                            }

                            // Buat URL String (http://localhost:5082/uploads/unik.jpg)
                            var fileUrl = $"/uploads/{fileName}";

                            // Masukkan string ini ke list
                            processedImageUrls.Add(fileUrl);
                        }
                    }
                }

                // 3. Siapkan Entity Book
                var newBook = new Book
                {
                    Title = request.Title ?? "Untitled",
                    Synopsis = request.Synopsis,
                    Isbn = request.Isbn,
                    // Potong string languages maksimal 20 karakter jika lebih
                    Languages = request.Languages != null && request.Languages.Length > 20
                        ? request.Languages.Substring(0, 20)
                        : request.Languages,
                    Edition = request.Edition,
                    CategoryId = request.CategoryId.Value,
                    PublisherId = request.PublisherId,
                    TotalStock = 1,
                    AvailableStock = 1
                };

                // 4. PANGGIL REPO
                // Perhatikan parameter ke-4: Kita kirim 'processedImageUrls' (List String)
                var createdBook = await _repo.AddBookAsync(
                    newBook,
                    request.AuthorIds ?? new List<int>(),
                    request.GenreIds ?? new List<int>(),
                    processedImageUrls // <-- INI SUDAH STRING
                );

                // 5. Response Mapping
                var response = new BookResponse
                {
                    Id = createdBook.Id,
                    Title = createdBook.Title,
                    Synopsis = createdBook.Synopsis,
                    Isbn = createdBook.Isbn,
                    Languages = createdBook.Languages,
                    Edition = createdBook.Edition,
                    CategoryName = createdBook.Category?.Name,
                    PublisherName = createdBook.Publisher?.Name,
                    BookImages = createdBook.BookImages.Select(img => new BookImageResponse
                    {
                        Id = img.Id,
                        ImageUrl = img.ImageUrl,
                        IsPrimary = img.IsPrimary ?? false
                    }).ToList(),
                    MainCoverUrl = createdBook.BookImages.FirstOrDefault(img => img.IsPrimary == true)?.ImageUrl
                                   ?? createdBook.BookImages.FirstOrDefault()?.ImageUrl,
                    Authors = createdBook.Authors.Select(a => new SimpleItem
                    {
                        Id = a.Id,
                        Name = a.Authorname
                    }).ToList(),

                    Genres = createdBook.Genres.Select(g => new SimpleItem
                    {
                        Id = g.Id,
                        Name = g.Name
                    }).ToList(),
                };

                PublicLandingControllerAPI.InvalidateCache(_cache);
                return CreatedAtAction(nameof(GetBooks), new { id = createdBook.Id }, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while logging new book title");
                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBook(int id, [FromForm] UpdateBookRequest request)
        {
            try
            {
                _logger.LogInformation("Updating book with ID: {BookId}", id);

                var validationResult = await ValidateImageFilesAsync(request.ImageFiles);
                if (validationResult != null)
                {
                    return validationResult;
                }

                // Pastikan Repo melakukan Include BookImages saat GetBookById
                var book = await _repo.GetBookByIdAsync(id);
                if (book == null) return NotFound($"Book {id} not found");

                // ISBN duplicate check (only if ISBN changed)
                if (request.Isbn != null && request.Isbn != book.Isbn)
                {
                    if (await _repo.IsIsbnExistsAsync(request.Isbn, id))
                        return Conflict(new { message = $"Buku dengan ISBN '{request.Isbn}' sudah digunakan buku lain." });
                }

                // Title + author duplicate check — evaluate against final state after update
                var finalTitle = request.Title ?? book.Title;
                var finalAuthorIds = request.AuthorIds ?? book.Authors.Select(a => a.Id).ToList();
                if (await _repo.IsTitleAuthorDuplicateAsync(finalTitle, finalAuthorIds, id))
                    return Conflict(new { message = $"Buku '{finalTitle}' dengan penulis yang sama sudah terdaftar pada buku lain." });

                // 1. Update Data Text (Sama seperti sebelumnya)
                book.Title = request.Title ?? book.Title;
                book.Synopsis = request.Synopsis ?? book.Synopsis;
                book.Isbn = request.Isbn ?? book.Isbn;
                book.Edition = request.Edition ?? book.Edition;
                book.Languages = request.Languages ?? book.Languages;

                if (request.CategoryId != null && request.CategoryId > 0)
                    book.CategoryId = request.CategoryId.Value;

                if (request.PublisherId != null && request.PublisherId > 0)
                    book.PublisherId = request.PublisherId;

                if (request.IsEditorPick.HasValue)
                {
                    book.IsEditorPick = request.IsEditorPick.Value;
                    if (!request.IsEditorPick.Value)
                    {
                        // Cabut editor pick → bersihkan tanggal kedaluwarsa
                        book.EditorPickUntil = null;
                    }
                    else if (request.EditorPickUntil.HasValue)
                    {
                        // PostgreSQL "timestamp without time zone" tidak menerima DateTime dengan Kind=Utc/Local.
                        // Normalisasi ke Unspecified.
                        book.EditorPickUntil = DateTime.SpecifyKind(request.EditorPickUntil.Value, DateTimeKind.Unspecified);
                    }
                    else
                    {
                        // Editor pick aktif tanpa batas waktu
                        book.EditorPickUntil = null;
                    }
                }

                // A. HAPUS GAMBAR (Delete Logic)
                // Cek apakah ada request untuk menghapus gambar tertentu
                if (request.DeletedImageIds != null && request.DeletedImageIds.Count > 0)
                {
                    // Cari gambar di database yang ID-nya ada di list request
                    var imagesToDelete = book.BookImages
                        .Where(img => request.DeletedImageIds.Contains(img.Id))
                        .ToList();

                    // Hapus dari memory Entity Framework
                    foreach (var img in imagesToDelete)
                    {
                        book.BookImages.Remove(img);

                        // Opsional: Hapus file fisik di folder wwwroot
                        var path = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", Path.GetFileName(img.ImageUrl));
                        try
                        {
                            if (System.IO.File.Exists(path))
                                System.IO.File.Delete(path);
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"Warning: Failed to delete file {path}: {ex.Message}");
                        }
                    }
                }

                // B. TAMBAH GAMBAR BARU (Append Logic)
                // JANGAN pakai .Clear() karena itu akan menghapus gambar lama yang tidak ingin dihapus user
                if (request.ImageFiles != null && request.ImageFiles.Count > 0)
                {
                    var uploadFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
                    if (!Directory.Exists(uploadFolder)) Directory.CreateDirectory(uploadFolder);

                    foreach (var file in request.ImageFiles)
                    {
                        if (file.Length > 0)
                        {
                            var fileName = Guid.NewGuid().ToString() + Path.GetExtension(file.FileName);
                            var filePath = Path.Combine(uploadFolder, fileName);

                            using (var stream = new FileStream(filePath, FileMode.Create))
                            {
                                await file.CopyToAsync(stream);
                            }

                            var fileUrl = $"/uploads/{fileName}";

                            // Tambahkan ke list yang sudah ada (Append)
                            book.BookImages.Add(new BookImage
                            {
                                BookId = book.Id,
                                ImageUrl = fileUrl,
                                IsPrimary = false // Default false dulu, nanti diatur di step C
                            });
                        }
                    }
                }

                // C. SET PRIMARY COVER
                // Jika user memilih cover utama via checkbox
                if (request.PrimaryImageId != null && request.PrimaryImageId > 0)
                {
                    // 1. Reset semua jadi false
                    foreach (var img in book.BookImages)
                    {
                        img.IsPrimary = false;
                    }

                    // 2. Set yang dipilih jadi true
                    var targetImage = book.BookImages.FirstOrDefault(i => i.Id == request.PrimaryImageId);
                    if (targetImage != null)
                    {
                        targetImage.IsPrimary = true;
                    }
                }
                // Fallback: Jika tidak ada primary image sama sekali (misal baru dihapus), set yang pertama jadi primary
                else if (!book.BookImages.Any(x => x.IsPrimary == true) && book.BookImages.Count > 0)
                {
                    book.BookImages.First().IsPrimary = true;
                }

                // 3. Simpan Perubahan
                await _repo.UpdateBookAsync(book, request.AuthorIds, request.GenreIds);

                PublicLandingControllerAPI.InvalidateCache(_cache);
                return Ok(new { message = "Book updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while logging book ID for update");
                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchBook(int id, [FromBody] UpdateBookRequest request)
        {
            try
            {
                _logger.LogInformation("Partially updating book with ID: {BookId}", id);

                var validationResult = await ValidateImageFilesAsync(request.ImageFiles);
                if (validationResult != null)
                {
                    return validationResult;
                }

                var book = await _repo.GetBookByIdAsync(id);
                if (book == null) return NotFound();

                if (request.Title != null)
                    book.Title = request.Title;

                if (request.Synopsis != null)
                    book.Synopsis = request.Synopsis;

                if (request.Languages != null)
                    book.Languages = request.Languages;

                if (request.Edition != null)
                    book.Edition = request.Edition;

                if (request.Isbn != null)
                    book.Isbn = request.Isbn;

                if (request.CategoryId != null && request.CategoryId > 0)
                    book.CategoryId = request.CategoryId.Value;

                if (request.PublisherId != null)
                    book.PublisherId = request.PublisherId;

                if (request.Isbn != null && request.Isbn != book.Isbn)
                {
                    if (await _repo.IsIsbnExistsAsync(request.Isbn, id))
                        return Conflict(new { message = $"Buku dengan ISBN '{request.Isbn}' sudah digunakan buku lain." });
                }

                var finalTitle = request.Title ?? book.Title;
                var finalAuthorIds = request.AuthorIds ?? book.Authors.Select(a => a.Id).ToList();
                if (await _repo.IsTitleAuthorDuplicateAsync(finalTitle, finalAuthorIds, id))
                    return Conflict(new { message = $"Buku '{finalTitle}' dengan penulis yang sama sudah terdaftar pada buku lain." });

                await _repo.UpdateBookAsync(book, request.AuthorIds, request.GenreIds);

                PublicLandingControllerAPI.InvalidateCache(_cache);
                return Ok(new
                {
                    Message = "Book updated partially successfully",
                    UpdatedBookId = book.Id,
                    CurrentTitle = book.Title
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while logging book ID for partial update");
                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }   
        }

        [HttpPut("{id}/lock")]
        public async Task<IActionResult> ToggleLock(int id, [FromBody] ToggleLockRequest dto)
        {
            try
            {
                var result = await _repo.ToggleLockAsync(id, dto.IsLocked);
                var msg = dto.IsLocked
                    ? $"Buku dikunci. {result.RejectedPendingCount} peminjaman pending dibatalkan, {result.ClearedQueueCount} antrian dihapus."
                    : "Buku dibuka kembali untuk peminjaman.";
                PublicLandingControllerAPI.InvalidateCache(_cache);
                return Ok(new
                {
                    message = msg,
                    isLocked = result.IsLocked,
                    rejectedPendingCount = result.RejectedPendingCount,
                    clearedQueueCount = result.ClearedQueueCount
                });
            }
            catch (BusinessRuleException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error toggling lock for book {BookId}", id);
                return StatusCode(500, new { message = "Terjadi kesalahan server." });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBook(int id)
        {
            try
            {
                _logger.LogInformation("Deleting book with ID: {BookId}", id);

                // Cari dulu bukunya
                var book = await _repo.GetBookByIdAsync(id);
                if (book == null)
                {
                    return NotFound($"Book with ID {id} not found.");
                }

                var imagesToDelete = book.BookImages?.Select(img => img.ImageUrl).ToList() ?? new List<string>();

                await _repo.DeleteBookAsync(book);

                foreach (var imageUrl in imagesToDelete)
                {
                    if (string.IsNullOrEmpty(imageUrl)) continue;
                    var path = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", Path.GetFileName(imageUrl));
                    try { if (System.IO.File.Exists(path)) System.IO.File.Delete(path); }
                    catch (Exception ex) { _logger.LogWarning("Failed to delete file {Path}: {Message}", path, ex.Message); }
                }

                PublicLandingControllerAPI.InvalidateCache(_cache);
                return Ok($"Book with ID {id} has been deleted.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while deleting book with ID: {BookId}", id);
                return StatusCode(500, "Internal Server Error. Silakan hubungi admin.");
            }
        }

        private async Task<IActionResult?> ValidateImageFilesAsync(List<IFormFile>? files)
        {
            if (files == null || files.Count == 0) return null;

            if (files.Count > MaxFileCount)
                return BadRequest(new { message = $"Maksimal {MaxFileCount} gambar per buku." });

            foreach (var file in files)
            {
                if (file.Length == 0)
                    return BadRequest(new { message = $"File '{file.FileName}' kosong atau rusak." });

                if (file.Length > MaxFileSize)
                    return BadRequest(new { message = $"File '{file.FileName}' melebihi batas {MaxFileSize / (1024 * 1024)} MB." });

                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (string.IsNullOrEmpty(ext) || !AllowedExtensions.Contains(ext))
                    return BadRequest(new { message = $"Ekstensi tidak diizinkan: '{ext}'. Hanya {string.Join(", ", AllowedExtensions)} yang diperbolehkan." });

                var mime = file.ContentType?.ToLowerInvariant() ?? "";
                if (!AllowedMimeTypes.Contains(mime))
                    return BadRequest(new { message = $"Tipe MIME tidak diizinkan: '{mime}'. Hanya {string.Join(", ", AllowedMimeTypes)} yang diperbolehkan." });

                //if (!await HasValidImageSignatureAsync(file, ext))
                //    return BadRequest(new { message = $"File '{file.FileName}' bukan gambar yang valid (signature tidak cocok dengan ekstensi)." });
            }
            return null;
        }


        [HttpGet("daily-picks")]
        [AllowAnonymous] // Bebas diakses tanpa login karena untuk landing page
        public async Task<IActionResult> GetDailyPicks()
        {
            const string cacheKey = "DailyFeaturedBooks";

            // 1. Cek apakah buku hari ini sudah ada di memori/cache?
            if (!_cache.TryGetValue(cacheKey, out List<object>? dailyBooks))
            {
                // 2. Jika tidak ada (misal: baru ganti hari), ambil acak dari Database
                var books = await _repo.GetRandomBooksAsync(3);

                // Map ke DTO sederhana agar ringan dikirim ke Frontend
                dailyBooks = books.Select(b => new
                {
                    id = b.Id,
                    title = b.Title,
                    // Ambil nama author pertama (jika ada), jika tidak tampilkan Anonim
                    author = b.Authors.FirstOrDefault()?.Authorname ?? "Penulis Anonim",
                    // Ambil gambar utama, atau null jika tidak ada
                    image = b.BookImages.FirstOrDefault(i => i.IsPrimary == true)?.ImageUrl
                            ?? b.BookImages.FirstOrDefault()?.ImageUrl
                }).Cast<object>().ToList();

                // 3. Simpan di Cache dan set agar kadaluarsa tepat di tengah malam (23:59:59)
                var midnight = DateTime.Today.AddDays(1); // Jam 00:00 besok
                var cacheOptions = new MemoryCacheEntryOptions
                {
                    AbsoluteExpiration = midnight
                };

                _cache.Set(cacheKey, dailyBooks, cacheOptions);
            }

            return Ok(dailyBooks);
        }


    }
}
