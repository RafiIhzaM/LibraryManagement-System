namespace LibraryManagement.API.DTOs
{
    public class CreateReportRequest
    {
        public string TargetType { get; set; } = string.Empty; // "Review" | "Reply"
        public int TargetId { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string? CustomReason { get; set; }
    }

    public class ReportItemResponse
    {
        public int Id { get; set; }
        public string TargetType { get; set; } = string.Empty;
        public int TargetId { get; set; }
        public string ReporterName { get; set; } = string.Empty;
        public int ReporterUserId { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string? CustomReason { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string? TargetContentPreview { get; set; }
        public string? TargetAuthorName { get; set; }
        public int? BookId { get; set; }
        public string? BookTitle { get; set; }
        public bool TargetDeleted { get; set; }
    }

    public class ReportPagedResponse
    {
        public List<ReportItemResponse> Items { get; set; } = new();
        public int TotalCount { get; set; }
        public int PendingCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}
