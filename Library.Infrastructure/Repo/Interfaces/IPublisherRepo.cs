using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IPublisherRepo
    {
        Task<Publisher> AddPublisherAsync(Publisher publisher);
        Task<List<Publisher>> GetAllPublisherAsync();
        Task<Publisher?> GetPublisherByIdAsync(int id);
        Task UpdatePublisherAsync(Publisher publisher);
        Task DeletePublisherAsync(Publisher publisher);
        Task<bool> IsPublisherExistsAsync(string name, int? excludeId = null);
    }
}
