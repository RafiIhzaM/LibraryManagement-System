import { BookOpen } from "lucide-react";

export default function CustomerLoading() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-[#C89B7B]">
      <BookOpen size={40} className="animate-pulse mb-3" />
      <p className="text-zinc-500 text-sm tracking-widest uppercase font-serif">
        Memuat halaman...
      </p>
    </div>
  );
}
