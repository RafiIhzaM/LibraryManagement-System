namespace LibraryManagement.API.DTOs
{
    public class BookResponse
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Synopsis { get; set; }
        public string? Isbn { get; set; }
        public string? Languages { get; set; }
        public List<BookImageResponse> BookImages { get; set; } = new(); public string? MainCoverUrl { get; set; }
        public string? Edition { get; set; }

        public int CategoryId { get; set; }
        public int? PublisherId { get; set; }

        public string? CategoryName { get; set; }  
        public string? PublisherName { get; set; }

        public List<SimpleItem> Authors { get; set; } = new();
        public List<SimpleItem> Genres { get; set; } = new();

        public decimal AverageRating { get; set; }
        public int ReviewCount { get; set; }

        // True jika user yang sedang login pernah mengembalikan buku ini (eligible untuk review)
        public bool CanReview { get; set; }

        public bool IsLocked { get; set; }

        public bool IsEditorPick { get; set; }
        public DateTime? EditorPickUntil { get; set; }
    }

    public class CreateBookRequest
    {
        public string? Title { get; set; }
        public string? Synopsis { get; set; }
        public string? Isbn { get; set; }
        public string? Edition { get; set; }
        public string? Languages { get; set; }
        public List<IFormFile>? ImageFiles { get; set; }

        public int? CategoryId { get; set; }
        public int? PublisherId { get; set; }

        public List<int>? AuthorIds { get; set; }
        public List<int>? GenreIds { get; set; }
    }

    public class UpdateBookRequest
    {
        public string? Title { get; set; }
        public string? Synopsis { get; set; }
        public string? Isbn { get; set; }
        public List<IFormFile>? ImageFiles { get; set; }
        public string? Edition { get; set; }
        public string? Languages { get; set; }
        public int? CategoryId { get; set; }
        public int? PublisherId { get; set; }
        public List<int>? AuthorIds { get; set; }
        public List<int>? GenreIds { get; set; }
        public List<int>? DeletedImageIds { get; set; }
        public int? PrimaryImageId { get; set; }

        public bool? IsEditorPick { get; set; }
        public DateTime? EditorPickUntil { get; set; }
    }

    public class ToggleLockRequest
    {
        public bool IsLocked { get; set; }
    }

    public class BookImageResponse
    {
        public int Id { get; set; }
        public string ImageUrl { get; set; }
        public bool IsPrimary { get; set; }
    }

    public class BookRecommendationResponse
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? AuthorName { get; set; }
        public decimal AverageRating { get; set; }
        public int ReviewCount { get; set; }
        public string? MainCoverUrl { get; set; }
    }

    public class SimpleItem
    {
        public int Id { get; set; }
        public string? Name { get; set; }
    }
}
