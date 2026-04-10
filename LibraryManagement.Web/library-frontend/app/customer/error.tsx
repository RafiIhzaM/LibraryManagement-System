"use client";

import { AlertTriangle } from "lucide-react";

export default function CustomerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] px-4">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-10 text-center max-w-md">
        <AlertTriangle size={48} className="text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-serif font-bold text-white mb-2">
          Terjadi Kesalahan
        </h2>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          {error.message || "Maaf, terjadi kesalahan. Silakan coba lagi."}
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
