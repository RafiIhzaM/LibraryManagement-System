# Public & Customer Layout Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign public and customer-facing pages of Titik Pandang library system with a distinctive editorial-modern aesthetic, supported by an aggregated landing data endpoint and editor pick curation backend.

**Architecture:** Three-phase rollout — (1) Build foundation (design tokens + shared components), (2) Add backend infrastructure + redesign landing page, (3) Cascade design language to remaining public + customer pages. Admin pages remain untouched.

**Tech Stack:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + Lucide React; ASP.NET Core 8 + EF Core 8 + PostgreSQL; Google Fonts (Playfair Display, IBM Plex Mono, Inter).

**Spec:** `docs/superpowers/specs/2026-05-19-public-customer-layout-redesign-design.md`

**Visual References:**
- `.superpowers/brainstorm/1022-1779190049/content/landing-full-c.html`
- `.superpowers/brainstorm/1022-1779190049/content/koleksi-detail-preview.html`

---

## File Structure

**New files (frontend):**
- `LibraryManagement.Web/library-frontend/components/layout/PublicNav.tsx`
- `LibraryManagement.Web/library-frontend/components/layout/PublicFooter.tsx`
- `LibraryManagement.Web/library-frontend/components/layout/CustomerNav.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/BookCard.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/SectionHeader.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/ConcentricCirclesMotif.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/EyebrowBadge.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/PageBanner.tsx`
- `LibraryManagement.Web/library-frontend/components/ui/BookCoverFallback.tsx`
- `LibraryManagement.Web/library-frontend/services/landing.ts`
- `LibraryManagement.Web/library-frontend/types/landing.ts`

**Modified files (frontend):**
- `LibraryManagement.Web/library-frontend/app/layout.tsx` — Google Fonts setup
- `LibraryManagement.Web/library-frontend/app/globals.css` — CSS variables + body texture
- `LibraryManagement.Web/library-frontend/tailwind.config.ts` — color tokens + fonts
- `LibraryManagement.Web/library-frontend/app/(public)/layout.tsx` — wrap with new nav/footer
- `LibraryManagement.Web/library-frontend/app/(public)/page.tsx` — redesign landing
- `LibraryManagement.Web/library-frontend/app/(public)/koleksi/page.tsx`
- `LibraryManagement.Web/library-frontend/app/(public)/koleksi/[id]/page.tsx`
- `LibraryManagement.Web/library-frontend/app/(public)/login/page.tsx`
- `LibraryManagement.Web/library-frontend/app/(public)/author/[id]/page.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/layout.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/dashboard/page.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/buku-saya/page.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/favorite/page.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/bantuan/page.tsx`
- `LibraryManagement.Web/library-frontend/app/customer/profile/page.tsx`
- `LibraryManagement.Web/library-frontend/app/admin/book/edit/[id]/page.tsx` — add Editor Pick toggle

**New files (backend):**
- `Library.Infrastructure/Migrations/[timestamp]_AddEditorPickFields.cs`
- `LibraryManagement.API/DTOs/LandingDTOs.cs`
- `LibraryManagement.API/Controllers/PublicLandingControllerAPI.cs`

**Modified files (backend):**
- `Library.Infrastructure/Models/Book.cs` — add `IsEditorPick`, `EditorPickUntil`
- `Library.Infrastructure/Models/LibraryDbContext.cs` — config new columns + index
- `LibraryManagement.API/Controllers/BooksControllerAPI.cs` — cache invalidation + editor pick in update DTO
- `LibraryManagement.API/appsettings.json` — `LibraryInfo` section

**Verification approach:** This codebase has no automated test suite. Verification is done via (a) backend: `curl`/Postman against running API, (b) frontend: dev server + manual browser check. Backend can optionally have xUnit tests added in Task 13 (skip if user prefers manual).

---

# Phase 1 — Foundation

### Task 1: Configure Google Fonts in root layout

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/layout.tsx`

- [ ] **Step 1: Read current layout file**

Run: read `LibraryManagement.Web/library-frontend/app/layout.tsx`. Note: existing fonts (e.g., `Geist`) may be configured — keep them OR replace based on what's there.

- [ ] **Step 2: Add font imports**

Replace top of file:

```tsx
import { Playfair_Display, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});
```

- [ ] **Step 3: Apply to body className**

Update the `<html>` and `<body>` tags:

```tsx
<html lang="id" className={`${playfair.variable} ${mono.variable} ${inter.variable}`}>
  <body className="font-sans antialiased bg-bg text-ink">
    {children}
  </body>
</html>
```

- [ ] **Step 4: Verify in browser**

Run: `cd LibraryManagement.Web/library-frontend && npm run dev`
Open: http://localhost:3000
Expected: page loads without font errors in console; in DevTools → Network, see Playfair Display, IBM Plex Mono, Inter being fetched.

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/layout.tsx
git commit -m "feat(ui): wire up Playfair Display, IBM Plex Mono, Inter via next/font"
```

---

### Task 2: Add color & font tokens to Tailwind config

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/tailwind.config.ts` (or `tailwind.config.js`)

- [ ] **Step 1: Read current tailwind config**

- [ ] **Step 2: Extend theme**

Add inside `theme.extend`:

```ts
extend: {
  colors: {
    bg: {
      DEFAULT: '#0d0908',
      2: '#120d0b',
      3: '#1a1310',
    },
    ink: {
      DEFAULT: '#f5ebe0',
      2: '#a89e93',
      3: '#6b6157',
    },
    accent: {
      DEFAULT: '#C89B7B',
      soft: 'rgba(200, 155, 123, 0.12)',
    },
    border: {
      hairline: 'rgba(200, 155, 123, 0.18)',
    },
    status: {
      available: '#8fc89b',
      out: '#c89b8f',
    },
  },
  fontFamily: {
    sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
    serif: ['var(--font-playfair)', 'Georgia', 'serif'],
    mono: ['var(--font-mono)', 'Consolas', 'monospace'],
  },
  letterSpacing: {
    tightest: '-0.04em',
  },
}
```

- [ ] **Step 3: Verify Tailwind picks up tokens**

Create a temporary test in any existing page: `<div className="bg-bg text-accent font-serif">test</div>` — should render dark background + terracotta text + serif font.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/tailwind.config.ts
git commit -m "feat(ui): add Titik Pandang color tokens and font families to Tailwind"
```

---

### Task 3: Update globals.css with CSS variables and texture overlay

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/globals.css`

- [ ] **Step 1: Read current globals.css**

- [ ] **Step 2: Replace or augment with**

Keep existing Tailwind directives, then append:

```css
@layer base {
  :root {
    --bg: #0d0908;
    --bg-2: #120d0b;
    --bg-3: #1a1310;
    --accent: #C89B7B;
    --accent-soft: rgba(200, 155, 123, 0.12);
    --ink: #f5ebe0;
    --ink-2: #a89e93;
    --ink-3: #6b6157;
    --border-hairline: rgba(200, 155, 123, 0.18);
  }

  html, body {
    background: var(--bg);
    color: var(--ink);
  }

  /* Ambient light glow */
  body::before {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    background-image:
      radial-gradient(circle at 80% 0%, var(--accent-soft), transparent 40%),
      radial-gradient(circle at 0% 80%, rgba(200, 155, 123, 0.06), transparent 50%);
  }

  /* Subtle noise texture */
  body::after {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    opacity: 0.5;
    mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.8 0 0 0 0 0.6 0 0 0 0 0.5 0 0 0 0.06 0'/></filter><rect width='200' height='200' filter='url(%23n)'/></svg>");
  }

  /* Ensure all content sits above ambient layers */
  main, nav, footer { position: relative; z-index: 2; }
}

@layer utilities {
  .text-shadow-glow {
    text-shadow: 0 0 14px rgba(200, 155, 123, 0.6);
  }
  .bg-mockup-cover {
    background: linear-gradient(135deg, #2a1f1a, #1a1310);
  }
}
```

- [ ] **Step 3: Verify in browser**

Refresh dev server. Expected: page has dark base, subtle warm glow in top-right and bottom-left corners, faint noise texture overlay.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/globals.css
git commit -m "feat(ui): add CSS variables and ambient texture overlays to globals"
```

---

### Task 4: Build ConcentricCirclesMotif component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/ConcentricCirclesMotif.tsx`

- [ ] **Step 1: Write component**

```tsx
interface Props {
  size?: number;
  className?: string;
  variant?: 'logo' | 'decorative' | 'identity';
}

export default function ConcentricCirclesMotif({
  size = 480,
  className = '',
  variant = 'decorative',
}: Props) {
  const rings = variant === 'logo'
    ? [{ r: 13, o: 0.4 }, { r: 9, o: 0.6 }, { r: 5, o: 0.8 }]
    : variant === 'identity'
    ? [{ r: 118, o: 0.4 }, { r: 90, o: 0.5 }, { r: 60, o: 0.6 }, { r: 30, o: 0.7 }]
    : [{ r: 230, o: 0.4 }, { r: 180, o: 0.4 }, { r: 130, o: 0.4 }, { r: 80, o: 0.4 }, { r: 40, o: 0.4 }];

  const viewBox = variant === 'logo' ? '0 0 28 28' : variant === 'identity' ? '0 0 240 240' : '0 0 480 480';
  const cx = variant === 'logo' ? 14 : variant === 'identity' ? 120 : 240;
  const cy = cx;
  const dotR = variant === 'logo' ? 2 : variant === 'identity' ? 8 : 6;

  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      aria-hidden="true"
    >
      {rings.map((ring, i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={ring.r}
          fill="none"
          stroke="#C89B7B"
          strokeWidth={variant === 'logo' ? 0.5 : 0.6}
          opacity={ring.o}
        />
      ))}
      {variant === 'identity' && (
        <>
          <line x1={cx} y1={0} x2={cx} y2={cy * 2} stroke="#C89B7B" strokeWidth={0.3} opacity={0.3} />
          <line x1={0} y1={cy} x2={cx * 2} y2={cy} stroke="#C89B7B" strokeWidth={0.3} opacity={0.3} />
        </>
      )}
      <circle cx={cx} cy={cy} r={dotR} fill="#C89B7B" />
    </svg>
  );
}
```

- [ ] **Step 2: Smoke test**

Temporarily import & render in any page:
```tsx
<ConcentricCirclesMotif variant="logo" size={28} />
<ConcentricCirclesMotif variant="decorative" size={400} />
```
Expected: three rendered SVGs with terracotta concentric circles.

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/ConcentricCirclesMotif.tsx
git commit -m "feat(ui): add ConcentricCirclesMotif component with 3 variants"
```

---

### Task 5: Build EyebrowBadge component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/EyebrowBadge.tsx`

- [ ] **Step 1: Write component**

```tsx
interface Props {
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}

export default function EyebrowBadge({ children, pulse = false, className = '' }: Props) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 border border-border-hairline rounded-full font-mono text-[10px] tracking-[2.5px] text-accent uppercase ${className}`}
    >
      {pulse && (
        <span
          className="w-1.5 h-1.5 bg-accent rounded-full"
          style={{ boxShadow: '0 0 12px #C89B7B', animation: 'pulse 2s ease-in-out infinite' }}
        />
      )}
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Add keyframes to globals.css**

Append to `@layer base`:

```css
@keyframes pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}
```

- [ ] **Step 3: Smoke test**

```tsx
<EyebrowBadge pulse>Perpustakaan Kemirahan · Pare, Kediri</EyebrowBadge>
```

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/EyebrowBadge.tsx LibraryManagement.Web/library-frontend/app/globals.css
git commit -m "feat(ui): add EyebrowBadge component with optional pulse"
```

---

### Task 6: Build SectionHeader component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/SectionHeader.tsx`

- [ ] **Step 1: Write component**

```tsx
import React from 'react';

interface Props {
  num: string;             // e.g. "/ 02"
  title: React.ReactNode;  // can include <em> for italic accent
  sub?: string;
  className?: string;
}

export default function SectionHeader({ num, title, sub, className = '' }: Props) {
  return (
    <div className={`grid grid-cols-[auto_1fr] gap-x-14 gap-y-2 items-end mb-16 ${className}`}>
      <div className="font-mono text-xs text-accent tracking-[3px]">{num}</div>
      <h2 className="font-serif text-5xl leading-[1.05] font-medium tracking-tight max-w-[700px]">
        {title}
      </h2>
      {sub && (
        <div className="col-start-2 text-ink-2 text-base mt-2">{sub}</div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Smoke test**

```tsx
<SectionHeader
  num="/ 02"
  title={<>Telusuri rak demi rak, <em>satu kategori demi kategori.</em></>}
/>
```

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/SectionHeader.tsx
git commit -m "feat(ui): add SectionHeader with numbered editorial style"
```

---

### Task 7: Build PageBanner component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/PageBanner.tsx`

- [ ] **Step 1: Write component**

```tsx
interface Props {
  label: string;
}

export default function PageBanner({ label }: Props) {
  return (
    <div
      className="relative py-7 px-8 border-b border-border-hairline z-[5]"
      style={{ background: 'rgba(200,155,123,0.04)' }}
    >
      <div className="max-w-[1240px] mx-auto">
        <span className="font-mono text-[10px] tracking-[3px] text-accent uppercase">
          ◦ {label}
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/PageBanner.tsx
git commit -m "feat(ui): add PageBanner component"
```

---

### Task 8: Build BookCoverFallback component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/BookCoverFallback.tsx`

- [ ] **Step 1: Write component**

```tsx
interface Props {
  title: string;
  className?: string;
}

export default function BookCoverFallback({ title, className = '' }: Props) {
  const firstWord = title.split(' ')[0];
  return (
    <div className={`bg-mockup-cover w-full h-full flex items-center justify-center ${className}`}>
      <span className="font-serif italic text-ink-3 text-2xl opacity-50 text-center px-4">
        {firstWord}
      </span>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/BookCoverFallback.tsx
git commit -m "feat(ui): add BookCoverFallback for books without images"
```

---

### Task 9: Create types for landing data

**Files:**
- Create: `LibraryManagement.Web/library-frontend/types/landing.ts`

- [ ] **Step 1: Write types**

```ts
export interface BookCardData {
  id: number;
  title: string;
  authorName: string;
  publicationYear?: number;
  coverUrl?: string;
  categoryName: string;
  avgRating?: number;
  reviewCount: number;
  isAvailable: boolean;
}

export interface LandingStats {
  totalBooks: number;
  totalCategories: number;
  establishedYear: number;
}

export interface LandingHighlights {
  editorPick: BookCardData | null;
  trending: BookCardData | null;
  newArrival: BookCardData | null;
}

export interface LandingCategory {
  id: number;
  name: string;
  bookCount: number;
}

export interface LandingResponse {
  stats: LandingStats;
  highlights: LandingHighlights;
  dailyPicks: BookCardData[];
  categories: LandingCategory[];
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/types/landing.ts
git commit -m "feat(types): add LandingResponse and related types"
```

---

### Task 10: Build BookCard component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/ui/BookCard.tsx`

- [ ] **Step 1: Write component**

```tsx
import Image from 'next/image';
import Link from 'next/link';
import BookCoverFallback from './BookCoverFallback';
import type { BookCardData } from '@/types/landing';

interface Props {
  book: BookCardData;
  href?: string;          // defaults to /koleksi/[id]
  badge?: string;         // e.g., "Pilihan", "Baru"
  showStatus?: boolean;
  className?: string;
}

export default function BookCard({ book, href, badge, showStatus = false, className = '' }: Props) {
  const linkHref = href ?? `/koleksi/${book.id}`;
  const rating = book.avgRating ?? 0;
  const stars = '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));

  return (
    <Link href={linkHref} className={`group block ${className}`}>
      <div className="relative aspect-[2/3] border border-border-hairline bg-bg-3 overflow-hidden transition-colors duration-300 group-hover:border-accent">
        {book.coverUrl ? (
          <Image
            src={book.coverUrl}
            alt={book.title}
            fill
            sizes="(min-width: 768px) 25vw, 50vw"
            className="object-cover"
          />
        ) : (
          <BookCoverFallback title={book.title} />
        )}
        {badge && (
          <span className="absolute top-2.5 left-2.5 px-2 py-1 bg-bg/85 backdrop-blur-sm font-mono text-[8px] tracking-[1.5px] text-accent uppercase">
            {badge}
          </span>
        )}
        {showStatus && (
          <span
            className={`absolute bottom-2.5 right-2.5 px-2 py-1 bg-bg/85 backdrop-blur-sm font-mono text-[8px] tracking-[1.5px] uppercase ${
              book.isAvailable ? 'text-status-available' : 'text-status-out'
            }`}
          >
            {book.isAvailable ? 'Tersedia' : 'Dipinjam'}
          </span>
        )}
      </div>
      <div className="mt-3.5">
        <div className="font-mono text-[9px] tracking-[1.5px] text-accent uppercase mb-1.5">
          {book.categoryName}
        </div>
        <div className="font-serif text-base leading-tight text-ink font-medium mb-1">
          {book.title}
        </div>
        <div className="text-[11.5px] text-ink-3">{book.authorName}</div>
        {book.avgRating !== undefined && book.reviewCount > 0 && (
          <div className="mt-2.5 flex justify-between items-center">
            <span className="text-[10px] text-accent tracking-[1px]">{stars}</span>
            <span className="font-mono text-[10px] text-ink-3">
              {book.avgRating?.toFixed(1)} · {book.reviewCount}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
```

- [ ] **Step 2: Smoke test**

Render with sample data:
```tsx
<BookCard book={{ id: 1, title: 'Bumi Manusia', authorName: 'Pramoedya Ananta Toer', categoryName: 'Novel', avgRating: 4.9, reviewCount: 87, isAvailable: true }} badge="Pilihan" showStatus />
```

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/ui/BookCard.tsx
git commit -m "feat(ui): add BookCard component with badge and status overlay"
```

---

### Task 11: Build PublicNav component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/layout/PublicNav.tsx`

- [ ] **Step 1: Write component**

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ConcentricCirclesMotif from '../ui/ConcentricCirclesMotif';

interface Props {
  variant?: 'public' | 'customer';
  rightSlot?: React.ReactNode;
}

const PUBLIC_LINKS = [
  { href: '/', label: 'Beranda' },
  { href: '/#tentang', label: 'Tentang' },
  { href: '/koleksi', label: 'Koleksi' },
  { href: '/#kunjungi', label: 'Kunjungi' },
];

const CUSTOMER_LINKS = [
  { href: '/customer/dashboard', label: 'Dashboard' },
  { href: '/customer/koleksi', label: 'Koleksi' },
  { href: '/customer/buku-saya', label: 'Buku Saya' },
  { href: '/customer/favorite', label: 'Favorit' },
];

export default function PublicNav({ variant = 'public', rightSlot }: Props) {
  const pathname = usePathname();
  const links = variant === 'customer' ? CUSTOMER_LINKS : PUBLIC_LINKS;

  return (
    <nav className="sticky top-0 z-[100] backdrop-blur-xl border-b border-border-hairline py-4" style={{ background: 'rgba(13,9,8,0.7)' }}>
      <div className="max-w-[1240px] mx-auto px-8 flex items-center justify-between">
        <Link href={variant === 'customer' ? '/customer/dashboard' : '/'} className="flex items-center gap-3 group">
          <ConcentricCirclesMotif variant="logo" size={26} />
          <span className="font-serif text-[19px] font-medium tracking-[-0.3px]">
            Titik <em className="italic text-accent font-normal not-italic" style={{ fontStyle: 'italic' }}>Pandang</em>
          </span>
        </Link>

        <div className="hidden md:flex gap-8 items-center">
          {links.map((l) => {
            const active = pathname === l.href || (l.href !== '/' && pathname?.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-[13px] tracking-[0.3px] transition-colors ${active ? 'text-accent' : 'text-ink-2 hover:text-ink'}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        {rightSlot ?? (
          <Link
            href="/login"
            className="px-5 py-2 bg-transparent border border-accent text-accent font-mono text-[11px] tracking-[2px] uppercase hover:bg-accent hover:text-bg transition-colors"
          >
            Masuk
          </Link>
        )}
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/layout/PublicNav.tsx
git commit -m "feat(layout): add PublicNav with public and customer variants"
```

---

### Task 12: Build PublicFooter component

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/layout/PublicFooter.tsx`

- [ ] **Step 1: Write component**

```tsx
import Link from 'next/link';

const FOOTER_COLS = [
  {
    heading: 'Jelajahi',
    links: [
      { href: '/', label: 'Beranda' },
      { href: '/koleksi', label: 'Koleksi' },
      { href: '/#tentang', label: 'Tentang Kami' },
    ],
  },
  {
    heading: 'Anggota',
    links: [
      { href: '/login', label: 'Masuk' },
      { href: '/login?mode=register', label: 'Daftar' },
      { href: '/customer/buku-saya', label: 'Riwayat' },
    ],
  },
  {
    heading: 'Terhubung',
    links: [
      { href: '#', label: 'Instagram' },
      { href: '#', label: 'WhatsApp' },
      { href: '#', label: 'Lokasi (Maps)' },
    ],
  },
];

export default function PublicFooter() {
  return (
    <footer className="border-t border-border-hairline pt-16 pb-10 px-8 mt-24 relative z-[2]">
      <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr] gap-12 mb-14">
        <div>
          <h3 className="font-serif text-[26px] font-medium mb-3">
            Titik <em className="text-accent">Pandang</em>
          </h3>
          <p className="text-[13px] text-ink-3 leading-relaxed max-w-[280px]">
            Perpustakaan komunitas di Kemirahan, Pare, Kediri. Sejak 2022.
          </p>
        </div>
        {FOOTER_COLS.map((col) => (
          <div key={col.heading}>
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4">
              {col.heading}
            </h5>
            {col.links.map((l) => (
              <Link key={l.label} href={l.href} className="block text-ink-2 text-[13px] py-1 hover:text-accent transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="max-w-[1240px] mx-auto pt-7 border-t border-border-hairline flex justify-between font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase">
        <span>© 2026 Titik Pandang · Kemirahan, Pare, Kediri</span>
        <span>v1.0</span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/layout/PublicFooter.tsx
git commit -m "feat(layout): add PublicFooter with brand mark and 3 link columns"
```

---

### Task 13: Build CustomerNav (extends PublicNav)

**Files:**
- Create: `LibraryManagement.Web/library-frontend/components/layout/CustomerNav.tsx`

- [ ] **Step 1: Write component**

```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import PublicNav from './PublicNav';
import { getUserFromToken } from '@/lib/auth';

export default function CustomerNav() {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const u = getUserFromToken();
    setUserName(u?.fullName ?? null);
  }, []);

  return (
    <PublicNav
      variant="customer"
      rightSlot={
        <div className="flex items-center gap-4">
          {userName && (
            <span className="font-mono text-[11px] tracking-[1.5px] text-ink-3 uppercase hidden md:inline">
              Hai, <span className="text-accent font-serif italic normal-case text-[13px]">{userName.split(' ')[0]}</span>
            </span>
          )}
          <Link
            href="/customer/profile"
            className="px-4 py-2 bg-transparent border border-border-hairline text-ink-2 font-mono text-[11px] tracking-[2px] uppercase hover:border-accent hover:text-accent transition-colors"
          >
            Profil
          </Link>
        </div>
      }
    />
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/components/layout/CustomerNav.tsx
git commit -m "feat(layout): add CustomerNav with user greeting and profile shortcut"
```

---

# Phase 2 — Backend & Landing Page

### Task 14: Add IsEditorPick and EditorPickUntil to Book model

**Files:**
- Modify: `Library.Infrastructure/Models/Book.cs`

- [ ] **Step 1: Read current Book.cs**

- [ ] **Step 2: Add properties**

Add inside the `Book` class:

```csharp
public bool IsEditorPick { get; set; }
public DateTime? EditorPickUntil { get; set; }
```

- [ ] **Step 3: Commit**

```bash
git add Library.Infrastructure/Models/Book.cs
git commit -m "feat(db): add IsEditorPick and EditorPickUntil to Book entity"
```

---

### Task 15: Configure new columns in LibraryDbContext

**Files:**
- Modify: `Library.Infrastructure/Models/LibraryDbContext.cs`

- [ ] **Step 1: Find Book entity configuration block** in `OnModelCreating`.

- [ ] **Step 2: Add property configs**

Inside `modelBuilder.Entity<Book>(entity => { ... })`, add:

```csharp
entity.Property(e => e.IsEditorPick)
    .HasColumnName("is_editor_pick")
    .HasDefaultValue(false);
entity.Property(e => e.EditorPickUntil)
    .HasColumnName("editor_pick_until");

entity.HasIndex(e => new { e.IsEditorPick, e.EditorPickUntil })
    .HasDatabaseName("ix_books_editor_pick")
    .HasFilter("is_editor_pick = TRUE");
```

- [ ] **Step 3: Commit**

```bash
git add Library.Infrastructure/Models/LibraryDbContext.cs
git commit -m "feat(db): configure editor_pick columns and partial index"
```

---

### Task 16: Generate EF Core migration

**Files:**
- Create: `Library.Infrastructure/Migrations/[timestamp]_AddEditorPickFields.cs` (auto-generated)

- [ ] **Step 1: Run migration generator**

```powershell
dotnet ef migrations add AddEditorPickFields --project Library.Infrastructure --startup-project LibraryManagement.API
```

- [ ] **Step 2: Inspect generated migration**

Open the new file under `Library.Infrastructure/Migrations/`. Expected to contain `AddColumn` for both `is_editor_pick` (bool, default false) and `editor_pick_until` (timestamp, nullable), plus the partial index.

- [ ] **Step 3: Apply migration locally**

```powershell
dotnet ef database update --project Library.Infrastructure --startup-project LibraryManagement.API
```

Expected: command succeeds, columns added.

- [ ] **Step 4: Verify in psql or DB tool**

Run query: `SELECT column_name FROM information_schema.columns WHERE table_name = 'books';`
Expected: includes `is_editor_pick` and `editor_pick_until`.

- [ ] **Step 5: Commit**

```bash
git add Library.Infrastructure/Migrations/
git commit -m "feat(db): migration AddEditorPickFields"
```

---

### Task 17: Add LibraryInfo configuration

**Files:**
- Modify: `LibraryManagement.API/appsettings.json`

- [ ] **Step 1: Add config section**

Add at the root of the JSON object:

```json
"LibraryInfo": {
  "Name": "Titik Pandang",
  "EstablishedYear": 2022,
  "Address": "Kemirahan, Pare, Kediri",
  "Phone": "+62 8xx xxxx xxxx",
  "Email": "titikpandang.id@gmail.com"
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.API/appsettings.json
git commit -m "feat(config): add LibraryInfo settings section"
```

---

### Task 18: Create Landing DTOs

**Files:**
- Create: `LibraryManagement.API/DTOs/LandingDTOs.cs`

- [ ] **Step 1: Write file**

```csharp
namespace LibraryManagement.API.DTOs;

public class LandingResponse
{
    public LandingStats Stats { get; set; } = new();
    public LandingHighlights Highlights { get; set; } = new();
    public List<BookCardDto> DailyPicks { get; set; } = new();
    public List<CategoryWithCountDto> Categories { get; set; } = new();
}

public class LandingStats
{
    public int TotalBooks { get; set; }
    public int TotalCategories { get; set; }
    public int EstablishedYear { get; set; }
}

public class LandingHighlights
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
    public string CategoryName { get; set; } = "";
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

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.API/DTOs/LandingDTOs.cs
git commit -m "feat(api): add LandingResponse and supporting DTOs"
```

---

### Task 19: Implement PublicLandingControllerAPI

**Files:**
- Create: `LibraryManagement.API/Controllers/PublicLandingControllerAPI.cs`

- [ ] **Step 1: Inspect existing patterns**

Read `LibraryManagement.API/Controllers/BooksControllerAPI.cs` quickly to understand how the project pulls book data with images/authors/categories — match those patterns.

- [ ] **Step 2: Write controller**

```csharp
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace LibraryManagement.API.Controllers;

[Route("api/public/landing")]
[ApiController]
[AllowAnonymous]
public class PublicLandingControllerAPI : ControllerBase
{
    private readonly LibraryDbContext _context;
    private readonly IMemoryCache _cache;
    private readonly IConfiguration _config;
    private readonly ILogger<PublicLandingControllerAPI> _logger;

    private const string CacheKey = "landing-data";
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(10);

    public PublicLandingControllerAPI(
        LibraryDbContext context,
        IMemoryCache cache,
        IConfiguration config,
        ILogger<PublicLandingControllerAPI> logger)
    {
        _context = context;
        _cache = cache;
        _config = config;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetLanding()
    {
        try
        {
            if (_cache.TryGetValue<LandingResponse>(CacheKey, out var cached) && cached != null)
                return Ok(cached);

            var response = await BuildResponseAsync();
            _cache.Set(CacheKey, response, CacheTtl);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to build landing data");
            return StatusCode(500, new { message = "Gagal memuat data halaman." });
        }
    }

    private async Task<LandingResponse> BuildResponseAsync()
    {
        var now = DateTime.UtcNow;
        var sevenDaysAgo = now.AddDays(-7);

        // Stats
        var totalBooks = await _context.Books.CountAsync();
        var totalCategories = await _context.Categories.CountAsync();
        var establishedYear = _config.GetValue<int>("LibraryInfo:EstablishedYear", 2022);

        // Editor pick: explicit flag + not expired
        var editorPick = await _context.Books
            .Where(b => b.IsEditorPick && (b.EditorPickUntil == null || b.EditorPickUntil > now))
            .OrderByDescending(b => b.Id)
            .FirstOrDefaultAsync();

        // Trending: most borrowed book in last 7 days (approved statuses only)
        var approvedStatuses = new[] { "Active", "Returned", "Overdue" };
        var trendingBookId = await _context.Loans
            .Where(l => approvedStatuses.Contains(l.Status) && l.BorrowDate >= sevenDaysAgo)
            .GroupBy(l => l.BookId)
            .OrderByDescending(g => g.Count())
            .Select(g => (int?)g.Key)
            .FirstOrDefaultAsync();

        Book? trending = null;
        if (trendingBookId.HasValue)
        {
            trending = await _context.Books.FirstOrDefaultAsync(b => b.Id == trendingBookId.Value);
        }

        // New arrival: latest by creation
        var newArrival = await _context.Books
            .OrderByDescending(b => b.Id)
            .FirstOrDefaultAsync();

        // Daily picks (simple: random 4 books, deterministic per day)
        var seed = DateTime.UtcNow.Date.GetHashCode();
        var allBookIds = await _context.Books.Select(b => b.Id).ToListAsync();
        var dailyIds = allBookIds
            .OrderBy(id => HashCombine(id, seed))
            .Take(4)
            .ToList();
        var dailyPicks = await _context.Books
            .Where(b => dailyIds.Contains(b.Id))
            .ToListAsync();

        // Categories with book counts
        var categoryCounts = await _context.Books
            .GroupBy(b => b.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CategoryId ?? 0, x => x.Count);

        var categories = await _context.Categories
            .Select(c => new CategoryWithCountDto
            {
                Id = c.Id,
                Name = c.Name,
                BookCount = categoryCounts.ContainsKey(c.Id) ? categoryCounts[c.Id] : 0
            })
            .ToListAsync();

        return new LandingResponse
        {
            Stats = new LandingStats
            {
                TotalBooks = totalBooks,
                TotalCategories = totalCategories,
                EstablishedYear = establishedYear
            },
            Highlights = new LandingHighlights
            {
                EditorPick = await MapToCardAsync(editorPick),
                Trending = await MapToCardAsync(trending),
                NewArrival = await MapToCardAsync(newArrival)
            },
            DailyPicks = await MapManyToCardsAsync(dailyPicks),
            Categories = categories
        };
    }

    private async Task<BookCardDto?> MapToCardAsync(Book? book)
    {
        if (book == null) return null;
        var list = await MapManyToCardsAsync(new[] { book });
        return list.FirstOrDefault();
    }

    private async Task<List<BookCardDto>> MapManyToCardsAsync(IEnumerable<Book> books)
    {
        var bookIds = books.Select(b => b.Id).ToList();
        if (bookIds.Count == 0) return new List<BookCardDto>();

        var primaryCovers = await _context.BookImages
            .Where(bi => bookIds.Contains(bi.BookId) && bi.IsPrimary)
            .ToDictionaryAsync(bi => bi.BookId, bi => bi.ImageUrl);

        var firstAuthors = await _context.Set<Library.Infrastructure.Models.BookAuthor>()
            .Where(ba => bookIds.Contains(ba.BookId))
            .Include(ba => ba.Author)
            .GroupBy(ba => ba.BookId)
            .Select(g => new { BookId = g.Key, AuthorName = g.First().Author!.Authorname })
            .ToDictionaryAsync(x => x.BookId, x => x.AuthorName);

        var categoryNames = await _context.Categories
            .ToDictionaryAsync(c => c.Id, c => c.Name);

        var ratings = await _context.Reviews
            .Where(r => bookIds.Contains(r.BookId) && !r.IsDeleted)
            .GroupBy(r => r.BookId)
            .Select(g => new { BookId = g.Key, Avg = g.Average(r => (double)r.Rating), Cnt = g.Count() })
            .ToDictionaryAsync(x => x.BookId, x => new { x.Avg, x.Cnt });

        return books.Select(b => new BookCardDto
        {
            Id = b.Id,
            Title = b.Title,
            AuthorName = firstAuthors.GetValueOrDefault(b.Id, "Anonim"),
            PublicationYear = b.PublicationYear,
            CoverUrl = primaryCovers.GetValueOrDefault(b.Id),
            CategoryName = b.CategoryId.HasValue && categoryNames.ContainsKey(b.CategoryId.Value)
                ? categoryNames[b.CategoryId.Value]
                : "Umum",
            AvgRating = ratings.ContainsKey(b.Id) ? ratings[b.Id].Avg : null,
            ReviewCount = ratings.ContainsKey(b.Id) ? ratings[b.Id].Cnt : 0,
            IsAvailable = b.AvailableStock > 0,
        }).ToList();
    }

    private static int HashCombine(int a, int b) => unchecked(a * 31 + b);

    public static void InvalidateCache(IMemoryCache cache) => cache.Remove(CacheKey);
}
```

**Notes for the engineer:**
- If your `Book` entity uses different property names (e.g., `CategoryId`, `PublicationYear`, `AvailableStock`, `BookImages`, `BookAuthors`), adjust accordingly. Cross-check against `Library.Infrastructure/Models/Book.cs` first.
- If `BookAuthor` join entity doesn't exist or is named differently (e.g., it might be a navigation property `Book.BookAuthors`), adjust the author lookup query.
- If `Review.IsDeleted` doesn't exist as a column yet, remove the filter (it's part of an earlier feature).

- [ ] **Step 3: Build to verify**

```powershell
dotnet build LibraryManagement.API
```
Expected: succeeds. Fix any type mismatches against actual entity names.

- [ ] **Step 4: Smoke test endpoint**

Start API. Run:
```powershell
curl http://localhost:5000/api/public/landing
```
Expected: 200 OK with JSON shape matching `LandingResponse`.

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.API/Controllers/PublicLandingControllerAPI.cs
git commit -m "feat(api): add GET /api/public/landing with 10min memory cache"
```

---

### Task 20: Add cache invalidation in BooksControllerAPI

**Files:**
- Modify: `LibraryManagement.API/Controllers/BooksControllerAPI.cs`

- [ ] **Step 1: Read current BooksControllerAPI**

Identify the constructor and find Create/Update/Delete actions.

- [ ] **Step 2: Inject IMemoryCache**

Add `IMemoryCache _cache` field, inject via constructor (alongside existing dependencies).

```csharp
private readonly IMemoryCache _cache;

public BooksControllerAPI(
    IBookRepo bookRepo,
    /* ...existing... */,
    IMemoryCache cache)
{
    /* ...existing... */
    _cache = cache;
}
```

- [ ] **Step 3: Invalidate cache after mutations**

After each successful Create / Update / Delete book action, add:

```csharp
PublicLandingControllerAPI.InvalidateCache(_cache);
```

- [ ] **Step 4: Build & smoke test**

Build the API, hit `/api/public/landing` to populate cache, then create/edit a book via admin endpoint, then re-hit `/api/public/landing` — totals should reflect the change immediately.

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.API/Controllers/BooksControllerAPI.cs
git commit -m "feat(api): invalidate landing cache on book CRUD operations"
```

---

### Task 21: Add Editor Pick fields to book update DTOs

**Files:**
- Modify: existing DTO file for book update (likely `LibraryManagement.API/DTOs/BookDTOs.cs` or similar — search by `class.*BookUpdate` or `BookUpdateRequest`)

- [ ] **Step 1: Locate the DTO**

```powershell
# Find the relevant DTO file
```

- [ ] **Step 2: Add fields to update request**

```csharp
public bool IsEditorPick { get; set; }
public DateTime? EditorPickUntil { get; set; }
```

- [ ] **Step 3: Map in BooksControllerAPI update action**

Inside the `Update` action where the entity is updated from DTO:

```csharp
book.IsEditorPick = request.IsEditorPick;
book.EditorPickUntil = request.EditorPickUntil;
```

- [ ] **Step 4: Add to response DTOs if needed**

If `BookResponse` exists and is returned from GET, also include both fields.

- [ ] **Step 5: Build & smoke test**

Use Postman/curl to PUT a book with `"isEditorPick": true, "editorPickUntil": "2026-06-01T00:00:00"`. Then GET `/api/public/landing` — `highlights.editorPick` should be that book.

- [ ] **Step 6: Commit**

```bash
git add LibraryManagement.API/DTOs/ LibraryManagement.API/Controllers/BooksControllerAPI.cs
git commit -m "feat(api): expose IsEditorPick and EditorPickUntil in book update DTO"
```

---

### Task 22: Add Editor Pick toggle to admin book edit form

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/admin/book/edit/[id]/page.tsx`

- [ ] **Step 1: Read current edit form structure**

- [ ] **Step 2: Add state hooks**

```tsx
const [isEditorPick, setIsEditorPick] = useState(false);
const [editorPickUntil, setEditorPickUntil] = useState<string>('');
```

- [ ] **Step 3: Hydrate from fetched book**

In the existing `useEffect` that fetches book data, add:

```tsx
setIsEditorPick(data.isEditorPick ?? false);
setEditorPickUntil(data.editorPickUntil ? data.editorPickUntil.slice(0, 10) : '');
```

- [ ] **Step 4: Add UI block before submit button**

```tsx
<div className="border-t pt-4 mt-4">
  <label className="flex items-center gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={isEditorPick}
      onChange={(e) => setIsEditorPick(e.target.checked)}
      className="w-4 h-4"
    />
    <span className="font-medium">Tandai sebagai Editor Pick</span>
  </label>
  {isEditorPick && (
    <div className="mt-3 ml-7">
      <label className="block text-sm text-gray-600 mb-1">Berlaku hingga (opsional)</label>
      <input
        type="date"
        value={editorPickUntil}
        onChange={(e) => setEditorPickUntil(e.target.value)}
        className="border rounded px-3 py-2"
      />
      <p className="text-xs text-gray-500 mt-1">Kosongkan untuk berlaku tanpa batas waktu.</p>
    </div>
  )}
</div>
```

- [ ] **Step 5: Include in submit payload**

In the `handleSubmit` (or equivalent) function, include:

```tsx
isEditorPick,
editorPickUntil: editorPickUntil || null,
```

- [ ] **Step 6: Test in browser**

Open admin book edit, toggle editor pick + set a date, save, refresh — should persist. Then `/api/public/landing` returns that book as `editorPick`.

- [ ] **Step 7: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/admin/book/edit/[id]/page.tsx
git commit -m "feat(admin): editor pick toggle with optional expiry date"
```

---

### Task 23: Create landing service helper

**Files:**
- Create: `LibraryManagement.Web/library-frontend/services/landing.ts`

- [ ] **Step 1: Write service**

```ts
import type { LandingResponse } from '@/types/landing';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export async function getLandingData(): Promise<LandingResponse | null> {
  try {
    const res = await fetch(`${API_URL}/api/public/landing`, {
      next: { revalidate: 600 }, // 10 min ISR
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('Failed to fetch landing data', err);
    return null;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/services/landing.ts
git commit -m "feat(services): add getLandingData helper with ISR"
```

---

### Task 24: Create public layout wrapper

**Files:**
- Modify or create: `LibraryManagement.Web/library-frontend/app/(public)/layout.tsx`

- [ ] **Step 1: Check if file exists**

If not, create it. If exists, replace its contents.

- [ ] **Step 2: Write layout**

```tsx
import PublicNav from '@/components/layout/PublicNav';
import PublicFooter from '@/components/layout/PublicFooter';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicNav variant="public" />
      <main className="min-h-[80vh]">{children}</main>
      <PublicFooter />
    </>
  );
}
```

- [ ] **Step 3: Verify in browser**

Visit `/` — should have new nav + footer wrapping landing page.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/layout.tsx
git commit -m "feat(layout): wrap public pages with PublicNav and PublicFooter"
```

---

### Task 25: Redesign landing page

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/(public)/page.tsx`

- [ ] **Step 1: Replace entire file**

```tsx
import Link from 'next/link';
import { getLandingData } from '@/services/landing';
import ConcentricCirclesMotif from '@/components/ui/ConcentricCirclesMotif';
import EyebrowBadge from '@/components/ui/EyebrowBadge';
import SectionHeader from '@/components/ui/SectionHeader';
import BookCard from '@/components/ui/BookCard';

export default async function LandingPage() {
  const data = await getLandingData();
  const stats = data?.stats ?? { totalBooks: 0, totalCategories: 0, establishedYear: 2022 };
  const highlights = data?.highlights ?? { editorPick: null, trending: null, newArrival: null };
  const dailyPicks = data?.dailyPicks ?? [];
  const categories = data?.categories ?? [];

  return (
    <>
      {/* HERO */}
      <section className="relative grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-16 items-center max-w-[1240px] mx-auto px-8 py-20 md:min-h-[92vh]">
        <div className="relative z-[2]">
          <EyebrowBadge pulse>Perpustakaan Kemirahan · Pare, Kediri</EyebrowBadge>
          <h1 className="mt-9 font-serif text-5xl md:text-7xl font-medium leading-[0.98] tracking-tightest mb-6">
            Mulai dari satu<br />
            <span className="relative inline-block before:content-[''] before:absolute before:-left-4 before:top-1/2 before:-translate-y-1/2 before:w-1.5 before:h-1.5 before:bg-accent before:rounded-full" style={{ }}>
              <span className="text-shadow-glow">titik</span>
            </span>,
            <br />
            <em className="italic text-accent font-normal">temukan sejuta wawasan.</em>
          </h1>
          <p className="text-base md:text-lg leading-relaxed text-ink-2 max-w-[480px] mb-10">
            Sebuah ruang baca tempat halaman-halaman buku bertemu para pencari ilmu. Di sini, setiap kunjungan adalah perjalanan kecil menuju wawasan yang lebih luas.
          </p>
          <div className="flex gap-4 items-center">
            <Link href="/koleksi" className="px-8 py-4 bg-accent text-bg font-mono text-[11px] tracking-[2.5px] uppercase font-medium hover:bg-ink transition-colors">
              Jelajahi koleksi
            </Link>
            <Link href="#tentang" className="font-mono text-[11px] tracking-[2.5px] uppercase text-ink-2 hover:text-accent inline-flex items-center gap-2 py-4">
              Tentang kami →
            </Link>
          </div>
          <div className="flex gap-12 mt-16 pt-8 border-t border-border-hairline">
            <div>
              <div className="font-serif text-3xl md:text-4xl font-medium tracking-tight">
                {stats.totalBooks.toLocaleString('id-ID')}<em className="text-accent not-italic font-normal" style={{ fontStyle: 'italic' }}>+</em>
              </div>
              <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-1.5">Judul Buku</div>
            </div>
            <div>
              <div className="font-serif text-3xl md:text-4xl font-medium tracking-tight">{stats.totalCategories}</div>
              <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-1.5">Kategori</div>
            </div>
            <div>
              <div className="font-serif text-3xl md:text-4xl font-medium tracking-tight">
                Sejak <em className="italic text-accent font-normal">'{String(stats.establishedYear).slice(-2)}</em>
              </div>
              <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-1.5">Beroperasi</div>
            </div>
          </div>
        </div>

        <div className="relative h-[500px] hidden md:flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center">
            <ConcentricCirclesMotif variant="decorative" size={480} />
          </div>
          {highlights.editorPick && (
            <FloatingCard
              meta="Edisi Pekan Ini"
              title={highlights.editorPick.title}
              author={highlights.editorPick.authorName}
              year={highlights.editorPick.publicationYear}
              className="top-[60px] -left-5"
            />
          )}
          {highlights.trending && (
            <FloatingCard
              meta="Trending"
              title={highlights.trending.title}
              author={highlights.trending.authorName}
              year={highlights.trending.publicationYear}
              className="bottom-20 right-0"
            />
          )}
          {highlights.newArrival && (
            <FloatingCard
              meta="Baru Tiba"
              title={highlights.newArrival.title}
              author={highlights.newArrival.authorName}
              year={highlights.newArrival.publicationYear}
              className="top-1/2 right-[30%] -translate-y-1/2"
            />
          )}
        </div>
      </section>

      {/* ABOUT */}
      <section id="tentang" className="max-w-[1240px] mx-auto px-8 py-24 scroll-mt-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
          <div className="relative h-[540px] border border-border-hairline bg-bg-3 overflow-hidden">
            <div className="absolute inset-5 border border-accent opacity-30 pointer-events-none"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <ConcentricCirclesMotif variant="identity" size={240} />
            </div>
            <div className="absolute bottom-10 left-10 font-mono text-[10px] tracking-[2px] text-ink-3 uppercase">
              Fig. 01 — Titik Pandang Identity Mark
            </div>
          </div>
          <div>
            <h3 className="font-serif italic text-[13px] text-accent mb-4.5 font-normal tracking-[0.5px]">— Tentang Kami</h3>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight font-medium tracking-tight mb-7">
              Rumah bagi para <em className="italic text-accent font-normal">pencari ilmu,</em> inspirasi, dan imajinasi.
            </h2>
            <p className="text-base leading-[1.75] text-ink-2 mb-5">
              Titik Pandang lahir di tahun {stats.establishedYear} di Kemirahan, Pare, dari sebuah keyakinan sederhana: bahwa setiap orang berhak punya tempat untuk bertemu buku tanpa hambatan.
            </p>
            <p className="text-base leading-[1.75] text-ink-2">
              Kami bukan sekadar tempat membaca. Kami adalah ruang bagi siapa pun yang sedang mencari titik awal untuk wawasannya — sebuah perpustakaan komunitas yang tenang, hangat, dan terus tumbuh bersama pembacanya.
            </p>
          </div>
        </div>
      </section>

      {/* KOLEKSI categories grid */}
      <section className="max-w-[1240px] mx-auto px-8 py-24">
        <SectionHeader
          num="/ 02"
          title={<>Telusuri rak demi rak, <em className="italic text-accent font-normal">satu kategori demi kategori.</em></>}
        />
        <div className="grid grid-cols-2 md:grid-cols-4 border-t border-l border-border-hairline">
          {categories.slice(0, 8).map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/koleksi?category=${cat.id}`}
              className="relative p-6 md:p-8 border-r border-b border-border-hairline aspect-square flex flex-col justify-between hover:bg-accent-soft transition-colors group"
            >
              <span className="font-mono text-[11px] text-ink-3 tracking-[1.5px] group-hover:text-accent">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="absolute top-6 right-6 text-ink-3 group-hover:text-accent transition-all group-hover:translate-x-1 group-hover:-translate-y-1">↗</span>
              <div>
                <h4 className="font-serif text-xl md:text-2xl leading-tight font-medium">{cat.name}</h4>
                <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase mt-2">{cat.bookCount} judul</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* DAILY PICKS */}
      {dailyPicks.length > 0 && (
        <section className="px-8 py-24" style={{ background: 'linear-gradient(to bottom, transparent, rgba(200,155,123,0.03))' }}>
          <div className="max-w-[1240px] mx-auto">
            <SectionHeader
              num="/ 03"
              title={<>Pilihan hari ini, <em className="italic text-accent font-normal">dikurasi untukmu.</em></>}
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
              {dailyPicks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* KUNJUNGI */}
      <section id="kunjungi" className="max-w-[1240px] mx-auto px-8 py-24 scroll-mt-20">
        <SectionHeader
          num="/ 04"
          title={<>Sebuah tempat fisik. <em className="italic text-accent font-normal">Datang dan rasakan ruangnya.</em></>}
        />
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] gap-20 items-start">
          <div>
            <p className="text-base leading-[1.7] text-ink-2 mb-9 max-w-[460px]">
              Buku-buku kami nyata, bukan file. Datang ke Kemirahan dan pinjam yang kamu suka — sistem ini hanya membantu kamu tahu mana yang tersedia sebelum perjalanan.
            </p>
            <div className="p-7 border border-border-hairline" style={{ background: 'rgba(200,155,123,0.03)' }}>
              <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-3">Alamat</div>
              <div className="font-serif text-xl leading-snug text-ink font-medium">
                Desa <em className="italic text-accent font-normal">Kemirahan</em>,<br />
                Kec. Pare, Kab. <em className="italic text-accent font-normal">Kediri</em>
              </div>
            </div>
          </div>
          <InfoGrid />
        </div>
      </section>
    </>
  );
}

function FloatingCard({ meta, title, author, year, className }: { meta: string; title: string; author: string; year?: number; className?: string }) {
  return (
    <div
      className={`absolute backdrop-blur-xl border border-border-hairline px-5 py-4 font-mono text-[11px] leading-relaxed text-ink-2 max-w-[240px] ${className}`}
      style={{ background: 'linear-gradient(135deg, rgba(26,19,16,0.95), rgba(13,9,8,0.95))' }}
    >
      <span className="block text-accent text-[9px] tracking-[2px] uppercase mb-2">{meta}</span>
      <div className="font-serif text-[15px] italic text-ink mb-1">{title}</div>
      <div>{author}{year ? ` · ${year}` : ''}</div>
    </div>
  );
}

function InfoGrid() {
  const cells = [
    { icon: '◷', heading: 'Jam Operasional', body: 'Senin – Jumat', sub: '09.00 – 20.00 WIB' },
    { icon: '◷', heading: 'Akhir Pekan', body: 'Sabtu – Minggu', sub: '10.00 – 17.00 WIB' },
    { icon: '✉', heading: 'Kontak', body: 'titikpandang.id', sub: '@gmail.com' },
    { icon: '☎', heading: 'WhatsApp', body: '+62 8xx xxxx xxxx', sub: 'Respons cepat untuk reservasi' },
  ];
  return (
    <div className="grid grid-cols-2 border border-border-hairline">
      {cells.map((c, i) => (
        <div key={i} className={`p-7 ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b' : ''} border-border-hairline`}>
          <div className="text-accent text-base font-mono mb-3.5">{c.icon}</div>
          <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mb-2.5">{c.heading}</div>
          <div className="font-serif text-base text-ink leading-snug">
            {c.body}
            <span className="block text-xs text-ink-3 font-sans mt-1">{c.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
```

**Notes for the engineer:**
- This is a big swap. Save current `page.tsx` as `page.tsx.bak` if you want a fallback, or rely on git.
- After paste, fix any TS errors that depend on existing components you've removed (e.g., the original used `FeaturedBooks`, `ScrollOnMount`, `HeroCTAButton` — those may not be needed anymore).

- [ ] **Step 2: Run dev server**

```powershell
cd LibraryManagement.Web/library-frontend
npm run dev
```

Open http://localhost:3000

Expected: new landing page with all sections — hero with concentric circles + floating cards, about, koleksi grid, daily picks (if API returns data), kunjungi.

- [ ] **Step 3: Verify mobile responsive**

Resize browser to ~375px width. Expected: hero collapses to single column, floating cards hidden, koleksi grid → 2 cols.

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/page.tsx
git commit -m "feat(landing): redesign landing page with Titik Pandang aesthetic"
```

---

# Phase 3 — Cascade to Remaining Pages

### Task 26: Redesign /koleksi page

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/(public)/koleksi/page.tsx`

- [ ] **Step 1: Read existing page** to understand current filter & data-fetching logic. Preserve API call structure; replace only layout.

- [ ] **Step 2: Replace layout**

Use this structure (adapt to existing state hooks):

```tsx
'use client';
import { useEffect, useState } from 'react';
import PageBanner from '@/components/ui/PageBanner';
import BookCard from '@/components/ui/BookCard';
// ... existing imports

export default function KoleksiPage() {
  // ... keep existing state (books, filters, etc.)
  // Render:
  return (
    <>
      <PageBanner label="/koleksi · Halaman Penjelajahan" />
      <div className="max-w-[1240px] mx-auto px-8 py-16">
        <div className="font-mono text-[11px] tracking-[2px] text-ink-3 uppercase mb-6">
          Beranda / <span className="text-accent">Koleksi</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-16 items-end mb-14 pb-8 border-b border-border-hairline">
          <div>
            <h1 className="font-serif text-5xl md:text-6xl leading-[0.98] font-medium tracking-tightest mb-4">
              Seluruh <em className="italic text-accent font-normal">rak,</em><br />dalam satu pandangan.
            </h1>
            <p className="text-[15px] text-ink-2 leading-relaxed max-w-[520px]">
              Telusuri {totalBooks} judul yang kami kurasi dari berbagai genre. Pinjam buku fisiknya dengan reservasi online — kami akan menyiapkan di rak khusus saat kamu datang.
            </p>
          </div>
          <div className="font-mono text-[11px] tracking-[1.5px] text-ink-2">
            <span className="block font-serif text-4xl md:text-5xl text-ink font-medium tracking-tight leading-none mb-2">
              {totalBooks.toLocaleString('id-ID')}<em className="italic text-accent font-normal">+</em>
            </span>
            Judul tersedia
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-14">
          <aside className="md:sticky md:top-24 md:self-start">
            <FilterSidebar /* existing filter props */ />
          </aside>
          <main>
            <div className="flex justify-between items-center mb-8 pb-4 border-b border-border-hairline">
              <div className="font-mono text-[11px] tracking-[1.5px] text-ink-3">
                Menampilkan <em className="italic text-accent font-serif">{showingFrom}–{showingTo}</em> dari <em className="italic text-accent font-serif">{totalBooks}</em> judul
              </div>
              <SortPills /* existing sort props */ />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8">
              {books.map((book) => (
                <BookCard key={book.id} book={mapBookToCardData(book)} showStatus />
              ))}
            </div>
            <Pagination /* existing pagination props */ />
          </main>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 3: Build filter sidebar component inline** (reuse existing logic, restyle):

```tsx
function FilterSidebar({ categories, activeCategory, onCategoryChange, ... }: Props) {
  return (
    <div>
      <div className="flex items-center gap-2.5 px-4 py-3 border border-border-hairline mb-8" style={{ background: 'rgba(200,155,123,0.03)' }}>
        <span className="text-accent font-mono">⌕</span>
        <input
          placeholder="Cari judul, penulis..."
          className="bg-transparent border-none text-ink text-[13px] outline-none w-full placeholder:text-ink-3"
        />
      </div>
      <div className="mb-9">
        <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4.5 pb-2 border-b border-border-hairline">Kategori</h5>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onCategoryChange(cat.id)}
            className={`flex justify-between items-center w-full py-2 text-[13px] transition-colors ${activeCategory === cat.id ? 'text-accent' : 'text-ink-2 hover:text-ink'}`}
          >
            <span>{cat.name}</span>
            <span className="font-mono text-[10px] text-ink-3">{cat.count}</span>
          </button>
        ))}
      </div>
      {/* ...similar for availability and rating filters */}
    </div>
  );
}
```

- [ ] **Step 4: Run dev server & verify**

Visit `/koleksi`. Expected: editorial header, filter sidebar with hairline borders, grid 4 cols with new BookCard.

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/koleksi/page.tsx
git commit -m "feat(koleksi): redesign catalog browse page with new aesthetic"
```

---

### Task 27: Redesign book detail page (/koleksi/[id])

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/(public)/koleksi/[id]/page.tsx`
- Likely modify: `LibraryManagement.Web/library-frontend/components/BookDetailTemplate.tsx`

- [ ] **Step 1: Read current files**

- [ ] **Step 2: Replace template structure**

Refer to mockup at `.superpowers/brainstorm/1022-1779190049/content/koleksi-detail-preview.html` lines after `<!-- BOOK DETAIL -->`. Implement these blocks in `BookDetailTemplate.tsx`:

1. **PageBanner** with label `/koleksi/{id} · Detail Buku`
2. **Breadcrumb** `Beranda / Koleksi / <span class="text-accent">{title}</span>`
3. **Hero grid** `380px_1fr`: sticky cover left + info right
4. **Title**: `<h1 className="font-serif text-5xl md:text-6xl tracking-tightest"><span>...</span> <em className="italic text-accent font-normal">...</em></h1>` — split title into two parts if possible
5. **Author line**: `oleh <strong>{authorName}</strong> · {year}`
6. **Ratings row**: big rating number + stars + stat cells (stok, total peminjaman, halaman)
7. **Synopsis with dropcap**: use `::first-letter` CSS
8. **Action row**: 3 buttons (Pinjam primary, Favorit secondary, Bagikan ghost)
9. **Info grid 2×3** with hairline borders: ISBN, Penerbit, Halaman, Bahasa, Stok Total, Lokasi Rak
10. **Reviews section** (preserve existing `<ReviewCard>` usage — only restyle container)

**Key CSS classes to apply** for review section:

```tsx
<div className="pt-18">
  <div className="flex justify-between items-end mb-10 pb-4 border-b border-border-hairline">
    <h2 className="font-serif text-4xl font-medium tracking-tight">Ulasan <em className="italic text-accent font-normal">Pembaca</em></h2>
    <span className="font-mono text-[11px] tracking-[1.5px] text-ink-3">{totalReviews} ulasan · {avgRating} rata-rata</span>
  </div>
  {/* existing review sort pills + ReviewCard list */}
</div>
```

- [ ] **Step 3: Update `<ReviewCard>` component**

Restyle to match new aesthetic. Container becomes `border border-border-hairline p-7 mb-4 bg-[rgba(13,9,8,0.4)]`. Avatar `bg-mockup-cover rounded-full text-accent font-serif italic`. Action row icons styled with font-mono tracking.

- [ ] **Step 4: Verify in browser**

Visit `/koleksi/1` (or any existing book id). Expected: new hero layout with editorial title, dropcap synopsis, reviews section with new styling.

- [ ] **Step 5: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/koleksi/\[id\]/page.tsx LibraryManagement.Web/library-frontend/components/BookDetailTemplate.tsx LibraryManagement.Web/library-frontend/components/ReviewCard.tsx
git commit -m "feat(detail): redesign book detail page and review cards"
```

---

### Task 28: Redesign /login page

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/(public)/login/page.tsx`

- [ ] **Step 1: Wrap content in minimal layout**

This page has tab state (login/register/forgot). Preserve all existing form logic & OTP flow. Replace only the visual shell:

```tsx
<div className="min-h-screen flex flex-col">
  {/* Minimal nav: only logo (no links) */}
  <header className="py-6 px-8 border-b border-border-hairline">
    <div className="max-w-[1240px] mx-auto flex items-center justify-between">
      <Link href="/" className="flex items-center gap-3">
        <ConcentricCirclesMotif variant="logo" size={26} />
        <span className="font-serif text-[19px] font-medium">
          Titik <em className="italic text-accent">Pandang</em>
        </span>
      </Link>
      <Link href="/" className="font-mono text-[11px] tracking-[2px] text-ink-3 hover:text-accent uppercase">← Kembali</Link>
    </div>
  </header>

  <main className="flex-1 grid grid-cols-1 md:grid-cols-2">
    {/* LEFT: visual panel */}
    <div className="hidden md:flex relative items-center justify-center bg-bg-2 border-r border-border-hairline overflow-hidden p-16">
      <ConcentricCirclesMotif variant="decorative" size={500} className="opacity-60" />
      <div className="absolute bottom-12 left-12 right-12">
        <div className="font-serif text-3xl leading-tight font-medium">
          Mulai dari satu titik,<br />
          <em className="italic text-accent font-normal">temukan sejuta wawasan.</em>
        </div>
        <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-4">
          Perpustakaan Kemirahan, Pare
        </div>
      </div>
    </div>

    {/* RIGHT: form */}
    <div className="flex items-center justify-center px-8 py-16">
      <div className="w-full max-w-[420px]">
        {/* existing form JSX restyled with new tokens — see steps 2 & 3 */}
      </div>
    </div>
  </main>
</div>
```

- [ ] **Step 2: Restyle existing form inputs**

Replace input class names throughout to:
```tsx
className="w-full px-4 py-3.5 bg-transparent border border-border-hairline text-ink placeholder:text-ink-3 focus:border-accent outline-none font-sans text-sm"
```

Buttons (primary):
```tsx
className="w-full py-4 bg-accent text-bg font-mono text-[11px] tracking-[2.5px] uppercase font-medium hover:bg-ink transition-colors"
```

Labels:
```tsx
className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mb-2"
```

Tab toggles (Masuk / Daftar):
```tsx
className={`flex-1 py-3 font-mono text-[11px] tracking-[2px] uppercase ${active ? 'text-accent border-b border-accent' : 'text-ink-3 border-b border-border-hairline'}`}
```

- [ ] **Step 3: Test all flows**

Manually test:
- Login with existing account
- Register → OTP → countdown (preserve existing functionality)
- Forgot password → OTP → reset

- [ ] **Step 4: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/login/page.tsx
git commit -m "feat(login): redesign login with split panel and minimal nav"
```

---

### Task 29: Redesign /author/[id] page

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/(public)/author/[id]/page.tsx`

- [ ] **Step 1: Read existing page**

- [ ] **Step 2: Replace layout**

Structure:
```tsx
<PageBanner label={`/author/${id} · Profil Penulis`} />
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-16 mb-20">
    {/* author cover/portrait */}
    <div className="aspect-square bg-mockup-cover border border-border-hairline">
      {author.coverImageUrl && <Image src={author.coverImageUrl} alt={author.name} fill className="object-cover" />}
    </div>
    <div>
      <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4">Penulis</div>
      <h1 className="font-serif text-5xl md:text-6xl leading-tight font-medium tracking-tightest mb-6">{author.name}</h1>
      <div className="font-serif italic text-lg text-ink-2 mb-8">{author.nationality} · {author.bookCount} karya di Titik Pandang</div>
      <p className="text-[15px] leading-[1.75] text-ink-2 max-w-[640px]">{author.profile}</p>
    </div>
  </div>

  <SectionHeader num="/ Karya" title={<>Buku-buku oleh <em className="italic text-accent font-normal">{author.name}</em></>} />
  <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
    {author.books.map((b) => <BookCard key={b.id} book={mapToCardData(b)} />)}
  </div>
</div>
```

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/\(public\)/author/\[id\]/page.tsx
git commit -m "feat(author): redesign author profile page"
```

---

### Task 30: Create customer layout

**Files:**
- Modify or create: `LibraryManagement.Web/library-frontend/app/customer/layout.tsx`

- [ ] **Step 1: Write layout**

```tsx
import CustomerNav from '@/components/layout/CustomerNav';
import PublicFooter from '@/components/layout/PublicFooter';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CustomerNav />
      <main className="min-h-[80vh]">{children}</main>
      <PublicFooter />
    </>
  );
}
```

- [ ] **Step 2: Verify by visiting any /customer/* route**

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/layout.tsx
git commit -m "feat(layout): wrap customer pages with CustomerNav and PublicFooter"
```

---

### Task 31: Redesign /customer/dashboard

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/dashboard/page.tsx`

- [ ] **Step 1: Replace structure**

```tsx
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="mb-14 pb-8 border-b border-border-hairline">
    <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4">Beranda Anggota</div>
    <h1 className="font-serif text-5xl leading-tight font-medium tracking-tightest">
      Selamat datang kembali,<br /><em className="italic text-accent font-normal">{userName}.</em>
    </h1>
  </div>

  <SectionHeader num="/ 01" title={<>Pinjaman <em className="italic text-accent font-normal">aktif.</em></>} />
  {/* existing active loans rendered as cards: */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20">
    {activeLoans.map((loan) => <LoanCard key={loan.id} loan={loan} />)}
  </div>

  <SectionHeader num="/ 02" title={<>Rekomendasi <em className="italic text-accent font-normal">untukmu.</em></>} />
  <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
    {recommendations.map((b) => <BookCard key={b.id} book={b} />)}
  </div>
</div>
```

- [ ] **Step 2: Create inline `<LoanCard>` component**

```tsx
function LoanCard({ loan }: { loan: Loan }) {
  return (
    <div className="border border-border-hairline p-6 bg-[rgba(13,9,8,0.4)]">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-2">{loan.status}</div>
          <h3 className="font-serif text-xl leading-tight font-medium">{loan.bookTitle}</h3>
        </div>
        <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 text-right">
          Jatuh tempo<br /><span className="text-ink font-serif text-base not-italic">{formatDate(loan.dueDate)}</span>
        </div>
      </div>
      <div className="pt-4 border-t border-border-hairline flex gap-3">
        <Link href={`/customer/koleksi/${loan.bookId}`} className="font-mono text-[10px] tracking-[1.5px] text-ink-2 hover:text-accent uppercase">Detail buku</Link>
        {loan.canExtend && <button className="font-mono text-[10px] tracking-[1.5px] text-accent uppercase">Perpanjang</button>}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/dashboard/page.tsx
git commit -m "feat(dashboard): redesign customer dashboard with editorial sections"
```

---

### Task 32: Redesign /customer/buku-saya

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/buku-saya/page.tsx`

- [ ] **Step 1: Replace structure with same pattern as dashboard**

Preserve existing loan list logic. Replace layout shell:

```tsx
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="font-mono text-[11px] tracking-[2px] text-ink-3 uppercase mb-6">
    Dashboard / <span className="text-accent">Buku Saya</span>
  </div>
  <h1 className="font-serif text-5xl leading-tight font-medium tracking-tightest mb-3">
    Riwayat <em className="italic text-accent font-normal">peminjaman.</em>
  </h1>
  <p className="text-ink-2 max-w-[480px] mb-12">Semua peminjaman, mulai dari yang sedang aktif hingga sudah dikembalikan.</p>

  {/* Tab pills for status filter */}
  <div className="flex gap-1 mb-8 border-b border-border-hairline pb-0">
    {['Semua', 'Aktif', 'Pending', 'Selesai', 'Ditolak'].map((status) => (
      <button
        key={status}
        onClick={() => setActiveTab(status)}
        className={`px-5 py-3 font-mono text-[11px] tracking-[1.5px] uppercase ${activeTab === status ? 'text-accent border-b border-accent' : 'text-ink-2'}`}
      >
        {status}
      </button>
    ))}
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {filteredLoans.map((loan) => <LoanCard key={loan.id} loan={loan} />)}
  </div>
</div>
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/buku-saya/page.tsx
git commit -m "feat(buku-saya): redesign loan history page with tabbed filter"
```

---

### Task 33: Redesign /customer/favorite

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/favorite/page.tsx`

- [ ] **Step 1: Replace layout**

```tsx
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="font-mono text-[11px] tracking-[2px] text-ink-3 uppercase mb-6">
    Dashboard / <span className="text-accent">Favorit</span>
  </div>
  <h1 className="font-serif text-5xl leading-tight font-medium tracking-tightest mb-3">
    Buku <em className="italic text-accent font-normal">favoritmu.</em>
  </h1>
  <p className="text-ink-2 max-w-[480px] mb-12">{favorites.length} judul yang kamu tandai untuk dibaca nanti.</p>

  {favorites.length === 0 ? (
    <div className="text-center py-24 border border-border-hairline">
      <p className="font-serif italic text-2xl text-ink-3 mb-3">Belum ada buku favorit.</p>
      <Link href="/customer/koleksi" className="font-mono text-[11px] tracking-[2px] text-accent uppercase">Jelajahi koleksi →</Link>
    </div>
  ) : (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
      {favorites.map((b) => <BookCard key={b.id} book={b} href={`/customer/koleksi/${b.id}`} />)}
    </div>
  )}
</div>
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/favorite/page.tsx
git commit -m "feat(favorite): redesign favorites page with empty state"
```

---

### Task 34: Redesign /customer/bantuan

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/bantuan/page.tsx`

- [ ] **Step 1: Replace layout, preserve existing ticket logic**

```tsx
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr] gap-16">
    <aside>
      <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-4">Bantuan</div>
      <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight mb-6">
        Ada yang bisa kami <em className="italic text-accent font-normal">bantu?</em>
      </h1>
      <p className="text-[15px] leading-[1.7] text-ink-2 mb-8">
        Kirim pertanyaan, masukan, atau keluhan. Tim Titik Pandang biasanya menjawab dalam 1×24 jam.
      </p>
      <div className="p-6 border border-border-hairline" style={{ background: 'rgba(200,155,123,0.03)' }}>
        <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-2.5">Atau hubungi langsung</div>
        <div className="font-serif text-base text-ink mb-1">WhatsApp <em className="italic text-accent">+62 8xx xxxx</em></div>
        <div className="font-serif text-base text-ink">Email <em className="italic text-accent">titikpandang.id@gmail.com</em></div>
      </div>
    </aside>
    <main>
      {/* existing ticket form + history, restyled with new input/button classes from Task 28 */}
    </main>
  </div>
</div>
```

- [ ] **Step 2: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/bantuan/page.tsx
git commit -m "feat(bantuan): redesign help page with split layout"
```

---

### Task 35: Redesign /customer/profile

**Files:**
- Modify: `LibraryManagement.Web/library-frontend/app/customer/profile/page.tsx`

- [ ] **Step 1: Replace layout**

```tsx
<div className="max-w-[1240px] mx-auto px-8 py-16">
  <div className="font-mono text-[11px] tracking-[2px] text-ink-3 uppercase mb-6">
    Dashboard / <span className="text-accent">Profil</span>
  </div>
  <h1 className="font-serif text-5xl leading-tight font-medium tracking-tightest mb-12">
    Profil <em className="italic text-accent font-normal">akun.</em>
  </h1>

  <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-16">
    <aside>
      <div className="aspect-square bg-mockup-cover border border-border-hairline flex items-center justify-center mb-6">
        <span className="font-serif italic text-7xl text-accent opacity-60">{userName?.[0]}</span>
      </div>
      <div className="font-serif text-xl text-ink mb-1">{userName}</div>
      <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase">{userRole}</div>
    </aside>
    <main>
      {/* existing profile edit form restyled */}
    </main>
  </div>
</div>
```

- [ ] **Step 2: Restyle form inputs** (same pattern as Task 28)

- [ ] **Step 3: Commit**

```bash
git add LibraryManagement.Web/library-frontend/app/customer/profile/page.tsx
git commit -m "feat(profile): redesign customer profile page"
```

---

### Task 36: Cross-page QA & responsive verification

**Files:** N/A (manual testing)

- [ ] **Step 1: Run full dev environment**

```powershell
# Terminal 1 — API
dotnet run --project LibraryManagement.API

# Terminal 2 — Frontend
cd LibraryManagement.Web/library-frontend && npm run dev
```

- [ ] **Step 2: Desktop walkthrough (1440px)**

Visit & verify each page renders correctly with new aesthetic:
- [ ] `/`
- [ ] `/koleksi`
- [ ] `/koleksi/1` (or any valid book id)
- [ ] `/login` (test login + register tabs)
- [ ] `/author/1`
- [ ] `/customer/dashboard`
- [ ] `/customer/koleksi`
- [ ] `/customer/buku-saya`
- [ ] `/customer/favorite`
- [ ] `/customer/bantuan`
- [ ] `/customer/profile`

- [ ] **Step 3: Mobile walkthrough (375px)**

Resize browser. Verify each page is usable (no horizontal scroll, text readable, buttons tappable).

- [ ] **Step 4: Admin sanity check**

Visit `/admin` — confirm admin layout is **unchanged** from before.

- [ ] **Step 5: Editor pick end-to-end**

- Admin: `/admin/book/edit/{id}` → toggle editor pick + date → save.
- Public: `/` → "Edisi Pekan Ini" floating card should display that book within 10 min (or immediately if you trigger cache invalidate via book CRUD).

- [ ] **Step 6: Performance check**

In Chrome DevTools → Lighthouse → Mobile → Performance. Target: LCP < 2.5s on landing page.

- [ ] **Step 7: Commit any final tweaks**

```bash
git add -A
git commit -m "fix(ui): final QA pass — responsive and cross-page consistency"
```

---

## Self-Review Notes

**Spec coverage check:**
- ✅ Sec 3 (Design Language) → Tasks 1-3 (fonts, tokens, CSS vars)
- ✅ Sec 4.2 (Reusable Components) → Tasks 4-13 (all listed components built)
- ✅ Sec 4.3 (Page Inventory) → Tasks 24-35 (all 14 pages covered: public layout + landing + koleksi + detail + login + author + customer layout + 6 customer pages)
- ✅ Sec 5.1 (Migration) → Tasks 14-16
- ✅ Sec 5.2 (Endpoint) → Task 19
- ✅ Sec 5.3 (Admin UI) → Task 22
- ✅ Sec 5.4 (Configuration) → Task 17
- ✅ Sec 6 (Data Flow) → Implicit in landing page implementation
- ✅ Sec 7 (Error Handling) → BookCoverFallback (Task 8), null highlights handled in landing page render (Task 25)
- ✅ Sec 8 (Testing) → Task 36 (manual QA pass; codebase has no automated suite)

**Type consistency:**
- `BookCardDto` (C# DTO) ↔ `BookCardData` (TS type) — fields match (id, title, authorName, publicationYear, coverUrl, categoryName, avgRating, reviewCount, isAvailable)
- `LandingResponse` shape consistent across backend (Task 18) and frontend (Task 9)
- `PublicLandingControllerAPI.InvalidateCache` static method referenced in Task 20 and defined in Task 19

**Placeholder scan:**
- Each step includes actual code or specific commands
- No "TBD" / "TODO" / "implement later"
- Filter sidebar in Task 26 references existing state — engineer expected to wire up to existing logic; this is a styling refactor, not new logic

**Risks acknowledged in Task notes:**
- Task 19: entity property names may differ from assumption (`CategoryId`, `BookAuthors`, etc.) — engineer instructed to cross-check
- Task 21: DTO file location must be located by engineer — search instruction provided
- Task 27: BookDetailTemplate refactor is the most complex single task; mockup reference path provided

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-05-19-public-customer-layout-redesign.md`. Two execution options:**

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

**Which approach?**
