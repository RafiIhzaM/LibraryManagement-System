namespace LibraryManagement.API.DTOs
{
    public class LoanResponse
    {
        public int LoanId { get; set; }
        public int BookId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public string BookCoverUrl { get; set; } = string.Empty;

        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string? UserEmail { get; set; }
        public string? UserPhone { get; set; }
        public bool UserIsPrivileged { get; set; }

        public DateTime BorrowDate { get; set; }
        public DateTime? DueDate { get; set; }
        public DateTime? ReturnDate { get; set; }

        public string Status { get; set; } = string.Empty;
        public int ExtensionCount { get; set; }

        public DateTime? PostponedUntil { get; set; }
        public string? PostponedReason { get; set; }

        public string Message { get; set; } = string.Empty;

        public List<ExtensionRequestResponse> ExtensionRequests { get; set; } = new();
    }
}
