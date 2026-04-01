export default function CustomerDashboardPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center px-4">
      {/* Elemen visual dekoratif */}
      <div className="w-24 h-24 mb-6 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
        <span className="text-4xl">📚</span>
      </div>
      
      <h2 className="text-3xl font-serif font-bold text-[#C89B7B] mb-4">
        Selamat Datang di Ruang Anggota
      </h2>
      
      <p className="text-zinc-400 max-w-lg leading-relaxed">
        Halaman dashboard ini sedang dalam tahap pengembangan. Di masa mendatang, Anda akan dapat melihat rekomendasi buku yang dipersonalisasi, riwayat aktivitas, dan buku-buku terbaru langsung dari sini.
      </p>
      
      <div className="mt-10 p-4 border border-zinc-800 bg-[#111111] rounded-2xl max-w-sm">
        <p className="text-sm text-zinc-500">
          Silakan gunakan menu di sebelah kiri untuk melihat fitur yang sudah tersedia seperti <strong className="text-zinc-300">Buku Favorit</strong> dan <strong className="text-zinc-300">Profil Saya</strong>.
        </p>
      </div>
    </div>
  );
}