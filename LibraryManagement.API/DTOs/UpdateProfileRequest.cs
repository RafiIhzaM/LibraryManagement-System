using System.ComponentModel.DataAnnotations;

namespace LibraryManagement.API.DTOs
{
    public class UpdateProfileRequest
    {
        [Required]
        public string FullName { get; set; } = string.Empty;

        public string? PhoneNumber { get; set; }

        // Opsional: Untuk ganti password (bisa dikosongkan jika user hanya update profil)
        public string? CurrentPassword { get; set; }
        public string? NewPassword { get; set; }
    }
}