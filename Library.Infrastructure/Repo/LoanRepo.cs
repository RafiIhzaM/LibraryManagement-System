using Library.Infrastructure.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repositories
{
    public class LoanRepo : ILoanRepo
    {
        private readonly LibraryDbContext _context;

        public LoanRepo(LibraryDbContext context)
        {
            _context = context;
        }

        // Kembalikan Entity Loan, bukan DTO
        public async Task<Loan> BorrowBookAsync(int userId, int bookId)
        {
            // 1. Cek User & Validasi Status
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new Exception("User tidak ditemukan.");

            if (user.Status != "Active")
                throw new Exception("Akun Anda sedang ditangguhkan. Tidak bisa meminjam buku.");

            // 2. Cek Buku & Validasi Stok
            // Tambahkan .Include() jika Anda punya tabel relasi BookImage (opsional) untuk cover
            var book = await _context.Books
                .Include(b => b.BookImages) // Jika ingin mengambil cover URL nantinya
                .FirstOrDefaultAsync(b => b.Id == bookId);

            if (book == null)
                throw new Exception("Buku tidak ditemukan.");

            if (book.AvailableStock <= 0)
                throw new Exception("Maaf, stok buku ini sedang habis dipinjam.");

            // 3. Validasi Keamanan Ekstra: Cegah user meminjam buku yang sama 2x
            var existingLoan = await _context.Loans
                .FirstOrDefaultAsync(l => l.UserId == userId && l.BookId == bookId && l.Status == "Active");

            if (existingLoan != null)
                throw new Exception("Anda masih meminjam buku ini dan belum mengembalikannya.");

            // 4. Proses Peminjaman (Buat Record Baru)
            var newLoan = new Loan
            {
                UserId = userId,
                BookId = bookId,
                BorrowDate = DateTime.UtcNow,
                DueDate = DateTime.UtcNow.AddDays(7), // Pinjam 7 Hari
                Status = "Pending"
            };

            _context.Loans.Add(newLoan);

            // 5. Kurangi Stok Buku
            book.AvailableStock -= 1;

            // 6. Simpan ke Database
            await _context.SaveChangesAsync();

            // 7. Supaya Controller bisa memetakan ke DTO dengan lengkap, 
            // kita 'tempelkan' objek User dan Book ke Loan yang baru dibuat
            newLoan.User = user;
            newLoan.Book = book;

            return newLoan; // Kembalikan Entitas Database murni
        }

        public async Task<IEnumerable<Loan>> GetMyLoansAsync(int userId)
        {
            return await _context.Loans
                .Include(l => l.Book)
                    .ThenInclude(b => b.BookImages) // Ambil gambar buku juga
                .Where(l => l.UserId == userId)
                .OrderByDescending(l => l.BorrowDate) // Urutkan dari yang terbaru
                .ToListAsync();
        }

        public async Task<IEnumerable<Loan>> GetAllLoansAsync()
        {
            return await _context.Loans
                .Include(l => l.User)
                .Include(l => l.Book)
                .OrderByDescending(l => l.BorrowDate)
                .ToListAsync();
        }

        public async Task<Loan> ApproveLoanAsync(int loanId)
        {
            var loan = await _context.Loans.FindAsync(loanId);
            if (loan == null) throw new Exception("Data peminjaman tidak ditemukan.");

            if (loan.Status != "Pending") throw new Exception("Hanya peminjaman berstatus Pending yang bisa disetujui.");

            loan.Status = "Active";
            // Hitung ulang DueDate mulai dari saat admin menyetujui (misal +7 hari)
            loan.DueDate = DateTime.UtcNow.AddDays(7);

            await _context.SaveChangesAsync();
            return loan;
        }

        public async Task<Loan> RejectLoanAsync(int loanId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .FirstOrDefaultAsync(l => l.Id == loanId);

            if (loan == null) throw new Exception("Data peminjaman tidak ditemukan.");

            if (loan.Status != "Pending") throw new Exception("Hanya peminjaman berstatus Pending yang bisa ditolak.");

            // Ubah status jadi Rejected (atau bisa juga langsung dihapus dari database)
            loan.Status = "Rejected";

            // Kembalikan stok buku karena batal dipinjam
            loan.Book.AvailableStock += 1;

            await _context.SaveChangesAsync();
            return loan;
        }

        public async Task<Loan> ReturnLoanAsync(int loanId)
        {
            var loan = await _context.Loans
                .Include(l => l.Book)
                .FirstOrDefaultAsync(l => l.Id == loanId);

            if (loan == null) throw new Exception("Data peminjaman tidak ditemukan.");
            if (loan.Status != "Active") throw new Exception("Buku ini tidak sedang dalam status dipinjam.");

            // Ubah status dan catat tanggal kembali
            loan.Status = "Returned";
            loan.ReturnDate = DateTime.UtcNow;

            // Kembalikan stok buku ke rak
            loan.Book.AvailableStock += 1;

            await _context.SaveChangesAsync();
            return loan;
        }
    }
}