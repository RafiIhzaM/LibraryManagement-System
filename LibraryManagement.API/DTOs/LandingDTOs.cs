namespace LibraryManagement.API.DTOs;

public class LandingResponse
{
    public LandingStats Stats { get; set; } = new();
    public LandingHighlights Highlights { get; set; } = new();
    public List<BookCardDto> DailyPicks { get; set; } = new();
    public List<GenreWithCountDto> Genres { get; set; } = new();
}

public class LandingStats
{
    public int TotalBooks { get; set; }
    public int TotalCategories { get; set; }
    public int EstablishedYear { get; set; }
}

public class LandingHighlights
{
    public BookCardDto? EditorPick { get; set; }
    public BookCardDto? Trending { get; set; }
    public BookCardDto? NewArrival { get; set; }
}

public class BookCardDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string AuthorName { get; set; } = "";
    public string? Edition { get; set; }
    public string? CoverUrl { get; set; }
    public string CategoryName { get; set; } = "";
    public double? AvgRating { get; set; }
    public int ReviewCount { get; set; }
    public bool IsAvailable { get; set; }
}

public class GenreWithCountDto
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public int BookCount { get; set; }
}
