using Library.Infrastructure.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IFavoriteRepo
    {
        // Untuk Toggle (Cari apakah sudah difavoritkan)
        Task<Favorite?> GetFavoriteAsync(int userId, int bookId);

        // Aksi Tambah & Hapus
        Task<Favorite> AddFavoriteAsync(Favorite favorite);
        Task DeleteFavoriteAsync(Favorite favorite);

        // Untuk Cek Status di halaman detail buku
        Task<bool> CheckIsFavoriteAsync(int userId, int bookId);

        // Untuk list di halaman "Buku Favorit"
        Task<List<Favorite>> GetMyFavoritesAsync(int userId);
    }
}