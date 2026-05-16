using Library.Infrastructure.Repo;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.API.Controllers
{
    [Route("api/categories")]
    [ApiController]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public class CategoriesControllerAPI : ControllerBase
    {
        private readonly CategoriesRepo _repo;

        public CategoriesControllerAPI(CategoriesRepo repo)
        {
            _repo = repo;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetCategories()
        {
            var categories = await _repo.GetAllCategoriesAsync();
            return Ok(categories);
        }

        [HttpGet("dropdown")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllCategoriesForBook()
        {
            var data = await _repo.GetAllCategoriesAsync();

            var dropdownData = data.Select(x => new {
                Id = x.Id,
                Name = x.Name // Pastikan mapping ke 'Name' agar sesuai interface FE
            }).ToList();

            return Ok(dropdownData);
        }

    }
}
