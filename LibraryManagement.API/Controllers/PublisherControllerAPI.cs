using Library.Infrastructure.Repo;
using Library.Infrastructure.Repo.Interfaces;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.API.Controllers
{
    [Route("api/publisher")]
    [ApiController]
    public class PublisherControllerAPI : ControllerBase
    {
        private readonly IPublisherRepo _repo;

        public PublisherControllerAPI(IPublisherRepo repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetPublisher()
        {
            var publishers = await _repo.GetAllPublisherAsync();
            return Ok(publishers);
        }

        [HttpGet("dropdown")]
        public async Task<IActionResult> GetAllPublisherForBook()
        {
            var data = await _repo.GetAllPublisherAsync();

            var dropdownData = data.Select(x => new {
                Id = x.Id,
                Name = x.Name
            }).ToList();

            return Ok(dropdownData);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetPublisherById(int id)
        {
            var publisher = await _repo.GetPublisherByIdAsync(id);
            if (publisher == null) return NotFound($"Publisher {id} not found");
            return Ok(publisher);
        }

        [HttpPost]
        public async Task<IActionResult> AddPublisher([FromBody] Library.Infrastructure.Models.Publisher publisher)
        {
            if (string.IsNullOrWhiteSpace(publisher.Name))
            {
                return BadRequest("Publisher name is required.");
            }

            bool isExists = await _repo.IsPublisherExistsAsync(publisher.Name);
            if (isExists)
            {
                return Conflict(new { message = $"Publisher with name '{publisher.Name}' already exists." });
            }

            var newAuthor = await _repo.AddPublisherAsync(publisher);
            return Ok(newAuthor);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePublisher(int id, [FromBody] UpdatePublisherRequest request)
        {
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

        [HttpPatch("{id}")]
        public async Task<IActionResult> PatchPublisher(int id, [FromBody] UpdatePublisherRequest request)
        {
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

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePublisher(int id)
        {
            var author = await _repo.GetPublisherByIdAsync(id);
            if (author == null)
            {
                return NotFound($"Publisher with ID {id} not found.");
            }

            // Hapus
            await _repo.DeletePublisherAsync(author);

            return Ok($"Publisher with ID {id} has been deleted.");
        }
    }
}
