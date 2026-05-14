import Image from "next/image";
import Link from "next/link";
import { Phone, Mail, Instagram, MessageCircle } from "lucide-react";
import FeaturedBooks from "@/components/FeaturedBooks";
import ScrollOnMount from "@/components/ScrollOnMount";

export default function LandingPage() {
  const accentColor = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

  const kategoriBuku = [
    { id: 1, title: "Sosial-Religi", genre: "SOSIAL-RELIGI", img: "/images/islamic-book.png" },
    { id: 2, title: "Natural Science", genre: "NATURAL SCIENCE", img: "/images/science-book.png" },
    { id: 3, title: "Kumpulan Cerita", genre: "KUMPULAN CERITA", img: "/images/classic-book.png" },
    { id: 4, title: "Novel", genre: "NOVEL", img: "/images/indonovel-book.png" },
    { id: 5, title: "Biografi", genre: "Biografi", img: "/images/bio-book.png" },
    { id: 6, title: "Fantasi", genre: "Fantasi", img: "/images/mystery-book.png" },
    { id: 7, title: "Self Improvement", genre: "SELF IMPROVEMENT", img: "/images/economic-book.png" },
    { id: 8, title: "Sejarah", genre: "SEJARAH", img: "/images/classic-book.png" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-200 font-sans">
      <ScrollOnMount />

      {/* --- HERO SECTION --- */}
      <section id="home" className="relative h-screen flex items-center justify-start overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/hero-bg.jpg"
            alt="Titik Pandang"
            fill
            priority
            className="object-cover"
            quality={75}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/95 via-[#0a0a0a]/70 to-[#0a0a0a]/20"></div>
        </div>

        <div className="container mx-auto px-6 md:px-12 relative z-10 w-full md:w-2/3">
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-white leading-tight mb-4">
            Mulai dari satu buku, <br />
            <span className={accentColor}>Temukan sejuta wawasan!</span>
          </h1>
          <p className="text-gray-300 text-lg md:text-xl mb-8 leading-relaxed max-w-2xl">
            Selamat datang di Titik Pandang. Temukan ratusan koleksi buku inspiratif, wawasan baru, dan cerita yang tak akan terlupakan. Mulailah petualangan membacamu hari ini.
          </p>
          <Link
            href="/koleksi"
            className={`${bgAccentColor} inline-block text-black font-bold uppercase tracking-wider py-3 px-10 rounded hover:bg-white hover:scale-105 transition duration-300 shadow-lg`}
          >
            Pinjam Buku
          </Link>
        </div>
      </section>

      {/* --- ABOUT US SECTION --- */}
      <section id="tentang" className="scroll-mt-20 py-24 container mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="rounded-2xl overflow-hidden shadow-2xl relative h-[400px] border border-zinc-800">
            <Image
                src="/images/tentang-kami.jpg"
                alt="Tentang Kami - Siluet Membaca"
                fill
                className="object-cover hover:scale-105 transition duration-700"
            />
          </div>
          <div className="space-y-6">
            <h2 className={`text-3xl font-serif font-bold ${accentColor}`}>Tentang Kami</h2>
            <h3 className="text-2xl text-white font-semibold">Titik Pandang</h3>
            <p className="text-gray-400 leading-relaxed text-justify">
              Kami bukan sekadar tempat membaca, kami adalah rumah bagi para pencari ilmu, inspirasi serta imajinasi. Di Titik Pandang kamu bisa temukan berbagai macam literatur yang beraneka ragam, menarik dan tentunya berkualitas.
            </p>
            <p className="text-gray-400 leading-relaxed text-justify">
              Dengan suasana yang tenang, nyaman, dan koleksi yang selalu diperbarui, kami berharap dapat menjadi oase bagi masyarakat yang haus akan pengetahuan dan inspirasi.
            </p>
          </div>
        </div>
      </section>

      {/* --- COLLECTIONS SECTION --- */}
      <section id="koleksi" className="scroll-mt-20 py-20 bg-[#111111] border-y border-zinc-900">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Koleksi Kami</h2>
            <p className="text-gray-500">Jelajahi berbagai kategori pilihan dari rak kami</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {kategoriBuku.map((cat) => (
              <Link
                key={cat.id}
                href={`/koleksi?genre=${encodeURIComponent(cat.genre)}`}
                className="group cursor-pointer flex flex-col items-center"
              >
                <div className="relative w-full aspect-square md:aspect-[4/3] rounded-2xl overflow-hidden mb-4 border border-zinc-800 group-hover:border-[#C89B7B] transition duration-300 shadow-lg">
                  <Image
                    src={cat.img}
                    alt={cat.title}
                    fill
                    className="object-cover group-hover:scale-110 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition duration-500"></div>
                </div>
                <h4 className="text-center text-gray-300 font-semibold group-hover:text-[#C89B7B] transition tracking-wide">
                    {cat.title}
                </h4>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* --- FEATURED BOOKS SECTION --- */}
      <section id="buku" className="scroll-mt-20 py-24 container mx-auto px-6 md:px-12">
        <div className="text-center mb-16">
          <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Buku Pilihan Hari Ini</h2>
          <p className="text-gray-500">Koleksi terpopuler yang kami acak khusus untuk Anda hari ini</p>
        </div>

        <FeaturedBooks />
      </section>

      {/* --- CONTACT SECTION --- */}
      <section id="kontak" className="scroll-mt-20 py-20 bg-[#111111]">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Kontak Kami</h2>
            <p className="text-gray-500">Punya pertanyaan? Hubungi kami segera.</p>
          </div>

          <div className="bg-[#161616] border border-gray-800 rounded-3xl p-8 md:p-12 grid grid-cols-1 md:grid-cols-2 gap-12 items-center shadow-2xl">
            <a
              href="https://www.google.com/maps/search/?api=1&query=Titik Pandang+Kemirahan+Damarwulan+Kepung+Kediri"
              target="_blank"
              rel="noopener noreferrer"
              className="block h-64 md:h-full min-h-[300px] rounded-2xl overflow-hidden border border-zinc-700 hover:border-[#C89B7B] transition duration-300"
              aria-label="Buka lokasi Titik Pandang di Google Maps"
            >
              <iframe
                title="Lokasi GriyaLiterasi Kemirahan"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d306.59093727664214!2d112.2654611515345!3d-7.769737140202626!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e78670023304f7b%3A0x5fbd3fbe381b0c25!2sTitik%20Pandang!5e1!3m2!1sen!2shu!4v1778761156960!5m2!1sen!2shu" width="400" height="300" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0 grayscale-[20%] hover:grayscale-0 transition duration-500"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </a>

            <div className="grid grid-cols-2 gap-8 place-items-center">
               <a href="#" className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-gray-700 flex items-center justify-center group-hover:border-[#C89B7B] group-hover:shadow-[0_0_15px_rgba(200,155,123,0.3)] transition duration-300">
                    <MessageCircle size={28} />
                  </div>
                  <span className="text-sm font-medium tracking-wide">WhatsApp</span>
               </a>
               <a
                 href="mailto:titikpandang.kemirahan@gmail.com"
                 className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group"
               >
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-gray-700 flex items-center justify-center group-hover:border-[#C89B7B] group-hover:shadow-[0_0_15px_rgba(200,155,123,0.3)] transition duration-300">
                    <Mail size={28} />
                  </div>
                  <span className="text-sm font-medium tracking-wide">Email</span>
               </a>
               <a href="#" className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-gray-700 flex items-center justify-center group-hover:border-[#C89B7B] group-hover:shadow-[0_0_15px_rgba(200,155,123,0.3)] transition duration-300">
                    <Instagram size={28} />
                  </div>
                  <span className="text-sm font-medium tracking-wide">Instagram</span>
               </a>
               <a href="#" className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-gray-700 flex items-center justify-center group-hover:border-[#C89B7B] group-hover:shadow-[0_0_15px_rgba(200,155,123,0.3)] transition duration-300">
                    <Phone size={28} />
                  </div>
                  <span className="text-sm font-medium tracking-wide">Telepon</span>
               </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
