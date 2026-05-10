namespace LibraryManagement.API.DTOs
{
    public class DashboardResponse
    {

    }

    public class DashboardStatsResponse
    {
        public int TotalBooks { get; set; }
        public int TotalAuthors { get; set; }
        public int TotalPublishers { get; set; }
        public int TotalGenres { get; set; }
    }

    public class TopBorrowedItem
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? AuthorName { get; set; }
        public string? MainCoverUrl { get; set; }
        public int TotalBorrows { get; set; }
    }

    public class TopRatedItem
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? AuthorName { get; set; }
        public string? MainCoverUrl { get; set; }
        public double AverageRating { get; set; }
        public int ReviewCount { get; set; }
    }

    public class TopBooksResponse
    {
        public List<TopBorrowedItem> TopBorrowed { get; set; } = new();
        public List<TopRatedItem> TopRated { get; set; } = new();
    }
}
