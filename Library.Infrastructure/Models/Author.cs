using System;
using System.Collections.Generic;

namespace Library.Infrastructure.Models;

public partial class Author
{
    public int Id { get; set; }

    public string Authorname { get; set; } = null!;

    public string? Nationality { get; set; }

    public string? CoverImageUrl { get; set; }

    public string? Profile { get; set; }

    public virtual ICollection<Book> Books { get; set; } = new List<Book>();
}
