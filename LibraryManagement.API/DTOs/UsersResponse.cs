namespace LibraryManagement.API.DTOs
{
    public class UsersResponse
    {
        // DTO untuk response data user
        public class UserResponse
        {
            public int Id { get; set; }
            public string FullName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Role { get; set; } = string.Empty;
            public DateTime? CreatedAt { get; set; }
        }

        // DTO untuk update profil (hanya field yang boleh diubah)
        public class UpdateUserRequest
        {
            public string? FullName { get; set; }
            // Email biasanya tidak sembarangan diubah, tapi kita sediakan jika diperlukan
            public string? Email { get; set; }
            public string? Role { get; set; } // Idealnya hanya Admin yang boleh ngirim ini
        }
    }
}
