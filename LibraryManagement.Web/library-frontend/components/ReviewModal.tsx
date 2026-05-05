"use client";

import { useState, useEffect } from "react";
import { Star, X, Loader2 } from "lucide-react";
import { submitReview, getMyReview } from "@/services/review";
import toast from "react-hot-toast";

interface ReviewModalProps {
  bookId: number;
  bookTitle: string;
  onClose: () => void;
  onSuccess: () => void;
}

const ratingLabels = ["", "Buruk", "Kurang Baik", "Cukup", "Bagus", "Sangat Bagus"];

export default function ReviewModal({ bookId, bookTitle, onClose, onSuccess }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingExisting, setIsLoadingExisting] = useState(true);

  useEffect(() => {
    const fetchExisting = async () => {
      try {
        const existing = await getMyReview(bookId);
        if (existing) {
          setRating(existing.rating);
          setComment(existing.comment ?? "");
        }
      } catch {
        // no existing review — start fresh
      } finally {
        setIsLoadingExisting(false);
      }
    };
    fetchExisting();
  }, [bookId]);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Pilih rating terlebih dahulu.");
      return;
    }
    setIsSubmitting(true);
    try {
      await submitReview(bookId, rating, comment.trim() || undefined);
      toast.success("Ulasan berhasil disimpan!");
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan ulasan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-white font-bold text-lg">Berikan Ulasan</h2>
            <p className="text-zinc-500 text-sm mt-0.5 line-clamp-1">{bookTitle}</p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors p-1 -mt-1 -mr-1">
            <X size={20} />
          </button>
        </div>

        {isLoadingExisting ? (
          <div className="flex justify-center py-8">
            <Loader2 size={28} className="animate-spin text-[#C89B7B]" />
          </div>
        ) : (
          <>
            {/* Star Rating */}
            <div className="flex gap-2 mb-2 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    size={36}
                    className={`transition-colors ${
                      star <= (hovered || rating)
                        ? "fill-[#C89B7B] text-[#C89B7B]"
                        : "fill-zinc-700 text-zinc-700"
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-zinc-500 mb-5 h-4">
              {rating > 0 ? ratingLabels[rating] : "Pilih bintang di atas"}
            </p>

            {/* Comment */}
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Tulis komentar Anda (opsional)..."
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#C89B7B] resize-none mb-1"
            />
            <p className="text-right text-[10px] text-zinc-600 mb-5">{comment.length}/500</p>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-zinc-700 text-zinc-400 text-sm font-semibold hover:border-zinc-500 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || rating === 0}
                className="flex-1 py-2.5 rounded-xl bg-[#C89B7B] text-black text-sm font-bold hover:bg-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Menyimpan...
                  </>
                ) : (
                  "Kirim Ulasan"
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
