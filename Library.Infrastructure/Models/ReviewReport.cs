using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Library.Infrastructure.Models
{
    public class ReviewReport
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required, MaxLength(20)]
        public string TargetType { get; set; } = string.Empty;

        [Required]
        public int TargetId { get; set; }

        [Required]
        public int ReporterUserId { get; set; }

        [Required, MaxLength(30)]
        public string Reason { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? CustomReason { get; set; }

        [Required, MaxLength(20)]
        public string Status { get; set; } = "Pending";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? ResolvedAt { get; set; }

        public int? ResolvedByUserId { get; set; }

        [ForeignKey("ReporterUserId")]
        public User Reporter { get; set; } = null!;
    }
}
