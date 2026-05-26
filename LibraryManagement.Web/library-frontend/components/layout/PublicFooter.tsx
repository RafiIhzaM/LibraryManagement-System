import Link from 'next/link';

const INSTAGRAM_URL = 'https://www.instagram.com/titikpandang.official';
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Titik+Pandang+Kemirahan+Pare+Kediri';
const WHATSAPP_URL = '#';

const FOOTER_COLS = [
  {
    heading: 'Jelajahi',
    links: [
      { href: '/', label: 'Beranda', external: false },
      { href: '/koleksi', label: 'Koleksi', external: false },
      { href: '/#tentang', label: 'Tentang Kami', external: false },
    ],
  },
  {
    heading: 'Anggota',
    links: [
      { href: '/login', label: 'Masuk', external: false },
      { href: '/login?mode=register', label: 'Daftar', external: false },
      { href: '/customer/buku-saya', label: 'Riwayat', external: false },
    ],
  },
  {
    heading: 'Terhubung',
    links: [
      { href: INSTAGRAM_URL, label: 'Instagram', external: true },
      { href: WHATSAPP_URL, label: 'WhatsApp', external: true },
      { href: MAPS_URL, label: 'Lokasi (Maps)', external: true },
    ],
  },
];

export default function PublicFooter() {
  return (
    <footer className="border-t border-hairline pt-12 sm:pt-16 pb-8 sm:pb-10 px-6 sm:px-8 mt-16 sm:mt-24 relative z-[2]">
      <div className="max-w-[1240px] mx-auto grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr] gap-8 sm:gap-10 md:gap-12 mb-10 sm:mb-14">
        <div className="col-span-2 md:col-span-1">
          <h3 className="font-serif text-[22px] sm:text-[26px] font-medium mb-3">
            Titik <span className="italic text-accent">Pandang</span>
          </h3>
          <p className="text-[13px] text-ink-3 leading-relaxed max-w-[280px]">
            Perpustakaan komunitas di Kemirahan, Pare, Kediri. Sejak 2026.
          </p>
        </div>
        {FOOTER_COLS.map((col) => (
          <div key={col.heading}>
            <h5 className="font-mono text-[10px] tracking-[2px] text-accent uppercase mb-3 sm:mb-4">
              {col.heading}
            </h5>
            {col.links.map((l) =>
              l.external ? (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-ink-2 text-[13px] py-1 hover:text-accent transition-colors"
                >
                  {l.label}
                </a>
              ) : (
                <Link
                  key={l.label}
                  href={l.href}
                  className="block text-ink-2 text-[13px] py-1 hover:text-accent transition-colors"
                >
                  {l.label}
                </Link>
              )
            )}
          </div>
        ))}
      </div>
      <div className="max-w-[1240px] mx-auto pt-6 sm:pt-7 border-t border-hairline flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-4 font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase">
        <span>© {new Date().getFullYear()} Titik Pandang · Kemirahan, Pare, Kediri</span>
        <span>v1.0</span>
      </div>
    </footer>
  );
}
