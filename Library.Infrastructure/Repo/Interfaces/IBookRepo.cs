using Library.Core.Helpers;
using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IBookRepo
    {
        Task<Book> AddBookAsync(Book book, List<int> authorIds, List<int> genreIds, List<string> imageUrls);

        Task<List<Book>> GetAllBooksAsync();

        Task<PagedResult<Book>> GetBooksPagedAsync(BookParams Params);

        Task<Book?> GetBookByIdAsync(int id);

        Task UpdateBookAsync(Book book, List<int>? newAuthorIds, List<int>? newGenreIds);

        Task DeleteBookAsync(Book book);

        Task<bool> IsBookExistsAsync(string isbn, string title, int? excludeId = null);
        Task<List<Book>> GetRandomBooksAsync(int count);
        Task<List<Book>> GetSimilarBooksAsync(int bookId);
        Task<List<Book>> GetPersonalRecommendationsAsync(int userId);
    }
}
