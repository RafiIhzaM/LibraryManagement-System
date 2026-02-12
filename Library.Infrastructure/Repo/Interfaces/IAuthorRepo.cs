using Library.Core.Helpers;
using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IAuthorRepo
    {
        Task<Author> AddAuthorAsync(Author author);
        Task<List<Author>> GetAllAuthorsAsync();
        Task<PagedResult<Author>> GetAuthorsPagedAsync(AuthorParams Params);
        Task<Author?> GetAuthorByIdAsync(int id);
        Task UpdateAuthorAsync(Author author);
        Task DeleteAuthorAsync(Author author);
        Task<bool> IsAuthorExistsAsync(string name, int? excludeId = null);
    }
}
