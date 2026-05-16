using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace Library.Infrastructure.Models
{
    public partial class User
    {
        public int Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string PasswordHash { get; set; } = null!;
        public string Role { get; set; } = null!;
        public string Status { get; set; } = "Active";
        public bool IsPrivileged { get; set; } = false;
        public string? PhoneNumber { get; set; }
        public DateTime? CreatedAt { get; set; }
        public DateTime? PenaltyUntil { get; set; }

        [JsonIgnore]
        public ICollection<Loan> Loans { get; set; } = new List<Loan>();
    }
}
