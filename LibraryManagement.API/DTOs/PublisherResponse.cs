namespace LibraryManagement.API.DTOs
{
    public class PublisherResponse
    {
        public int id { get; set; }
        public string? publishername { get; set; }
    }

    public class CreatePublisherRequest
    {
        public string? publishername { get; set; }
    }

    public class UpdatePublisherRequest
    {
        public string? publishername { get; set; }
    }
}
