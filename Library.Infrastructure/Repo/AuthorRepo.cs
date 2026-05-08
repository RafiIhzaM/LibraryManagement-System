using Library.Core.Helpers;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class AuthorRepo : IAuthorRepo
    {
        private readonly LibraryDbContext _context;

        public AuthorRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<Author> AddAuthorAsync(Author author)
        {
            _context.Authors.Add(author);
            await _context.SaveChangesAsync();
            return author;
        }

        public async Task<List<Author>> GetAllAuthorsAsync()
        {
            return await _context.Authors.ToListAsync();
        }

        public async Task<PagedResult<Author>> GetAuthorsPagedAsync(AuthorParams Params)
        {
            var query = _context.Authors.AsQueryable();

            if (!string.IsNullOrWhiteSpace(Params.Search))
            {
                var searchLower = Params.Search.ToLower();
                query = query.Where(a =>
                    a.Authorname.ToLower().Contains(searchLower) ||
                    (a.Nationality != null && a.Nationality.ToLower().Contains(searchLower))
                );
            }

            query = query.OrderBy(a => a.Authorname);
            var totalCount = await query.CountAsync();

            var items = await query
                .Skip((Params.PageNumber - 1) * Params.PageSize)
                .Take(Params.PageSize)
                .ToListAsync();

            return new PagedResult<Author>
            {
                Items = items,
                TotalCount = totalCount,
                PageNumber = Params.PageNumber,
                PageSize = Params.PageSize
            };
        }

        public async Task<Author?> GetAuthorByIdAsync(int id)
        {
            return await _context.Authors.FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task UpdateAuthorAsync(Author author)
        {
            _context.Authors.Update(author);
            await _context.SaveChangesAsync();
        }

        public async Task DeleteAuthorAsync(Author author)
        {
            _context.Authors.Remove(author);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> IsAuthorExistsAsync(string name, int? excludeId = null)
        {
            // FIX FATAL BUG: Sebelumnya "_context.Publishers" sekarang "_context.Authors"
            var query = _context.Authors.AsQueryable();

            if (excludeId.HasValue)
            {
                query = query.Where(p => p.Id != excludeId.Value);
            }

            // FIX: Sebelumnya memeriksa p.Name, untuk tabel Author harus p.Authorname
            return await query.AnyAsync(p => p.Authorname.ToLower() == name.ToLower());
        }
    }
}