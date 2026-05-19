namespace LibraryManagement.API.DTOs
{
    public class SubmitReviewRequest
    {
        public int BookId { get; set; }
        public int Rating { get; set; }
        public string? Comment { get; set; }
    }

    public class ReviewReplyResponse
    {
        public int Id { get; set; }
        public int ReviewId { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public bool IsEdited { get; set; }
        public bool IsDeleted { get; set; }
        public int LikeCount { get; set; }
        public bool HasLiked { get; set; }
        public bool IsHidden { get; set; }
    }

    public class ReviewResponse
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public int BookId { get; set; }
        public int Rating { get; set; }
        public string? Comment { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public bool IsEdited { get; set; }
        public bool IsDeleted { get; set; }
        public bool IsHidden { get; set; }
        public int LikeCount { get; set; }
        public bool HasLiked { get; set; }
        public List<ReviewReplyResponse> Replies { get; set; } = new();
    }

    public class ReviewPagedResponse
    {
        public List<ReviewResponse> Items { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class CreateReplyRequest
    {
        public string Content { get; set; } = string.Empty;
    }

    public class UpdateReplyRequest
    {
        public string Content { get; set; } = string.Empty;
    }
}
