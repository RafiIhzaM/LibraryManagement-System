using Library.Core.Exceptions;
using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class FineRepo : IFineRepo
    {
        private readonly LibraryDbContext _context;

        public FineRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Fine>> GetMyFinesAsync(int userId)
        {
            return await _context.Fines
                .Include(f => f.Loan)
                    .ThenInclude(l => l.Book)
                .Include(f => f.User)
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();
        }

        public async Task<IEnumerable<Fine>> GetAllFinesAsync(string? status)
        {
            var query = _context.Fines
                .Include(f => f.Loan)
                    .ThenInclude(l => l.Book)
                .Include(f => f.User)
                .AsQueryable();

            if (!string.IsNullOrEmpty(status))
                query = query.Where(f => f.Status == status);

            return await query
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();
        }

        public async Task<Fine> MarkAsPaidAsync(int fineId)
        {
            var fine = await _context.Fines.FindAsync(fineId);
            if (fine == null) throw new BusinessRuleException("Data denda tidak ditemukan.");
            if (fine.Status == "Paid") throw new BusinessRuleException("Denda ini sudah lunas.");

            fine.Status = "Paid";
            fine.PaidAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return fine;
        }
    }
}
