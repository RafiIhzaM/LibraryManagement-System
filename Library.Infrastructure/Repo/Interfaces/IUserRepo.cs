using Library.Core.Helpers;
using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IUserRepo
    {
        Task<List<User>> GetAllUsersAsync();
        Task<User?> GetUserByIdAsync(int id);
        Task<User?> GetUserByEmailAsync(string email);
        Task UpdateUserAsync(User user);
        Task DeleteUserAsync(User user);
        Task<bool> IsEmailExistsAsync(string email, int? excludeId = null);
        Task<User> AddUserAsync(User user);
        Task UpdatePasswordUserAsync(User user);

        // SuperAdmin user management
        Task<PagedResult<User>> GetUsersPagedAsync(string? role, string? status, bool? isPrivileged, string? search, int page, int pageSize);
        Task<UserActivityCheck> CheckUserActivityAsync(int userId);
        Task DeactivateCustomerAsync(int userId);
        Task UnassignAdminTicketsAsync(int adminId);
    }

    public class UserActivityCheck
    {
        public int ActiveLoans { get; set; }
        public int UnpaidFines { get; set; }
        public int PendingLoans { get; set; }
        public int PostponedLoans { get; set; }
        public int QueueEntries { get; set; }
        public bool CanDeactivate => ActiveLoans == 0 && UnpaidFines == 0;
    }
}
