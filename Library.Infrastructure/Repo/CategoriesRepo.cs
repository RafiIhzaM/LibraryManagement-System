using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo
{
    public class CategoriesRepo
    {
        private readonly LibraryDbContext _context;

        public CategoriesRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<Category> AddCategoriesAsync(Category category)
        {
            _context.Categories.Add(category);
            await _context.SaveChangesAsync();
            return category;
        }

        public async Task<List<Category>> GetAllCategoriesAsync()
        {
            return await _context.Categories.ToListAsync();
        }
    }
}
