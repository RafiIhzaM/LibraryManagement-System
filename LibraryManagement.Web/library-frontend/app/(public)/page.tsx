import Link from "next/link";
import { getLandingData } from "@/services/landing";
import ConcentricCirclesMotif from "@/components/ui/ConcentricCirclesMotif";
import EyebrowBadge from "@/components/ui/EyebrowBadge";
import SectionHeader from "@/components/ui/SectionHeader";
import BookCard from "@/components/ui/BookCard";

export const revalidate = 600;

export default async function LandingPage() {
  const data = await getLandingData();
  const stats = data?.stats ?? { totalBooks: 0, totalCategories: 0, establishedYear: 2026 };
  const highlights = data?.highlights ?? { editorPick: null, trending: null, newArrival: null };
  const dailyPicks = data?.dailyPicks ?? [];
  const genres = data?.genres ?? [];

  return (
    <>
      {/* === HERO === */}
      <section className="relative grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-12 md:gap-16 items-center max-w-[1240px] mx-auto px-8 py-16 md:py-20 md:min-h-[92vh]">
        <div className="relative z-[2]">
          <EyebrowBadge pulse>Perpustakaan Kemirahan · Pare, Kediri</EyebrowBadge>

          <h1 className="mt-9 font-serif text-5xl md:text-7xl font-medium leading-[0.98] tracking-tightest mb-6">
            Mulai dari satu
            <br />
            <span className="relative inline-block">
              <span className="absolute -left-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-accent rounded-full" style={{ boxShadow: '0 0 14px #C89B7B' }} />
              <span className="text-shadow-glow">titik</span>
            </span>
            ,
            <br />
            <em className="italic text-accent font-normal">temukan sejuta wawasan.</em>
          </h1>

          <p className="text-base md:text-lg leading-relaxed text-ink-2 max-w-[480px] mb-10">
            Sebuah ruang baca di Kemirahan tempat halaman-halaman buku bertemu para pencari ilmu. Di sini, setiap kunjungan adalah perjalanan kecil menuju wawasan yang lebih luas.
          </p>

          <div className="flex flex-wrap gap-4 items-center">
            <Link
              href="/koleksi"
              className="px-8 py-4 bg-accent text-bg font-mono text-[11px] tracking-[2.5px] uppercase font-medium hover:bg-ink transition-colors"
            >
              Jelajahi koleksi
            </Link>
            <Link
              href="#tentang"
              className="font-mono text-[11px] tracking-[2.5px] uppercase text-ink-2 hover:text-accent inline-flex items-center gap-2 py-4"
            >
              Tentang kami →
            </Link>
          </div>

          <div className="flex flex-wrap gap-8 md:gap-12 mt-12 md:mt-16 pt-8 border-t border-hairline">
            <div>
              <div className="font-serif text-3xl md:text-4xl font-medium tracking-tight">
                {stats.totalBooks.toLocaleString("id-ID")}
                <em className="not-italic font-normal text-accent" style={{ fontStyle: "italic" }}>+</em>
              </div>
              <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-1.5">Judul Buku</div>
            </div>
            <div>
              <div className="font-serif text-3xl md:text-4xl font-medium tracking-tight">
                Sejak <em className="italic text-accent font-normal">&apos;{String(stats.establishedYear).slice(-2)}</em>
              </div>
              <div className="font-mono text-[10px] tracking-[2px] text-ink-3 uppercase mt-1.5">Beroperasi</div>
            </div>
          </div>
        </div>

        {/* Right: Concentric circles + floating cards (hidden on mobile) */}
        <div className="relative h-[500px] hidden md:flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center">
            <ConcentricCirclesMotif variant="decorative" size={480} />
          </div>
          {highlights.editorPick && (
            <FloatingCard
              meta="Edisi Pekan Ini"
              title={highlights.editorPick.title}
              author={highlights.editorPick.authorName}
              edition={highlights.editorPick.edition}
              className="top-[60px] -left-5"
            />
          )}
          {highlights.trending && (
            <FloatingCard
              meta="Trending"
              title={highlights.trending.title}
              author={highlights.trending.authorName}
              edition={highlights.trending.edition}
              className="bottom-20 right-0"
            />
          )}
          {highlights.newArrival && (
            <FloatingCard
              meta="Baru Tiba"
              title={highlights.newArrival.title}
              author={highlights.newArrival.authorName}
              edition={highlights.newArrival.edition}
              className="top-1/2 right-[30%] -translate-y-1/2"
            />
          )}
        </div>
      </section>

      {/* === TENTANG === */}
      <section id="tentang" className="max-w-[1240px] mx-auto px-8 py-24 scroll-mt-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
          <div className="relative h-[540px] border border-hairline bg-bg-3 overflow-hidden">
            <div className="absolute inset-5 border border-accent opacity-30 pointer-events-none"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <ConcentricCirclesMotif variant="identity" size={240} />
            </div>
            <div className="absolute bottom-10 left-10 font-mono text-[10px] tracking-[2px] text-ink-3 uppercase">
              Fig. 01 — Titik Pandang Identity Mark
            </div>
          </div>
          <div>
            <h3 className="font-serif italic text-[13px] text-accent mb-5 font-normal tracking-[0.5px]">— Tentang Kami</h3>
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

      {/* === GENRE === */}
      {genres.length > 0 && (
        <section className="max-w-[1240px] mx-auto px-8 py-24">
          <SectionHeader
            num="/ 02"
            title={
              <>
                Telusuri rak demi rak,{" "}
                <em className="italic text-accent font-normal">satu genre demi genre.</em>
              </>
            }
          />
          <div className="grid grid-cols-2 md:grid-cols-4 border-t border-l border-hairline">
            {genres.slice(0, 8).map((g, idx) => (
              <Link
                key={g.id}
                href={`/koleksi?genre=${encodeURIComponent(g.name)}`}
                className="relative p-6 md:p-8 border-r border-b border-hairline aspect-square flex flex-col justify-between hover:bg-accent-soft transition-colors group"
              >
                <span className="font-mono text-[11px] text-ink-3 tracking-[1.5px] group-hover:text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="absolute top-6 right-6 text-ink-3 group-hover:text-accent transition-all group-hover:translate-x-1 group-hover:-translate-y-1">
                  ↗
                </span>
                <div>
                  <h4 className="font-serif text-xl md:text-2xl leading-tight font-medium">{g.name}</h4>
                  <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase mt-2">
                    {g.bookCount} judul
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* === DAILY PICKS === */}
      {dailyPicks.length > 0 && (
        <section
          className="px-8 py-24"
          style={{ background: "linear-gradient(to bottom, transparent, rgba(200,155,123,0.03))" }}
        >
          <div className="max-w-[1240px] mx-auto">
            <SectionHeader
              num="/ 03"
              title={
                <>
                  Pilihan hari ini,{" "}
                  <em className="italic text-accent font-normal">dikurasi untukmu.</em>
                </>
              }
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
              {dailyPicks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* === KUNJUNGI === */}
      <section id="kunjungi" className="max-w-[1240px] mx-auto px-8 py-24 scroll-mt-20">
        <SectionHeader
          num="/ 04"
          title={
            <>
              Sebuah tempat fisik.{" "}
              <em className="italic text-accent font-normal">Datang dan rasakan ruangnya.</em>
            </>
          }
        />
        <p className="text-base leading-[1.7] text-ink-2 mb-10 max-w-[640px]">
          Buku-buku kami nyata, bukan file. Datang ke Kemirahan dan pinjam yang kamu suka — sistem ini hanya membantu kamu tahu mana yang tersedia sebelum perjalanan.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
          {/* LEFT: alamat + map */}
          <div className="flex flex-col">
            <div className="p-7 border border-hairline" style={{ background: "rgba(200,155,123,0.03)" }}>
              <div className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-3">Alamat</div>
              <div className="font-serif text-xl leading-snug text-ink font-medium">
                Desa <em className="italic text-accent font-normal">Kemirahan</em>,
                <br />
                Kec. Pare, Kab. <em className="italic text-accent font-normal">Kediri</em>
              </div>
            </div>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Titik Pandang+Kemirahan+Damarwulan+Kepung+Kediri"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[280px] block border border-t-0 border-hairline hover:border-accent transition duration-300 overflow-hidden relative"
              aria-label="Buka lokasi Titik Pandang di Google Maps"
            >
              <iframe
                title="Lokasi Titik Pandang"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d306.59093727664214!2d112.2654611515345!3d-7.769737140202626!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e78670023304f7b%3A0x5fbd3fbe381b0c25!2sTitik%20Pandang!5e1!3m2!1sen!2shu!4v1778761156960!5m2!1sen!2shu"
                loading="lazy"
                className="w-full h-full border-0 grayscale-[20%] hover:grayscale-0 transition duration-500"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-bg/80 backdrop-blur-sm font-mono text-[9px] tracking-[1.5px] text-accent uppercase pointer-events-none">
                ◦ Buka di Maps
              </div>
            </a>
          </div>

          {/* RIGHT: info grid */}
          <InfoGrid />
        </div>
      </section>
    </>
  );
}

function FloatingCard({
  meta,
  title,
  author,
  edition,
  className,
}: {
  meta: string;
  title: string;
  author: string;
  edition?: string;
  className?: string;
}) {
  return (
    <div
      className={`absolute backdrop-blur-xl border border-hairline px-5 py-4 font-mono text-[11px] leading-relaxed text-ink-2 max-w-[240px] ${className}`}
      style={{ background: "linear-gradient(135deg, rgba(26,19,16,0.95), rgba(13,9,8,0.95))" }}
    >
      <span className="block text-accent text-[9px] tracking-[2px] uppercase mb-2">{meta}</span>
      <div className="font-serif text-[15px] italic text-ink mb-1">{title}</div>
      <div>
        {author}
        {edition ? ` · ${edition}` : ""}
      </div>
    </div>
  );
}

function InfoGrid() {
  const cells = [
    { icon: "◷", heading: "Jam Operasional", body: "Senin – Jumat", sub: "09.00 – 20.00 WIB" },
    { icon: "◷", heading: "Akhir Pekan", body: "Sabtu – Minggu", sub: "10.00 – 17.00 WIB" },
    { icon: "✉", heading: "Kontak", body: "titikpandang.kemirahan", sub: "@gmail.com" },
    { icon: "☎", heading: "WhatsApp", body: "+62 8xx xxxx xxxx", sub: "Hubungi Kami disini" },
  ];
  return (
    <div className="grid grid-cols-2 grid-rows-2 border border-hairline h-full">
      {cells.map((c, i) => (
        <div
          key={i}
          className={`p-7 flex flex-col ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""} border-hairline`}
        >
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
