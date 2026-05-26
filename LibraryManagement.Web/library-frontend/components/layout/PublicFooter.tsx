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
    <footer className="border-t border-hairline pt-16 pb-10 px-8 mt-24 relative z-[2]">
      <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr] gap-12 mb-14">
        <div>
          <h3 className="font-serif text-[26px] font-medium mb-3">
            Titik <span className="italic text-accent">Pandang</span>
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
              <Link
                key={l.label}
                href={l.href}
                className="block text-ink-2 text-[13px] py-1 hover:text-accent transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="max-w-[1240px] mx-auto pt-7 border-t border-hairline flex justify-between font-mono text-[10px] tracking-[1.5px] text-ink-3 uppercase">
        <span>© {new Date().getFullYear()} Titik Pandang · Kemirahan, Pare, Kediri</span>
        <span>v1.0</span>
      </div>
    </footer>
  );
}
