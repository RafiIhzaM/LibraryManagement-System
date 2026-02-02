namespace LibraryManagement.API.DTOs
{
    public class AuthorResponse
    {
        public int id { get; set; }
        public string? authorname { get; set; }
        public string? nationality { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? Profile { get; set; }
    }

    public class CreateAuthorResponse
    {
        public int id { get; set; }
        public string? authorname { get; set; }
        public string? nationality { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? Profile { get; set; }
    }

    public class CreateAuthorRequest
    {
        public string authorname { get; set; } = null!;

        public string? nationality { get; set; }
        public string? Profile { get; set; }

        public IFormFile? ImageFile { get; set; }
    }

    public class UpdateAuthorRequest
    {
        public string? authorname { get; set; }
        public string? nationality { get; set; }
        public IFormFile? ImageFile { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? Profile { get; set; }
    }
}
