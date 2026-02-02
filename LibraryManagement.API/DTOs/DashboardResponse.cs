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
}
