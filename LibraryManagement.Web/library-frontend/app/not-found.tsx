import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] text-gray-200 px-4">
      <div className="text-center">
        <BookOpen size={56} className="text-[#C89B7B] mx-auto mb-6" />
        <h1 className="text-6xl font-serif font-bold text-white mb-2">404</h1>
        <h2 className="text-xl font-serif text-[#C89B7B] mb-4">
          Halaman Tidak Ditemukan
        </h2>
        <p className="text-zinc-400 text-sm mb-8 max-w-md leading-relaxed">
          Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <Link
          href="/"
          className="bg-[#C89B7B] text-black font-bold py-2.5 px-8 rounded-xl hover:bg-white transition inline-block"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
