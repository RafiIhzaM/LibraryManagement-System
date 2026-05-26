using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Library.Infrastructure.Models;

public partial class Book
{
    public int Id { get; set; }

    public string Title { get; set; } = null!;

    public string? Synopsis { get; set; }

    public string? Isbn { get; set; }

    public string? Edition { get; set; }

    public string? Languages { get; set; }

    public int CategoryId { get; set; }

    public int? PublisherId { get; set; }

    public DateTime? CreatedAt { get; set; }
    public int TotalStock { get; set; } = 0;
    public int AvailableStock { get; set; } = 0;
    public bool IsLocked { get; set; } = false;

    public bool IsEditorPick { get; set; } = false;
    public DateTime? EditorPickUntil { get; set; }

    public virtual ICollection<BookImage> BookImages { get; set; } = new List<BookImage>();

    public virtual Category Category { get; set; } = null!;

    public virtual Publisher? Publisher { get; set; }

    public virtual ICollection<Author> Authors { get; set; } = new List<Author>();

    public virtual ICollection<Genre> Genres { get; set; } = new List<Genre>();

    [JsonIgnore]
    public ICollection<Loan> Loans { get; set; } = new List<Loan>();

    public decimal AverageRating { get; set; } = 0;
    public int ReviewCount { get; set; } = 0;

    [JsonIgnore]
    public ICollection<Review> Reviews { get; set; } = new List<Review>();
}
