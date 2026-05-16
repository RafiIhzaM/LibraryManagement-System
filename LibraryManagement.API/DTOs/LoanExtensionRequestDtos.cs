using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagement.API.DTOs
{
    public class SubmitExtensionRequest
    {
        [Required(ErrorMessage = "Foto bukti fisik buku wajib diunggah.")]
        public IFormFile Photo { get; set; } = null!;
    }

    public class RejectExtensionRequest
    {
        [Required(ErrorMessage = "Alasan penolakan wajib diisi.")]
        [MaxLength(500)]
        public string Reason { get; set; } = string.Empty;
    }

    public class RejectLoanRequest
    {
        [Required(ErrorMessage = "Alasan penolakan wajib diisi.")]
        [MinLength(3, ErrorMessage = "Alasan penolakan minimal 3 karakter.")]
        [MaxLength(500)]
        public string Reason { get; set; } = string.Empty;
    }

    public class PostponeLoanRequest
    {
        [Range(1, 3, ErrorMessage = "Durasi penundaan harus antara 1-3 hari.")]
        public int Days { get; set; } = 1;

        [Required(ErrorMessage = "Alasan penundaan wajib diisi.")]
        [MinLength(3, ErrorMessage = "Alasan penundaan minimal 3 karakter.")]
        [MaxLength(500)]
        public string Reason { get; set; } = string.Empty;
    }

    public class ExtensionRequestResponse
    {
        public int Id { get; set; }
        public int LoanId { get; set; }
        public string PhotoUrl { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string? RejectionReason { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ReviewedAt { get; set; }

        // Loan & user info (untuk admin view)
        public string? BookTitle { get; set; }
        public string? BookCoverUrl { get; set; }
        public string? UserName { get; set; }
        public string? UserEmail { get; set; }
        public string? UserPhone { get; set; }
        public DateTime? DueDate { get; set; }
        public int? ExtensionCount { get; set; }
    }
}
