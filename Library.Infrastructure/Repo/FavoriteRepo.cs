using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo
{
    public class FavoriteRepo : IFavoriteRepo
    {
        private readonly LibraryDbContext _context;

        public FavoriteRepo(LibraryDbContext context)
        {
            _context = context;
        }

        public async Task<Favorite?> GetFavoriteAsync(int userId, int bookId)
        {
            return await _context.Favorites
                .FirstOrDefaultAsync(f => f.UserId == userId && f.BookId == bookId);
        }

        public async Task<Favorite> AddFavoriteAsync(Favorite favorite)
        {
            _context.Favorites.Add(favorite);
            await _context.SaveChangesAsync();
            return favorite;
        }

        public async Task DeleteFavoriteAsync(Favorite favorite)
        {
            _context.Favorites.Remove(favorite);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> CheckIsFavoriteAsync(int userId, int bookId)
        {
            return await _context.Favorites
                .AnyAsync(f => f.UserId == userId && f.BookId == bookId);
        }

        public async Task<List<Favorite>> GetMyFavoritesAsync(int userId)
        {
            // Ambil data Favorit beserta relasi Buku, Kategori, dan Author (Sama seperti logika di controller sebelumnya)
            return await _context.Favorites
                .Include(f => f.Book)
                    .ThenInclude(b => b.BookImages)
                .Include(f => f.Book.Category)
                .Include(f => f.Book.Authors)
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();
        }
    }
}