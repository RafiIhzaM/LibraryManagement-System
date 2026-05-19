"use client";

import { useState } from "react";
import { Star, Heart, MessageSquare, MoreVertical, Flag, Edit2, Loader2, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  ReviewResponse,
  ReviewReplyResponse,
  toggleReviewLike,
  toggleReplyLike,
  createReply,
  updateReply,
} from "@/services/review";
import ReportModal from "@/components/ReportModal";
import { ReportTargetType } from "@/services/report";

interface ReviewCardProps {
  review: ReviewResponse;
  currentUserId: number | null;
  canReply: boolean; // user has Returned this book
  onEditOwnReview?: () => void;
  isLoggedIn: boolean;
}

const REPLIES_INITIAL = 2;
const REPLIES_INCREMENT = 5;

export default function ReviewCard({ review: initial, currentUserId, canReply, onEditOwnReview, isLoggedIn }: ReviewCardProps) {
  const [review, setReview] = useState<ReviewResponse>(initial);
  const [showReplies, setShowReplies] = useState(false);
  const [visibleReplyCount, setVisibleReplyCount] = useState(REPLIES_INITIAL);
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [reportTarget, setReportTarget] = useState<{ type: ReportTargetType; id: number } | null>(null);
  const [menuOpenFor, setMenuOpenFor] = useState<number | "review" | null>(null);

  const [editingReplyId, setEditingReplyId] = useState<number | null>(null);
  const [editingReplyText, setEditingReplyText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  const handleToggleReviewLike = async () => {
    if (!isLoggedIn) {
      toast.error("Silakan login untuk menyukai ulasan.");
      return;
    }
    if (isLiking) return;
    setIsLiking(true);

    const prevLiked = review.hasLiked;
    const prevCount = review.likeCount;
    setReview({ ...review, hasLiked: !prevLiked, likeCount: prevCount + (prevLiked ? -1 : 1) });
    try {
      const result = await toggleReviewLike(review.id);
      setReview((r) => ({ ...r, hasLiked: result.liked, likeCount: result.totalLikes }));
    } catch (err) {
      setReview((r) => ({ ...r, hasLiked: prevLiked, likeCount: prevCount }));
      toast.error(err instanceof Error ? err.message : "Gagal");
    } finally {
      setIsLiking(false);
    }
  };

  const handleToggleReplyLike = async (replyId: number) => {
    if (!isLoggedIn) {
      toast.error("Silakan login untuk menyukai balasan.");
      return;
    }
    const target = review.replies.find((r) => r.id === replyId);
    if (!target) return;

    const prevLiked = target.hasLiked;
    const prevCount = target.likeCount;
    setReview({
      ...review,
      replies: review.replies.map((r) =>
        r.id === replyId ? { ...r, hasLiked: !prevLiked, likeCount: prevCount + (prevLiked ? -1 : 1) } : r
      ),
    });

    try {
      const result = await toggleReplyLike(replyId);
      setReview((rev) => ({
        ...rev,
        replies: rev.replies.map((r) =>
          r.id === replyId ? { ...r, hasLiked: result.liked, likeCount: result.totalLikes } : r
        ),
      }));
    } catch (err) {
      setReview((rev) => ({
        ...rev,
        replies: rev.replies.map((r) =>
          r.id === replyId ? { ...r, hasLiked: prevLiked, likeCount: prevCount } : r
        ),
      }));
      toast.error(err instanceof Error ? err.message : "Gagal");
    }
  };

  const handleSubmitReply = async () => {
    if (!replyText.trim()) return;
    setIsSubmittingReply(true);
    try {
      const newReply = await createReply(review.id, replyText.trim());
      setReview({ ...review, replies: [...review.replies, newReply] });
      setReplyText("");
      setShowReplyInput(false);
      setShowReplies(true);
      setVisibleReplyCount((c) => c + 1);
      toast.success("Balasan terkirim.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat balasan.");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const startEditReply = (reply: ReviewReplyResponse) => {
    setEditingReplyId(reply.id);
    setEditingReplyText(reply.content);
    setMenuOpenFor(null);
  };

  const handleSaveEditReply = async () => {
    if (!editingReplyId || !editingReplyText.trim()) return;
    setIsSavingEdit(true);
    try {
      const updated = await updateReply(editingReplyId, editingReplyText.trim());
      setReview({
        ...review,
        replies: review.replies.map((r) => (r.id === editingReplyId ? updated : r)),
      });
      setEditingReplyId(null);
      toast.success("Balasan diperbarui.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const isOwnReview = currentUserId === review.userId;
  const visibleReplies = review.replies.slice(0, visibleReplyCount);
  const remainingReplies = review.replies.length - visibleReplyCount;

  // ============= RENDER =============

  // If hidden by reports: show placeholder
  if (review.isHidden) {
    return (
      <div className="bg-zinc-900/40 border border-zinc-800 border-dashed rounded-xl p-4 italic text-zinc-600 text-sm">
        [Komentar disembunyikan menunggu peninjauan admin]
      </div>
    );
  }

  return (
    <>
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-white font-semibold text-sm">{review.userName}</span>
          <div className="flex items-center gap-2">
            <span className="text-zinc-600 text-xs">
              {formatDate(review.createdAt)}
              {review.isEdited && !review.isDeleted && <span className="ml-1 italic">(diedit)</span>}
            </span>
            {!review.isDeleted && isLoggedIn && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpenFor(menuOpenFor === "review" ? null : "review")}
                  className="text-zinc-500 hover:text-white transition p-1"
                >
                  <MoreVertical size={14} />
                </button>
                {menuOpenFor === "review" && (
                  <div className="absolute right-0 top-full mt-1 w-40 bg-[#161616] border border-zinc-800 rounded-lg shadow-2xl z-10 py-1">
                    {isOwnReview && onEditOwnReview && (
                      <button
                        onClick={() => {
                          setMenuOpenFor(null);
                          onEditOwnReview();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
                      >
                        <Edit2 size={12} /> Edit Ulasan
                      </button>
                    )}
                    {!isOwnReview && (
                      <button
                        onClick={() => {
                          setMenuOpenFor(null);
                          setReportTarget({ type: "Review", id: review.id });
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-xs text-red-400 hover:bg-zinc-800 hover:text-red-300"
                      >
                        <Flag size={12} /> Laporkan
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Rating Stars — sembunyikan jika review dihapus agar rating tidak dipakai untuk spam visual */}
        {!review.isDeleted && (
          <div className="flex items-center gap-0.5 mb-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                size={13}
                className={s <= review.rating ? "fill-[#C89B7B] text-[#C89B7B]" : "fill-zinc-700 text-zinc-700"}
              />
            ))}
          </div>
        )}

        {/* Content */}
        {review.isDeleted ? (
          <p className="text-zinc-600 text-sm italic">[Komentar dihapus oleh admin]</p>
        ) : (
          review.comment && <p className="text-zinc-400 text-sm leading-relaxed">{review.comment}</p>
        )}

        {/* Like + Reply Action Bar */}
        {!review.isDeleted && (
          <div className="flex items-center gap-4 mt-3 pt-2 border-t border-zinc-800/60">
            <button
              onClick={handleToggleReviewLike}
              disabled={isLiking}
              className={`flex items-center gap-1.5 text-xs transition ${
                review.hasLiked ? "text-red-400" : "text-zinc-500 hover:text-red-400"
              }`}
            >
              <Heart size={14} className={review.hasLiked ? "fill-red-400" : ""} />
              <span>{review.likeCount}</span>
            </button>

            {review.replies.length > 0 && (
              <button
                onClick={() => setShowReplies(!showReplies)}
                className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white transition"
              >
                <MessageSquare size={14} />
                <span>{review.replies.length} balasan</span>
              </button>
            )}

            {canReply && isLoggedIn && (
              <button
                onClick={() => {
                  setShowReplyInput(!showReplyInput);
                  setShowReplies(true);
                }}
                className="text-xs text-[#C89B7B] hover:text-white transition ml-auto"
              >
                {showReplyInput ? "Batal" : "Balas"}
              </button>
            )}
          </div>
        )}

        {/* Reply Input */}
        {showReplyInput && (
          <div className="mt-3 pl-4 border-l-2 border-zinc-800">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Tulis balasan..."
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#C89B7B] transition resize-none"
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-zinc-600">{replyText.length}/500</span>
              <button
                onClick={handleSubmitReply}
                disabled={isSubmittingReply || !replyText.trim()}
                className="flex items-center gap-1.5 bg-[#C89B7B] text-black text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-white transition disabled:opacity-50"
              >
                {isSubmittingReply ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                Kirim
              </button>
            </div>
          </div>
        )}

        {/* Replies List */}
        {showReplies && review.replies.length > 0 && (
          <div className="mt-3 space-y-2 pl-4 border-l-2 border-zinc-800">
            {visibleReplies.map((reply) => {
              if (reply.isHidden) {
                return (
                  <div key={reply.id} className="text-xs text-zinc-600 italic py-2">
                    [Balasan disembunyikan menunggu peninjauan]
                  </div>
                );
              }
              const isOwnReply = currentUserId === reply.userId;
              const isEditing = editingReplyId === reply.id;

              return (
                <div key={reply.id} className="bg-zinc-900/40 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-white text-xs font-semibold">{reply.userName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-600 text-[10px]">
                        {formatDate(reply.createdAt)}
                        {reply.isEdited && !reply.isDeleted && <span className="ml-1 italic">(diedit)</span>}
                      </span>
                      {!reply.isDeleted && !isEditing && isLoggedIn && (
                        <div className="relative">
                          <button
                            onClick={() => setMenuOpenFor(menuOpenFor === reply.id ? null : reply.id)}
                            className="text-zinc-500 hover:text-white transition p-1"
                          >
                            <MoreVertical size={12} />
                          </button>
                          {menuOpenFor === reply.id && (
                            <div className="absolute right-0 top-full mt-1 w-36 bg-[#161616] border border-zinc-800 rounded-lg shadow-2xl z-10 py-1">
                              {isOwnReply && (
                                <button
                                  onClick={() => startEditReply(reply)}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
                                >
                                  <Edit2 size={12} /> Edit
                                </button>
                              )}
                              {!isOwnReply && (
                                <button
                                  onClick={() => {
                                    setMenuOpenFor(null);
                                    setReportTarget({ type: "Reply", id: reply.id });
                                  }}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-xs text-red-400 hover:bg-zinc-800 hover:text-red-300"
                                >
                                  <Flag size={12} /> Laporkan
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {reply.isDeleted ? (
                    <p className="text-zinc-600 text-xs italic">[Balasan dihapus oleh admin]</p>
                  ) : isEditing ? (
                    <div>
                      <textarea
                        value={editingReplyText}
                        onChange={(e) => setEditingReplyText(e.target.value)}
                        maxLength={500}
                        rows={2}
                        className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-lg py-2 px-3 text-xs focus:outline-none focus:border-[#C89B7B] resize-none"
                      />
                      <div className="flex items-center gap-2 mt-1 justify-end">
                        <button
                          onClick={() => setEditingReplyId(null)}
                          className="text-zinc-400 hover:text-white text-xs px-2 py-1"
                        >
                          <X size={12} />
                        </button>
                        <button
                          onClick={handleSaveEditReply}
                          disabled={isSavingEdit || !editingReplyText.trim()}
                          className="bg-[#C89B7B] text-black text-xs font-semibold px-3 py-1 rounded-lg hover:bg-white transition disabled:opacity-50 flex items-center gap-1"
                        >
                          {isSavingEdit ? <Loader2 size={10} className="animate-spin" /> : "Simpan"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-zinc-400 text-xs leading-relaxed">{reply.content}</p>
                  )}

                  {!reply.isDeleted && !isEditing && (
                    <button
                      onClick={() => handleToggleReplyLike(reply.id)}
                      className={`flex items-center gap-1 mt-2 text-[11px] transition ${
                        reply.hasLiked ? "text-red-400" : "text-zinc-500 hover:text-red-400"
                      }`}
                    >
                      <Heart size={11} className={reply.hasLiked ? "fill-red-400" : ""} />
                      <span>{reply.likeCount}</span>
                    </button>
                  )}
                </div>
              );
            })}

            {remainingReplies > 0 && (
              <button
                onClick={() => setVisibleReplyCount((c) => c + REPLIES_INCREMENT)}
                className="text-xs text-[#C89B7B] hover:text-white transition mt-2"
              >
                Lihat {Math.min(remainingReplies, REPLIES_INCREMENT)} balasan lainnya...
              </button>
            )}
          </div>
        )}
      </div>

      <ReportModal
        isOpen={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type ?? "Review"}
        targetId={reportTarget?.id ?? 0}
      />
    </>
  );
}
