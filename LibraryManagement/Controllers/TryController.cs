using Microsoft.AspNetCore.Mvc;

namespace LibraryManagement.Controllers
{
    public class TryController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }

        [HttpPost]
        public IActionResult Create([FromBody] CategoryRequest data)
        {
            // Validasi data kosong
            if (data == null || string.IsNullOrEmpty(data.Name) || string.IsNullOrEmpty(data.Slug))
            {
                return Json(new { success = false, message = "Nama dan Slug wajib diisi." });
            }

            try
            {
                // --- CONTOH LOGIKA SIMPAN KE DATABASE (RAW SQL) ---
                // Sesuaikan dengan cara koneksi Anda (Entity Framework / Dapper / Npgsql)

                /*
                using (var conn = new NpgsqlConnection("Host=...;Database=..."))
                {
                    conn.Open();
                    string sql = "INSERT INTO categories (name, slug) VALUES (@n, @s)";
                    using (var cmd = new NpgsqlCommand(sql, conn))
                    {
                        cmd.Parameters.AddWithValue("n", data.Name);
                        cmd.Parameters.AddWithValue("s", data.Slug);
                        cmd.ExecuteNonQuery();
                    }
                }
                */

                // Jika berhasil
                return Json(new { success = true, message = "Kategori " + data.Name + " berhasil disimpan." });
            }
            catch (Exception ex)
            {
                // Menangkap error, misal jika Slug duplikat (UNIQUE constraint)
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        public class CategoryRequest
        {
            public string Name { get; set; }
            public string Slug { get; set; }
        }
    }
}
