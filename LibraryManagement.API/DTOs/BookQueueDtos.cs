namespace LibraryManagement.API.DTOs
{
    public class QueueItemResponse
    {
        public int Id { get; set; }
        public int BookId { get; set; }
        public string BookTitle { get; set; } = "";
        public string BookCoverUrl { get; set; } = "";
        public int Position { get; set; }
        public int QueueCount { get; set; }
        public int EstimatedWaitDays { get; set; }
        public DateTime ExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public string Status { get; set; } = "Waiting";
        public bool IsPriority { get; set; }
    }

    public class BookQueueStatusResponse
    {
        public int AvailableStock { get; set; }
        public int QueueCount { get; set; }
        public bool IsQueueFull { get; set; }
        public bool IsUserQueued { get; set; }
        public int? UserPosition { get; set; }
        public int? EstimatedWaitDays { get; set; }
    }
}
