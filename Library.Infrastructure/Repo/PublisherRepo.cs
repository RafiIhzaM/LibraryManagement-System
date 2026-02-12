using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo
{
    public class PublisherRepo : IPublisherRepo
    {
        private readonly LibraryDbContext _context;

        public PublisherRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<Publisher> AddPublisherAsync(Publisher publisher)
        {
            _context.Publishers.Add(publisher);
            await _context.SaveChangesAsync();
            return publisher;
        }

        public async Task<List<Publisher>> GetAllPublisherAsync()
        {
            return await _context.Publishers.ToListAsync();
        }

        public async Task<Publisher?> GetPublisherByIdAsync(int id)
        {
            return await _context.Publishers
                .FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task UpdatePublisherAsync(Publisher publisher)
        {
            _context.Publishers.Update(publisher);
            await _context.SaveChangesAsync();
        }

        public async Task DeletePublisherAsync(Publisher publisher)
        {
            _context.Publishers.Remove(publisher);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> IsPublisherExistsAsync(string name, int? excludeId = null)
        {
            var query = _context.Publishers.AsQueryable();

            if (excludeId.HasValue)
            {
                query = query.Where(p => p.Id != excludeId.Value);
            }

            // Cek apakah ada nama yang sama (Case Insensitive: gramedia == Gramedia)
            return await query.AnyAsync(p => p.Name.ToLower() == name.ToLower());
        }
    }
}
