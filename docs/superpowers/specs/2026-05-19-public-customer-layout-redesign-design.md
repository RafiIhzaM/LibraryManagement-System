# Design Spec — Public & Customer Layout Redesign

**Tanggal:** 2026-05-19
**Status:** Draft
**Penulis:** Rafi Ihza Maulana (collab dengan Claude)
**Scope:** Frontend (Next.js) + Backend (ASP.NET Core 8) + Database (PostgreSQL)

---

## 1. Konteks & Tujuan

Titik Pandang adalah perpustakaan **fisik** di Kemirahan, Pare, Kediri. Platform web saat ini menjadi alat sirkulasi peminjaman dan administrasi buku, dengan roadmap fitur komunitas (linimasa, member) di masa mendatang.

Tampilan publik & customer saat ini masih menggunakan template Tailwind generik. Tujuan redesign:

1. Membangun **identitas visual** yang distinctive untuk brand Titik Pandang.
2. Menggeser pesan dari *"akses katalog"* ke *"perpustakaan komunitas yang hangat & dekat."*
3. Menyiapkan fondasi design system yang dapat di-extend untuk fitur komunitas mendatang.
4. Menambahkan endpoint backend yang efisien untuk powering halaman landing yang lebih kaya data.

## 2. Out of Scope

- Admin pages (`/admin/*`) tetap menggunakan layout existing. Use case berbeda (data-heavy, utilitas internal) tidak dilayani dengan baik oleh aesthetic editorial.
- Foto asli perpustakaan untuk section "Tentang Kami" — disiapkan slot `<Image>`, foto disediakan terpisah.
- Integrasi WhatsApp gateway, fitur "Linimasa", dan fitur "Member" (roadmap masa depan, separate spec).
- Migrasi storage gambar buku ke MinIO/S3.
- Internationalization (saat ini Indonesia-only).

## 3. Design Language

### 3.1 Typography

| Peran | Font | Source |
|-------|------|--------|
| Display & heading | **Playfair Display** (400, 500, italic) | Google Fonts |
| Label & metadata | **IBM Plex Mono** (300, 400, 500) | Google Fonts |
| Body & UI | **Inter** (300, 400, 500, 600) | Google Fonts |

Loading via `next/font/google` di `app/layout.tsx` untuk auto-subset, self-host, dan zero CLS.

### 3.2 Color Tokens

Define di Tailwind config (`tailwind.config.ts`) dan CSS variables di `globals.css`:

```css
:root {
  --bg:        #0d0908;
  --bg-2:      #120d0b;
  --bg-3:      #1a1310;
  --accent:    #C89B7B;
  --accent-soft: rgba(200, 155, 123, 0.12);
  --ink:       #f5ebe0;
  --ink-2:     #a89e93;
  --ink-3:     #6b6157;
  --border:    rgba(200, 155, 123, 0.18);
  --status-available: #8fc89b;
  --status-out:       #c89b8f;
}
```

Tailwind extension:
```ts
colors: {
  bg: { DEFAULT: '#0d0908', 2: '#120d0b', 3: '#1a1310' },
  ink: { DEFAULT: '#f5ebe0', 2: '#a89e93', 3: '#6b6157' },
  accent: '#C89B7B',
}
```

### 3.3 Motif Visual

- **Concentric circles** — logo, identity mark di hero, decorative di section "Tentang Kami"
- **Dot literal** sebelum kata "titik" dengan glow accent
- **Hairline borders** (`1px solid rgba(200,155,123,0.18)`) untuk struktur grid
- **Italic terracotta** untuk emphasis frasa kunci
- **Numbered sections** (`/01`, `/02`) gaya editorial
- **Monospace** untuk label, counter, tanggal, alamat email
- **Subtle noise texture** + **radial gradient ambient** di body, mix-blend overlay

### 3.4 Spasial

- Max content width: **1240px** dengan padding horizontal 32px (desktop)
- Section padding vertical: **120px** untuk landing, **60–80px** untuk halaman inner
- Generous whitespace, asymmetric grid (2fr 1fr atau 1.5fr 1fr) untuk header sections

## 4. Arsitektur Frontend

### 4.1 Layout Components

Tiga layout terpisah di App Router:

```
app/
├── (public)/
│   └── layout.tsx         → <PublicLayout>
├── customer/
│   └── layout.tsx         → <CustomerLayout>
└── admin/
    └── layout.tsx         → (UNCHANGED)
```

**`<PublicLayout>`** komposisi:
```tsx
<html>
  <body>
    <PublicNav variant="public" />
    {children}
    <PublicFooter />
  </body>
</html>
```

**`<CustomerLayout>`** komposisi:
```tsx
<CustomerNav />  {/* extends PublicNav dengan tambahan link */}
{children}
<PublicFooter />
```

### 4.2 Komponen Reusable Baru

Lokasi: `library-frontend/components/layout/`

| Komponen | Props | Tanggung Jawab |
|----------|-------|----------------|
| `PublicNav` | `variant: 'public' \| 'customer'` | Sticky nav dengan logo, links, CTA Masuk / user menu |
| `PublicFooter` | — | Brand mark, 3 kolom (Jelajahi, Anggota, Terhubung), bottom bar |
| `BookCard` | `book: Book, size?: 'sm'\|'md'\|'lg'` | Card buku konsisten (cover + meta + rating) |
| `SectionHeader` | `num, title, italic?, sub?` | Header dengan numbered + display title editorial |
| `ConcentricCirclesMotif` | `size, opacity?` | SVG component reusable |
| `EyebrowBadge` | `children, pulse?` | Badge eyebrow dengan optional pulse animation |
| `PageBanner` | `label` | Banner kecil di atas page (e.g., `◦ /koleksi · Halaman Penjelajahan`) |

### 4.3 Daftar Halaman Terdampak

**Public layout (5 halaman):**

| Path | Status |
|------|--------|
| `/` (landing) | Redesign penuh |
| `/koleksi` | Redesign penuh (filter sidebar + grid + pagination) |
| `/koleksi/[id]` | Redesign penuh (hero split + reviews) |
| `/login` | Redesign dengan layout minimal (nav-only, no footer) |
| `/author/[id]` | Redesign dengan template serupa book detail |

**Customer layout (8 halaman):**

| Path | Status |
|------|--------|
| `/customer/dashboard` | Redesign (welcome banner + active loans + rekomendasi) |
| `/customer/koleksi` | Reuse koleksi public, dengan tombol "Pinjam" aktif |
| `/customer/koleksi/[id]` | Reuse detail public, dengan action "Pinjam" + state user |
| `/customer/buku-saya` | Redesign (table peminjaman dengan card-style) |
| `/customer/favorite` | Redesign (grid wishlist) |
| `/customer/author/[id]` | Reuse author public |
| `/customer/bantuan` | Redesign (form bantuan editorial) |
| `/customer/profile` | Redesign (form profil dengan info card) |

**Admin layout (UNCHANGED):** semua di `/admin/*`

### 4.4 Aliran Data Landing Page

```
┌─────────────┐
│  Browser    │
└──────┬──────┘
       │ GET /
       ▼
┌──────────────────┐
│ Next.js SSR      │
│ app/(public)/    │
│ page.tsx         │
└──────┬───────────┘
       │ fetch (server-side)
       ▼
┌──────────────────────────────┐
│ GET /api/public/landing      │
│ ASP.NET Core API             │
└──────┬───────────────────────┘
       │ check cache
       ▼
┌──────────────────────┐
│ IMemoryCache         │
│ key: "landing-data"  │
└──────┬───────────────┘
       │ miss → query DB
       ▼
┌──────────────────────────────┐
│ PostgreSQL                   │
│ - books (stats, highlights)  │
│ - loans (trending)           │
│ - categories                 │
└──────────────────────────────┘
```

## 5. Arsitektur Backend

### 5.1 Database Migration

Migration: `AddEditorPickFields`

```csharp
migrationBuilder.AddColumn<bool>(
    name: "is_editor_pick",
    table: "books",
    type: "boolean",
    nullable: false,
    defaultValue: false);

migrationBuilder.AddColumn<DateTime>(
    name: "editor_pick_until",
    table: "books",
    type: "timestamp without time zone",
    nullable: true);

migrationBuilder.CreateIndex(
    name: "ix_books_editor_pick",
    table: "books",
    columns: new[] { "is_editor_pick", "editor_pick_until" },
    filter: "is_editor_pick = TRUE");
```

Update `Book.cs`:
```csharp
public bool IsEditorPick { get; set; }
public DateTime? EditorPickUntil { get; set; }
```

Update `LibraryDbContext.cs` Book entity config:
```csharp
entity.Property(e => e.IsEditorPick).HasColumnName("is_editor_pick");
entity.Property(e => e.EditorPickUntil).HasColumnName("editor_pick_until");
```

### 5.2 Endpoint Baru: `/api/public/landing`

Controller baru: `LibraryManagement.API/Controllers/PublicLandingControllerAPI.cs`

```csharp
[Route("api/public/landing")]
[ApiController]
[AllowAnonymous]
public class PublicLandingControllerAPI : ControllerBase
{
    private readonly IMemoryCache _cache;
    private readonly LibraryDbContext _context;
    private readonly IConfiguration _config;
    private const string CacheKey = "landing-data";
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(10);

    [HttpGet]
    public async Task<IActionResult> GetLanding()
    {
        if (_cache.TryGetValue<LandingResponse>(CacheKey, out var cached))
            return Ok(cached);

        var sevenDaysAgo = DateTime.UtcNow.AddDays(-7);
        var now = DateTime.UtcNow;

        var totalBooks = await _context.Books.CountAsync();
        var totalCategories = await _context.Categories.CountAsync();

        var editorPick = await _context.Books
            .Where(b => b.IsEditorPick && (b.EditorPickUntil == null || b.EditorPickUntil > now))
            .Include(b => b.BookImages)
            .Include(b => b.BookAuthors).ThenInclude(ba => ba.Author)
            .OrderByDescending(b => b.Id)
            .FirstOrDefaultAsync();

        var trendingBookId = await _context.Loans
            .Where(l => new[] { "Active", "Returned", "Overdue" }.Contains(l.Status)
                        && l.BorrowDate >= sevenDaysAgo)
            .GroupBy(l => l.BookId)
            .OrderByDescending(g => g.Count())
            .Select(g => (int?)g.Key)
            .FirstOrDefaultAsync();

        var trending = trendingBookId != null
            ? await LoadBookWithDetailsAsync(trendingBookId.Value)
            : null;

        var newArrival = await _context.Books
            .Include(b => b.BookImages)
            .Include(b => b.BookAuthors).ThenInclude(ba => ba.Author)
            .OrderByDescending(b => b.CreatedAt)
            .FirstOrDefaultAsync();

        var dailyPicks = await LoadDailyPicksAsync(4);  // reuse rekomendasi logic existing

        var categories = await _context.Categories
            .Select(c => new CategoryWithCountDto
            {
                Id = c.Id,
                Name = c.Name,
                BookCount = _context.Books.Count(b => b.CategoryId == c.Id)
            })
            .ToListAsync();

        var response = new LandingResponse
        {
            Stats = new StatsDto
            {
                TotalBooks = totalBooks,
                TotalCategories = totalCategories,
                EstablishedYear = _config.GetValue<int>("LibraryInfo:EstablishedYear", 2022)
            },
            Highlights = new HighlightsDto
            {
                EditorPick = MapToCardDto(editorPick),
                Trending = MapToCardDto(trending),
                NewArrival = MapToCardDto(newArrival)
            },
            DailyPicks = dailyPicks.Select(MapToCardDto).ToList()!,
            Categories = categories
        };

        _cache.Set(CacheKey, response, CacheTtl);
        return Ok(response);
    }
}
```

**DTOs** di `LibraryManagement.API/DTOs/LandingDTOs.cs`:

```csharp
public class LandingResponse
{
    public StatsDto Stats { get; set; } = null!;
    public HighlightsDto Highlights { get; set; } = null!;
    public List<BookCardDto> DailyPicks { get; set; } = new();
    public List<CategoryWithCountDto> Categories { get; set; } = new();
}

public class StatsDto
{
    public int TotalBooks { get; set; }
    public int TotalCategories { get; set; }
    public int EstablishedYear { get; set; }
}

public class HighlightsDto
{
    public BookCardDto? EditorPick { get; set; }
    public BookCardDto? Trending { get; set; }
    public BookCardDto? NewArrival { get; set; }
}

public class BookCardDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string AuthorName { get; set; } = "";
    public int? PublicationYear { get; set; }
    public string? CoverUrl { get; set; }
    public string CategoryName { get; set; } = "";  // primary category, e.g. "Novel"
    public double? AvgRating { get; set; }
    public int ReviewCount { get; set; }
    public bool IsAvailable { get; set; }
}

public class CategoryWithCountDto
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public int BookCount { get; set; }
}
```

**Caching invalidation:** dipanggil manual saat:
- Admin tambah/edit/hapus buku (di `BooksControllerAPI`)
- Admin toggle Editor Pick
- Setiap 10 menit auto-expire (TTL)

Helper:
```csharp
private void InvalidateLandingCache() => _cache.Remove("landing-data");
```

Tambah call ke `InvalidateLandingCache()` di setiap operasi mutasi data buku.

### 5.3 Admin UI: Editor Pick

Field tambahan di edit book form (`admin/book/edit/[id]/page.tsx`):

```tsx
<div className="border-t pt-4">
  <Toggle
    label="Tandai sebagai Editor Pick"
    checked={isEditorPick}
    onChange={setIsEditorPick}
  />
  {isEditorPick && (
    <DateInput
      label="Berlaku hingga (opsional)"
      hint="Kosongkan untuk berlaku tanpa batas waktu"
      value={editorPickUntil}
      onChange={setEditorPickUntil}
    />
  )}
</div>
```

Update `BookUpdateRequest` DTO untuk include `IsEditorPick` & `EditorPickUntil`.

### 5.4 Configuration

Tambah di `appsettings.json`:
```json
{
  "LibraryInfo": {
    "Name": "Titik Pandang",
    "EstablishedYear": 2022,
    "Address": "Kemirahan, Pare, Kediri",
    "Phone": "+62 8xx xxxx xxxx",
    "Email": "titikpandang.id@gmail.com"
  }
}
```

Konsumsi via `IConfiguration` di controller untuk endpoint landing.

## 6. Data Flow per Halaman

### Landing (`/`)
- SSR: fetch `/api/public/landing` → render full page
- Tidak ada client-side state

### Koleksi (`/koleksi`)
- SSR initial: fetch `/api/books?page=1&pageSize=12&sort=newest`
- Client-side: filter & sort update URL → re-fetch via Next.js router
- Pagination: server-side pagination dengan `page` & `pageSize` query params

### Detail Buku (`/koleksi/[id]`)
- SSR: fetch `/api/books/{id}` (existing) + `/api/reviews/book/{id}?sort=newest&page=1` (existing)
- Auth header dikirim jika user logged in (untuk `canReview`)
- Reviews load infinite/paginated di client setelah initial

### Customer Pages
- Auth-gated (middleware check di Next.js)
- Same data flow as public counterparts dengan tambahan user context

## 7. Error Handling

### Backend
- **Landing endpoint fail (DB error)**: return 500 dengan generic message, log full exception. Frontend tampilkan "Sedang memuat..." atau fallback static content.
- **Empty highlights** (no editor pick / no trending / no recent): return `null` untuk slot tersebut. Frontend hide floating card slot tersebut.
- **Empty categories**: return empty array. Frontend tampilkan empty state "Kategori sedang disiapkan."

### Frontend
- **API timeout**: fallback ke static skeleton + retry button
- **Missing cover image**: pakai `<BookCoverFallback>` component dengan title sebagai initial besar serif italic
- **Empty review list**: tampilkan empty state "Jadilah yang pertama menulis ulasan." dengan CTA pinjam buku
- **Editor pick expired**: backend filter sudah handle (`editor_pick_until > now`); frontend tidak perlu logic tambahan

## 8. Testing Strategy

### Backend
- Unit test untuk `PublicLandingControllerAPI`:
  - Cache hit returns cached data tanpa hit DB
  - Cache miss query DB & populate cache
  - Editor pick filter (expired vs active)
  - Trending filter (status whitelist, 7-day window)
- Integration test: full request → response shape validation

### Frontend
- Visual regression test (manual atau Playwright snapshot) untuk:
  - Landing page hero + sections
  - Koleksi grid dengan 0, 1, 4, 8, 12 items
  - Book detail dengan 0, 1, banyak reviews
  - Mobile responsive breakpoints
- Functional:
  - Filter sidebar interaction
  - Pagination
  - Review submit / reply (already tested in existing suite)

### Manual QA
- Test di Chrome, Edge, Firefox (desktop)
- Mobile Safari & Chrome (responsive)
- Slow 3G simulation (LCP < 2.5s target untuk landing)

## 9. Phased Implementation

### Fase 1 — Foundation (estimasi 1–2 hari)
- [ ] Setup Google Fonts via `next/font`
- [ ] Update `tailwind.config.ts` dengan color tokens & font families
- [ ] Update `globals.css` dengan CSS variables, body texture overlay, base styles
- [ ] Build `PublicNav`, `PublicFooter`, `BookCard`, `SectionHeader`, `ConcentricCirclesMotif`, `EyebrowBadge`, `PageBanner`
- [ ] Smoke test komponen di Storybook atau test page

### Fase 2 — Backend & Landing (estimasi 1–2 hari)
- [ ] Migration `AddEditorPickFields` + apply
- [ ] Update `Book.cs` & DbContext
- [ ] Buat `LandingDTOs.cs`
- [ ] Buat `PublicLandingControllerAPI` + register di `Program.cs`
- [ ] Tambah cache invalidation call di `BooksControllerAPI` (Create/Update/Delete)
- [ ] Update admin book edit form untuk Editor Pick toggle
- [ ] Redesign `app/(public)/page.tsx` (landing) menggunakan data dari `/api/public/landing`
- [ ] Update `appsettings.json` dengan `LibraryInfo` config

### Fase 3 — Cascade ke halaman lain (estimasi 2–3 hari)
- [ ] `app/(public)/layout.tsx` — wrap dengan `PublicNav` + `PublicFooter`
- [ ] `app/customer/layout.tsx` — wrap dengan `CustomerNav` + `PublicFooter`
- [ ] Redesign `/koleksi` (public & customer share component)
- [ ] Redesign `/koleksi/[id]` (book detail dengan reviews integrated)
- [ ] Redesign `/login` (form-centric dengan minimal nav)
- [ ] Redesign `/author/[id]`
- [ ] Redesign customer-specific pages: dashboard, buku-saya, favorite, bantuan, profile
- [ ] Cross-browser & responsive QA

## 10. Risiko & Mitigasi

| Risiko | Mitigasi |
|--------|----------|
| Cache stale saat admin update buku | Invalidate manual di setiap mutasi + TTL 10 menit sebagai safety net |
| Foto buku tidak ada (banyak buku belum punya cover) | Component `<BookCoverFallback>` dengan title initial style |
| Font loading shift | `next/font` dengan `display: swap` + preload |
| Customer pages breaking saat layout swap | Migrasi bertahap per halaman dengan feature flag jika perlu |
| Editor pick expired tapi cache masih hold | TTL 10 menit auto-resolve; bisa juga schedule daily job invalidate |
| Mobile responsive grid 4 kolom terlalu padat | Breakpoint adjustment: 1 col mobile, 2 col tablet, 4 col desktop |

## 11. Dependencies

**New npm packages:** *(tidak ada — semua pakai existing stack)*
- `next/font/google` sudah built-in
- Tailwind & Lucide sudah ada

**New NuGet packages:** *(tidak ada)*

**Breaking changes:** Tidak ada. Layout swap bersifat aditif — admin layout tidak terpengaruh, customer & public route URL tidak berubah.

## 12. Open Questions

- ~~Apakah nav/footer dipakai shared lintas page?~~ → Resolved: ya, di public & customer layout.
- ~~Mekanisme editor pick?~~ → Resolved: boolean + expiry timestamp.
- ~~About section image?~~ → Resolved: foto asli (slot disiapkan, asset menyusul).
- Apakah perlu locale-switcher untuk persiapan bahasa Inggris masa depan? → Defer ke spec terpisah.
- Apakah perlu A/B test landing baru vs lama? → Defer; saat ini traffic kecil, full rollout cukup aman.

## 13. Referensi Visual

Mockup interaktif sudah dibuat di:
- `.superpowers/brainstorm/1022-1779190049/content/landing-full-c.html` — landing page
- `.superpowers/brainstorm/1022-1779190049/content/koleksi-detail-preview.html` — koleksi + book detail
- `.superpowers/brainstorm/1022-1779190049/content/aesthetic-direction.html` — 3 aesthetic direction comparison

Mockup berisi referensi lengkap typography, color usage, spacing, dan komposisi tiap section.

---

**Status:** Siap untuk implementation planning. Setelah spec ini diapprove, lanjut ke fase **writing-plans** untuk membuat step-by-step plan.
