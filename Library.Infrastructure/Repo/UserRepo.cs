using Library.Core.Exceptions;
using Library.Core.Helpers;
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
    public class UserRepo : IUserRepo
    {
        private readonly LibraryDbContext _context;

        public UserRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<List<User>> GetAllUsersAsync()
        {
            return await _context.Users.AsNoTracking().ToListAsync();
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            return await _context.Users.FindAsync(id);
        }

        public async Task<User?> GetUserByEmailAsync(string email)
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
        }

        public async Task UpdateUserAsync(User user)
        {
            if (_context.Entry(user).State == EntityState.Detached)
                _context.Users.Update(user);

            await _context.SaveChangesAsync();
        }

        public async Task UpdatePasswordUserAsync(User user)
        {
            // Instead of setting the whole entity as Modified,
            // only mark the specific property that changed
            _context.Entry(user).Property(u => u.PasswordHash).IsModified = true;
            await _context.SaveChangesAsync();
        }

        public async Task DeleteUserAsync(User user)
        {
            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> IsEmailExistsAsync(string email, int? excludeId = null)
        {
            var query = _context.Users.AsNoTracking().AsQueryable();
            if (excludeId.HasValue)
            {
                query = query.Where(u => u.Id != excludeId.Value);
            }
            return await query.AnyAsync(u => u.Email.ToLower() == email.ToLower());
        }

        public async Task<User> AddUserAsync(User user)
        {
            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            return user;
        }

        public async Task<PagedResult<User>> GetUsersPagedAsync(string? role, string? status, bool? isPrivileged, string? search, int page, int pageSize)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 100) pageSize = 20;

            IQueryable<User> q = _context.Users.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(role))
                q = q.Where(u => u.Role == role);
            if (!string.IsNullOrWhiteSpace(status))
                q = q.Where(u => u.Status == status);
            if (isPrivileged.HasValue)
                q = q.Where(u => u.IsPrivileged == isPrivileged.Value);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                q = q.Where(u => u.FullName.ToLower().Contains(s) || u.Email.ToLower().Contains(s));
            }

            var total = await q.CountAsync();
            var items = await q
                .OrderByDescending(u => u.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResult<User>
            {
                Items = items,
                TotalCount = total,
                PageNumber = page,
                PageSize = pageSize
            };
        }

        public async Task<UserActivityCheck> CheckUserActivityAsync(int userId)
        {
            var active = await _context.Loans.CountAsync(l => l.UserId == userId && l.Status == "Active");
            var unpaid = await _context.Fines.CountAsync(f => f.UserId == userId && f.Status == "Unpaid");
            var pending = await _context.Loans.CountAsync(l => l.UserId == userId && l.Status == "Pending");
            var postponed = await _context.Loans.CountAsync(l => l.UserId == userId && l.Status == "Postponed");
            var queue = await _context.BookQueues.CountAsync(q => q.UserId == userId && q.Status == "Waiting");

            return new UserActivityCheck
            {
                ActiveLoans = active,
                UnpaidFines = unpaid,
                PendingLoans = pending,
                PostponedLoans = postponed,
                QueueEntries = queue
            };
        }

        public async Task DeactivateCustomerAsync(int userId)
        {
            var user = await _context.Users
                .Include(u => u.Loans)
                .FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) throw new BusinessRuleException("User tidak ditemukan.");

            // Cek blocker
            var active = await _context.Loans.AnyAsync(l => l.UserId == userId && l.Status == "Active");
            var unpaid = await _context.Fines.AnyAsync(f => f.UserId == userId && f.Status == "Unpaid");
            if (active) throw new BusinessRuleException("Tidak bisa menonaktifkan user yang masih memiliki peminjaman aktif.");
            if (unpaid) throw new BusinessRuleException("Tidak bisa menonaktifkan user yang masih memiliki denda belum dibayar.");

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                // Auto-cancel Pending/Postponed loans + return stock
                var loans = await _context.Loans
                    .Include(l => l.Book)
                    .Where(l => l.UserId == userId && (l.Status == "Pending" || l.Status == "Postponed"))
                    .ToListAsync();
                foreach (var l in loans)
                {
                    l.Status = "Rejected";
                    if (l.Book != null) l.Book.AvailableStock += 1;
                }

                // Cancel all queue entries
                var queues = await _context.BookQueues
                    .Where(q => q.UserId == userId && q.Status == "Waiting")
                    .ToListAsync();
                foreach (var q in queues) q.Status = "Cancelled";

                user.Status = "Inactive";
                await _context.SaveChangesAsync();
                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task UnassignAdminTicketsAsync(int adminId)
        {
            var tickets = await _context.HelpTickets
                .Where(t => t.AssignedAdminId == adminId && t.Status != "Closed")
                .ToListAsync();
            foreach (var t in tickets) t.AssignedAdminId = null;
            if (tickets.Count > 0) await _context.SaveChangesAsync();
        }
    }
}
