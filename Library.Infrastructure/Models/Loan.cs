using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Library.Infrastructure.Models // Sesuaikan namespace Anda
{
    public class Loan
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public int BookId { get; set; }

        public DateTime BorrowDate { get; set; } = DateTime.UtcNow;

        public DateTime? DueDate { get; set; } // Nullable: customer khusus (IsPrivileged) tidak punya batas waktu

        public DateTime? ReturnDate { get; set; } // Nullable, diisi saat buku dikembalikan

        [MaxLength(50)]
        public string Status { get; set; } = "Active"; // Status: Pending, Active, Returned, Overdue

        public int ExtensionCount { get; set; } = 0;

        public bool ReminderSent { get; set; } = false;

        // Postpone fields (admin can postpone a Pending loan with reason & duration)
        public DateTime? PostponedUntil { get; set; }
        [MaxLength(500)]
        public string? PostponedReason { get; set; }

        // Navigation Properties (Relasi)
        [ForeignKey("UserId")]
        public User User { get; set; }

        [ForeignKey("BookId")]
        public Book Book { get; set; }

        public Fine? Fine { get; set; }

        public ICollection<LoanExtensionRequest> ExtensionRequests { get; set; } = new List<LoanExtensionRequest>();
    }
}