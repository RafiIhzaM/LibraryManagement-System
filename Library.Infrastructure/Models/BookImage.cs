using System;
using System.Collections.Generic;

namespace Library.Infrastructure.Models;

public partial class BookImage
{
    public int Id { get; set; }

    public int BookId { get; set; }

    public string ImageUrl { get; set; } = null!;

    public bool? IsPrimary { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual Book Book { get; set; } = null!;
}
