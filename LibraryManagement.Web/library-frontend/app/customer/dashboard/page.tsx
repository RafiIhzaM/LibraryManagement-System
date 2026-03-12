"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag, User, Heart, Map, Phone, Mail, Instagram, MessageCircle, ChevronDown, LogOut, Settings } from "lucide-react";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/services/base";


interface DailyBook {
  id: number;
  title: string;
  author: string;
  image?: string;
}

export default function LandingPage() {
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  // State untuk menyimpan buku dari backend
  const [featuredBooks, setFeaturedBooks] = useState<DailyBook[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);

  // Login state
  const [userData, setUserData] = useState<{name: string, email: string} | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);

    // Cek Login Data
    const token = localStorage.getItem("token");
    const name = localStorage.getItem("userName");
    const email = localStorage.getItem("userEmail");

    // FIX: Masukkan ke state agar React me-render ulang Navbar
    if (token && name) {
      setUserData({ name: name, email: email || "" });
    }

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const fetchDailyBooks = async () => {
      try {
        // 1. Ambil token yang tersimpan di browser
        const token = localStorage.getItem("token");

        // 2. Siapkan 'Surat Pengantar' (Headers)
        const headers: HeadersInit = {
          "Content-Type": "application/json"
        };

        // 3. Jika token ada (user sedang login), masukkan ke dalam Header
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        // 4. Lakukan Fetch dengan membawa Header tersebut
        const response = await fetch(`${API_BASE_URL}/book/daily-picks`, {
          method: "GET",
          headers: headers
        });

        if (response.ok) {
          const data = await response.json();
          setFeaturedBooks(data);
        } else if (response.status === 401) {
          console.error("Akses ditolak: Anda harus login untuk melihat data ini.");
          // Opsional: Jika token kadaluarsa, Anda bisa memaksa logout di sini
          // handleLogout(); 
        } else {
          console.error("Gagal mengambil data, status:", response.status);
        }

      } catch (error) {
        console.error("Gagal mengambil buku pilihan harian:", error);
      } finally {
        setIsLoadingBooks(false);
      }
    };

    fetchDailyBooks();
  }, []);

  const handleLogout = () => {
    // 1. Bersihkan Local Storage
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    
    // 2. BERSIHKAN COOKIE (Wajib untuk Middleware!)
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    
    // 3. Update State UI
    setUserData(null);
    setIsDropdownOpen(false);
    
    toast.success("Berhasil logout dari akun.");
    
    // Perpanjang jeda menjadi 1.5 detik agar toast sempat terlihat
    setTimeout(() => {
      router.push("/");
    }, 1500); 
  };

  const accentColor = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

  // Data Kategori sesuai gambar Anda
  const kategoriBuku = [
    { id: 1, title: "Agama & Spiritual", img: "/images/islamic-book.png" },
    { id: 2, title: "Sains & Pengetahuan", img: "/images/science-book.png" },
    { id: 3, title: "Sastra Klasik", img: "/images/classic-book.png" },
    { id: 4, title: "Novel Indonesia", img: "/images/indonovel-book.png" },
    { id: 5, title: "Biografi & Memoar", img: "/images/bio-book.png" },
    { id: 6, title: "Misteri & Thriller", img: "/images/mystery-book.png" },
    { id: 7, title: "Ekonomi & Bisnis", img: "/images/economic-book.png" },
    { id: 8, title: "Novel Terjemahan", img: "/images/classic-book.png" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-200 font-sans">
      
      {/* --- NAVBAR --- */}
      <nav className={`fixed w-full z-50 transition-all duration-300 ${isScrolled ? "bg-[#0a0a0a]/95 backdrop-blur-md shadow-lg py-4 border-b border-zinc-800" : "bg-transparent py-6"}`}>
        <div className="container mx-auto px-6 md:px-12 flex justify-between items-center">
          
          <Link href="#home" className="flex items-center gap-3 text-xl md:text-2xl font-serif font-bold text-white tracking-wide group">
            <Image src="/images/logo.png" alt="Logo" width={125} height={125} className="object-contain group-hover:scale-110 transition duration-300" />
            <span>Griya Literasi Kemirahan</span>
          </Link>
          
          <div className="hidden md:flex space-x-8 text-sm uppercase tracking-widest font-medium items-center">
            <Link href="#home" className="hover:text-[#C89B7B] transition">Home</Link>
            <Link href="#tentang" className="hover:text-[#C89B7B] transition">Tentang Kami</Link>
            
            {/* --- DROPDOWN KOLEKSI --- */}
            <div className="relative group">
              <Link href="#koleksi" className="flex items-center gap-1 hover:text-[#C89B7B] transition py-2">
                Koleksi <ChevronDown size={14} className="transition duration-300 group-hover:rotate-180" />
              </Link>
              
              {/* Isi Dropdown (Invisible Box Bridge) */}
              <div className="absolute left-0 top-full pt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50">
                <div className="bg-[#161616] border border-zinc-800 rounded-xl shadow-2xl py-2 flex flex-col capitalize tracking-normal">
                  
                  {/* Link ke halaman Katalog */}
                  <Link href="/koleksi" className="px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 hover:pl-6 transition-all duration-300 flex items-center gap-2">
                    Semua Koleksi
                  </Link>

                  {/* Anda bisa menambahkan kategori lain di bawah sini nanti */}
                  <Link href="/koleksi?kategori=novel" className="px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 hover:pl-6 transition-all duration-300 flex items-center gap-2">
                    Novel Fiksi
                  </Link>
                  <Link href="/koleksi?kategori=sains" className="px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 hover:pl-6 transition-all duration-300 flex items-center gap-2">
                    Sains & Teknologi
                  </Link>
                  
                </div>
              </div>
            </div>

            <Link href="#buku" className="hover:text-[#C89B7B] transition">Buku</Link>
          </div>

          <div className="flex space-x-6 items-center">
            <button className="hover:text-[#C89B7B] transition"><Search size={20} /></button>
            <button className="hover:text-[#C89B7B] transition"><ShoppingBag size={20} /></button>
            
            {/* --- LOGIC USER / PROFILE DROPDOWN --- */}
            {userData ? (
              <div className="relative">
                <button 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)} 
                  className={`flex items-center gap-2 transition ${isDropdownOpen ? "text-[#C89B7B]" : "hover:text-[#C89B7B]"}`}
                >
                  <span className="font-semibold text-sm tracking-wide">
                    {/* Ambil kata pertama dari nama panjang */}
                    {userData.name.split(' ')[0]}
                  </span>
                  <ChevronDown size={16} className={`transition duration-300 ${isDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {/* Dropdown Menu */}
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-6 w-56 bg-[#161616] border border-zinc-800 rounded-2xl shadow-2xl py-2 flex flex-col z-50 animate-in fade-in slide-in-from-top-4 duration-200">
                    
                    {/* Info Profil Singkat */}
                    <div className="px-4 py-3 border-b border-zinc-800 mb-1">
                      <p className="text-white font-semibold truncate text-sm">{userData.name}</p>
                      <p className="text-zinc-400 text-xs truncate mt-0.5">{userData.email}</p>
                    </div>
                    
                    {/* Menu Settings */}
                    <button className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800 transition text-left group">
                      <Settings size={16} className="text-zinc-500 group-hover:text-white transition" /> 
                      Pengaturan Akun
                    </button>
                    
                    {/* Menu Logout */}
                    <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-zinc-800 transition text-left group">
                      <LogOut size={16} className="group-hover:text-red-300 transition" /> 
                      Keluar
                    </button>

                  </div>
                )}
              </div>
            ) : (
              // Jika Belum Login
              <Link href="/login" className="hover:text-[#C89B7B] transition">
                <User size={20} />
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <section id="home" className="relative h-screen flex items-center justify-start overflow-hidden">
        
        {/* Container Background: Diubah ke z-0 agar tidak tenggelam */}
        <div className="absolute inset-0 z-0">
          <Image 
            src="/images/hero-bg.jpg" 
            alt="Perpustakaan Griya Literasi" 
            fill 
            priority
            className="object-cover"
            quality={75}
          />
          {/* Gradasi Gelap (Overlay) */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/95 via-[#0a0a0a]/70 to-[#0a0a0a]/20"></div>
        </div>

        {/* Container Konten/Teks: Diubah ke z-10 agar berada di atas gambar */}
        <div className="container mx-auto px-6 md:px-12 relative z-10 w-full md:w-2/3">
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-white leading-tight mb-4">
            Satu Buku, <br />
            <span className={accentColor}>Seribu Petualangan Menunggumu!</span>
          </h1>
          <p className="text-gray-300 text-lg md:text-xl mb-8 leading-relaxed max-w-2xl">
            Selamat datang di Griya Literasi Kemirahan. Temukan ribuan koleksi buku inspiratif, wawasan baru, dan cerita tak terlupakan. Mulailah petualangan membacamu hari ini.
          </p>
          <button className={`${bgAccentColor} text-black font-bold uppercase tracking-wider py-3 px-10 rounded hover:bg-white hover:scale-105 transition duration-300 shadow-lg`}>
            Mulai Baca
          </button>
        </div>
      </section>

      {/* --- ABOUT US SECTION --- */}
      <section id="tentang" className="py-24 container mx-auto px-6 md:px-12">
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
            <h3 className="text-2xl text-white font-semibold">Kenapa harus mengunjungi kami?</h3>
            <p className="text-gray-400 leading-relaxed text-justify">
              Griya Literasi Kemirahan bukan sekadar tempat membaca, melainkan rumah bagi para pencari ilmu dan imajinasi. Kami mendedikasikan diri untuk menyediakan akses ke berbagai macam literatur berkualitas tinggi.
            </p>
            <p className="text-gray-400 leading-relaxed text-justify">
              Dengan suasana yang tenang, nyaman, dan koleksi yang selalu diperbarui, kami berharap dapat menjadi oase bagi masyarakat yang haus akan pengetahuan dan inspirasi.
            </p>
          </div>
        </div>
      </section>

      {/* --- COLLECTIONS SECTION --- */}
      <section id="koleksi" className="py-20 bg-[#111111] border-y border-zinc-900">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Koleksi Kami</h2>
            <p className="text-gray-500">Jelajahi berbagai kategori pilihan dari rak kami</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {kategoriBuku.map((cat) => (
              <div key={cat.id} className="group cursor-pointer flex flex-col items-center">
                <div className="relative w-full aspect-square md:aspect-[4/3] rounded-2xl overflow-hidden mb-4 border border-zinc-800 group-hover:border-[#C89B7B] transition duration-300 shadow-lg">
                  <Image 
                    src={cat.img} 
                    alt={cat.title} 
                    fill 
                    className="object-cover group-hover:scale-110 transition duration-700" 
                  />
                  {/* Overlay tipis agar teks buku tidak terlalu menusuk mata, hilang saat di-hover */}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition duration-500"></div>
                </div>
                <h4 className="text-center text-gray-300 font-semibold group-hover:text-[#C89B7B] transition tracking-wide">
                    {cat.title}
                </h4>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FEATURED BOOKS SECTION --- */}
      <section id="buku" className="py-24 container mx-auto px-6 md:px-12">
        <div className="text-center mb-16">
          <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Buku Pilihan Hari Ini</h2>
          <p className="text-gray-500">Koleksi terpopuler yang kami acak khusus untuk Anda hari ini</p>
        </div>

        {isLoadingBooks ? (
           // Tampilan Skeleton sederhana saat data masih di-fetch
           <div className="flex justify-center text-[#C89B7B] font-serif">Mencari buku terbaik di rak...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {featuredBooks.map((book) => (
              <div key={book.id} className="bg-[#161616] p-6 rounded-2xl border border-gray-800 hover:border-[#C89B7B] transition duration-300 relative group flex flex-col items-center">
                
                {/* Tombol Favorit (Hati) */}
                <button className="absolute top-6 right-6 text-gray-500 hover:text-red-500 transition z-20">
                  <Heart size={24} />
                </button>
                
                {/* --- CONTAINER GAMBAR BUKU --- */}
                {/* Kita buat h-72 agar tingginya seragam, bg-zinc-900 untuk background dasar jika gambar object-contain */}
                <div className="relative w-full h-72 mb-6 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-800 p-2 shadow-xl">
                  
                  {book.image ? (
                    // JIKA GAMBAR DITEMUKAN DI DB (.NET)
                    <Image 
                      src={`${API_BASE_URL}${book.image}`} // URL Backend Anda
                      alt={book.title}
                      fill
                      className="object-contain p-2 z-10 group-hover:scale-105 transition duration-500" 
                    />
                  ) : (
                    // JIKA GAMBAR TIDAK DITEMUKAN DI DB -> Gunakan FALLBACK local
                    <Image 
                      src="/images/booknotfound.jpg" // Mengambil dari public/images/ Next.js
                      alt="Gambar buku tidak tersedia"
                      fill
                      className="object-contain p-2 z-10 group-hover:scale-105 transition duration-500 opacity-60" // Sedikit redup agar estetik
                    />
                  )}
                </div>
                
                {/* Teks Judul & Author */}
                <div className="text-center space-y-2 mt-auto">
                  <h3 className="text-xl font-bold text-white group-hover:text-[#C89B7B] transition line-clamp-2">
                    {book.title}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    by {book.author}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* --- CONTACT SECTION --- */}
      <section id="kontak" className="py-20 bg-[#111111]">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className={`text-3xl font-serif font-bold ${accentColor} mb-2`}>Kontak Kami</h2>
            <p className="text-gray-500">Punya pertanyaan? Hubungi kami segera.</p>
          </div>

          <div className="bg-[#161616] border border-gray-800 rounded-3xl p-8 md:p-12 grid grid-cols-1 md:grid-cols-2 gap-12 items-center shadow-2xl">
            {/* Map Placeholder */}
            <div className="bg-zinc-800 h-64 md:h-full min-h-[300px] rounded-2xl flex items-center justify-center relative overflow-hidden group border border-zinc-700">
               <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center z-10 group-hover:bg-black/60 transition cursor-pointer backdrop-blur-[2px]">
                  <Map size={48} className="text-white mb-3 drop-shadow-lg" />
                  <span className="text-white font-bold tracking-widest uppercase text-lg drop-shadow-md">Lihat Peta</span>
               </div>
               <Image 
                 src="/images/hero-bg.jpg" 
                 fill 
                 className="opacity-40 object-cover grayscale" 
                 alt="Map bg"
               />
            </div>

            {/* Contact Icons */}
            <div className="grid grid-cols-2 gap-8 place-items-center">
               <a href="#" className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-gray-700 flex items-center justify-center group-hover:border-[#C89B7B] group-hover:shadow-[0_0_15px_rgba(200,155,123,0.3)] transition duration-300">
                    <MessageCircle size={28} />
                  </div>
                  <span className="text-sm font-medium tracking-wide">WhatsApp</span>
               </a>
               <a href="#" className="flex flex-col items-center gap-4 hover:text-[#C89B7B] transition group">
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

      {/* --- FOOTER --- */}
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

    </div>
  );
}