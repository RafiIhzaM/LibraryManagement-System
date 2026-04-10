"use client";

import { AlertTriangle } from "lucide-react";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] text-gray-200 px-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-10 text-center max-w-md">
        <AlertTriangle size={48} className="text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-serif font-bold text-white mb-2">
          Terjadi Kesalahan
        </h2>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          {error.message || "Maaf, terjadi kesalahan saat memuat halaman ini."}
        </p>
        <button
          onClick={reset}
          className="bg-[#C89B7B] text-black font-bold py-2.5 px-8 rounded-xl hover:bg-white transition"
        >
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
