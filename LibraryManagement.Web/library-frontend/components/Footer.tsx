import Link from "next/link";

// 1. Wajib dibungkus dalam sebuah fungsi dan di-export default
export default function Footer() {
  const bgAccentColor = "bg-[#C89B7B]";

  // 2. Wajib menggunakan kata kunci 'return'
  return (
    <footer className={`${bgAccentColor} text-black py-12 mt-10`}>
        <div className="container mx-auto px-6 text-center space-y-6">
            <div className="flex flex-wrap justify-center gap-6 text-sm font-bold uppercase tracking-wider">
            <Link href="#home" className="hover:text-white transition">Home</Link>
            <Link href="#tentang" className="hover:text-white transition">Tentang Kami</Link>
            <Link href="#buku" className="hover:text-white transition">Daftar Buku</Link>
            <Link href="#kontak" className="hover:text-white transition">Kontak Kami</Link>
            </div>
            <p className="font-semibold text-sm text-black/80">
            Created by @griyaliterasikemirahan. | © 2026.
            </p>
        </div>
    </footer>
  );
}