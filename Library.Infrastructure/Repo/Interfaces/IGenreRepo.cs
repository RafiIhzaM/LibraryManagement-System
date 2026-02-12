using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IGenreRepo
    {
        Task<Genre> AddGenreAsync(Genre genre);
        Task<List<Genre>> GetAllGenreAsync();
        Task<Genre?> GetGenreByIdAsync(int id);
        Task UpdateGenreAsync(Genre genre);
        Task DeleteGenreAsync(Genre genre);
    }
}
