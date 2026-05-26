using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Library.Core.Helpers
{
    public class BookParams
    {
        public string? Search { get; set; }
        public string? SortBy { get; set; } = "title";
        public string? SortOrder { get; set; } = "asc";
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        [FromQuery(Name = "Categories")]
        public List<string> Categories { get; set; } = new List<string>();

        [FromQuery(Name = "Genres")]
        public List<string> Genres { get; set; } = new List<string>();

        public decimal? MinRating { get; set; }

        // "available" → ada stok; "borrowed" → stok habis. null = semua
        public string? Availability { get; set; }
    }
}
