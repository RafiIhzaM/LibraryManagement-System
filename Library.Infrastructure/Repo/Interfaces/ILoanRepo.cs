using Library.Core.Helpers;
using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repositories
{
    public interface ILoanRepo
    {
        Task<Loan> BorrowBookAsync(int userId, int bookId);
        Task<IEnumerable<Loan>> GetMyLoansAsync(int userId);
        Task<IEnumerable<Loan>> GetAllLoansAsync();
        Task<PagedResult<Loan>> GetLoansPagedAsync(string status, int page, int pageSize, string? search);
        Task<LoanSummaryResult> GetLoansSummaryAsync();
        Task<Loan> ApproveLoanAsync(int loanId);
        Task<Loan> RejectLoanAsync(int loanId, string reason);
        Task<Loan> PostponeLoanAsync(int loanId, int days, string reason);
        Task CancelPostponedByUserAsync(int loanId, int userId);
        Task CancelPendingByUserAsync(int loanId, int userId);
        Task ReleasePostponedToQueueAsync(int loanId);
        Task CancelQueueAsync(int queueId, int userId);
        Task<IEnumerable<BookQueue>> GetAllQueuesAsync();
        Task RemoveFromQueueByAdminAsync(int queueId, string reason);
        Task<Loan> ReturnLoanAsync(int loanId);

        // Extension request flow
        Task<LoanExtensionRequest> SubmitExtensionRequestAsync(int loanId, int userId, string photoUrl);
        Task<LoanExtensionRequest> ApproveExtensionAsync(int requestId);
        Task<LoanExtensionRequest> RejectExtensionAsync(int requestId, string reason);
        Task<IEnumerable<LoanExtensionRequest>> GetPendingExtensionsAsync();
        Task<IEnumerable<LoanExtensionRequest>> GetExtensionsForLoanAsync(int loanId);

        // Queue flow
        Task<BookQueue> JoinQueueAsync(int userId, int bookId);
        Task<IEnumerable<BookQueue>> GetMyQueueAsync(int userId);
        Task<BookQueueStatus> GetBookQueueStatusAsync(int bookId, int? userId);

        // Background service ops
        Task<int> AutoCancelExpiredPendingLoansAsync();
        Task<int> SendPendingReminderEmailsAsync();
        Task<int> AutoExpirePostponedLoansAsync();
        Task<int> SendDueReminderH3Async();
        Task<int> SendDueReminderH1Async();
        Task<int> SendOverdueRemindersAsync();
    }

    public class LoanSummaryResult
    {
        public int Pending { get; set; }
        public int Postponed { get; set; }
        public int Active { get; set; }
        public int ReturnedHistory { get; set; }
        public int PendingExtensions { get; set; }
        public int UnpaidFines { get; set; }
        public int QueueUsers { get; set; }
    }

    public class BookQueueStatus
    {
        public int AvailableStock { get; set; }
        public int QueueCount { get; set; }
        public bool IsQueueFull { get; set; }
        public bool IsUserQueued { get; set; }
        public int? UserPosition { get; set; }
        public int? EstimatedWaitDays { get; set; }
        public DateTime? PenaltyUntil { get; set; }
    }
}
