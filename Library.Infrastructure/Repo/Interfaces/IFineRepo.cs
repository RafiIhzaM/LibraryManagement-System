using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IFineRepo
    {
        Task<IEnumerable<Fine>> GetMyFinesAsync(int userId);
        Task<IEnumerable<Fine>> GetAllFinesAsync(string? status);
        Task<Fine> MarkAsPaidAsync(int fineId);
    }
}
