using System.ComponentModel.DataAnnotations;

namespace LibraryManagement.API.DTOs
{
    public class BorrowBookRequest
    {
        [Required(ErrorMessage = "Book ID is required.")]
        public int BookId { get; set; }
    }
}