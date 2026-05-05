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

        [Required]
        public DateTime DueDate { get; set; } // Tanggal wajib kembali

        public DateTime? ReturnDate { get; set; } // Nullable, diisi saat buku dikembalikan

        [MaxLength(50)]
        public string Status { get; set; } = "Active"; // Status: Pending, Active, Returned, Overdue

        public int ExtensionCount { get; set; } = 0;

        // Navigation Properties (Relasi)
        [ForeignKey("UserId")]
        public User User { get; set; }

        [ForeignKey("BookId")]
        public Book Book { get; set; }

        public Fine? Fine { get; set; }
    }
}