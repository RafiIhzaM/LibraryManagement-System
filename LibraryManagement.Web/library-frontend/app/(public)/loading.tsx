import { BookOpen } from "lucide-react";

export default function PublicLoading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] text-[#C89B7B]">
      <BookOpen size={48} className="animate-pulse mb-4" />
      <p className="text-zinc-500 text-sm tracking-widest uppercase font-serif">
        Memuat halaman...
      </p>
    </div>
  );
}
