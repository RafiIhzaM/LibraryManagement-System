namespace LibraryManagement.API.DTOs
{
    public class GenreResponse
    {
        public int Id { get; set; }

        public string Name { get; set; } = null!;
    }

    public class CreateGenreResponse
    {
        public string? Name { get; set; }
    }

    public class UpdateGenreRequest
    {
        public string? Name { get; set; }
    }


}
