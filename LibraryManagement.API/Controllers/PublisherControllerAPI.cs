using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace LibraryManagement.API.Controllers
{
    [Route("api/publisher")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class PublisherControllerAPI : ControllerBase
    {
        private readonly IPublisherRepo _repo;
        private readonly ILogger<PublisherControllerAPI> _logger;

        public PublisherControllerAPI(IPublisherRepo repo, ILogger<PublisherControllerAPI> logger)
        {
            _repo = repo;
            _logger = logger;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetPublisher()
        {
            var publishers = await _repo.GetAllPublisherAsync();
            return Ok(publishers);
        }

        [HttpGet("dropdown")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllPublisherForBook()
        {
            try
            {
                _logger.LogInformation("Fetching all publishers for dropdown.");

                var data = await _repo.GetAllPublisherAsync();

                var dropdownData = data.Select(x => new {
                    Id = x.Id,
                    Name = x.Name
                }).ToList();

                return Ok(dropdownData);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetPublisherById(int id)
        {
            try
            {
                _logger.LogInformation($"Fetching publisher with ID: {id}");

                var publisher = await _repo.GetPublisherByIdAsync(id);
                if (publisher == null) return NotFound($"Publisher {id} not found");
                return Ok(publisher);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPost]
        public async Task<IActionResult> AddPublisher([FromBody] CreatePublisherRequest request)
        {
            try
            {
                _logger.LogInformation("Adding a new publisher.");

                if (request == null || string.IsNullOrWhiteSpace(request.publishername))
                {
                    return BadRequest("Publisher name is required.");
                }

                var name = request.publishername.Trim();

                bool isExists = await _repo.IsPublisherExistsAsync(name);
                if (isExists)
                {
                    return Conflict(new { message = $"Publisher with name '{name}' already exists." });
                }

                var publisher = new Library.Infrastructure.Models.Publisher { Name = name };
                var newPublisher = await _repo.AddPublisherAsync(publisher);
                return Ok(newPublisher);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePublisher(int id, [FromBody] UpdatePublisherRequest request)
        {
            try
            {
                _logger.LogInformation($"Updating publisher with ID: {id}");

                var publisher = await _repo.GetPublisherByIdAsync(id);
                if (publisher == null) return NotFound();

                if (request.publishername != null && request.publishername != publisher.Name)
                {
                    bool isExists = await _repo.IsPublisherExistsAsync(request.publishername, id);
                    if (isExists)
                    {
                        return Conflict(new { message = $"Publisher with name '{request.publishername}' already exists." });
                    }

                    publisher.Name = request.publishername;
                }

                await _repo.UpdatePublisherAsync(publisher);
                return Ok("Publisher updated fully.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchPublisher(int id, [FromBody] UpdatePublisherRequest request)
        {
            try
            {
                _logger.LogInformation($"Patching publisher with ID: {id}");

                var publisher = await _repo.GetPublisherByIdAsync(id);
                if (publisher == null) return NotFound();

                if (request.publishername != null && request.publishername != publisher.Name)
                {
                    bool isExists = await _repo.IsPublisherExistsAsync(request.publishername, id);
                    if (isExists)
                    {
                        return Conflict(new { message = $"Publisher with name '{request.publishername}' already exists." });
                    }

                    publisher.Name = request.publishername;
                }

                await _repo.UpdatePublisherAsync(publisher);

                return Ok(new
                {
                    Message = "Publisher updated partially successfully",
                    UpdatedBookId = publisher.Id,
                    CurrentName = publisher.Name
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }  
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePublisher(int id)
        {
            try
            {
                _logger.LogInformation($"Deleting publisher with ID: {id}");

                var author = await _repo.GetPublisherByIdAsync(id);
                if (author == null)
                {
                    return NotFound($"Publisher with ID {id} not found.");
                }

                // Hapus
                await _repo.DeletePublisherAsync(author);

                return Ok($"Publisher with ID {id} has been deleted.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while logging information.");
                return StatusCode(500, "Internal server error");
            }
        }
    }
}
