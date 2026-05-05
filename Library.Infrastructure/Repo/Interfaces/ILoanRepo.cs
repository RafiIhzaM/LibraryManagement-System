using Library.Infrastructure.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Infrastructure.Repositories // Sesuaikan namespace
{
    public interface ILoanRepo
    {
        // Fungsi ini butuh ID User (dari Token) dan ID Buku (dari request DTO)
        Task<Loan> BorrowBookAsync(int userId, int bookId);
        Task<IEnumerable<Loan>> GetMyLoansAsync(int userId);
        Task<IEnumerable<Loan>> GetAllLoansAsync();
        Task<Loan> ApproveLoanAsync(int loanId);
        Task<Loan> RejectLoanAsync(int loanId);
        Task<Loan> ReturnLoanAsync(int loanId);
        Task<Loan> ExtendLoanAsync(int loanId, int userId);
    }
}
