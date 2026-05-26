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
  canReply: boolean;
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
  const initialLetter = (review.userName || "?").charAt(0).toUpperCase();

  // Hidden by reports
  if (review.isHidden) {
    return (
      <div className="border border-dashed border-hairline bg-bg-2 px-5 py-4 font-serif italic text-ink-3 text-sm">
        [Komentar disembunyikan menunggu peninjauan admin]
      </div>
    );
  }

  return (
    <>
      <article className="border border-hairline bg-bg-2 hover:border-accent/40 transition-colors">
        {/* HEADER */}
        <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 w-9 h-9 bg-accent-soft border border-accent/30 flex items-center justify-center font-serif text-accent text-sm">
              {initialLetter}
            </div>
            <div className="min-w-0">
              <div className="font-serif text-ink text-[15px] leading-tight truncate">
                {review.userName}
              </div>
              <div className="font-mono text-[10px] tracking-[1.5px] uppercase text-ink-3 mt-0.5">
                {formatDate(review.createdAt)}
                {review.isEdited && !review.isDeleted && (
                  <span className="ml-2 italic normal-case tracking-normal">(diedit)</span>
                )}
              </div>
            </div>
          </div>

          {!review.isDeleted && isLoggedIn && (
            <div className="relative shrink-0">
              <button
                onClick={() => setMenuOpenFor(menuOpenFor === "review" ? null : "review")}
                className="text-ink-3 hover:text-accent transition-colors p-1"
              >
                <MoreVertical size={14} />
              </button>
              {menuOpenFor === "review" && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-bg-3 border border-hairline shadow-2xl z-10">
                  {isOwnReview && onEditOwnReview && (
                    <button
                      onClick={() => {
                        setMenuOpenFor(null);
                        onEditOwnReview();
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2.5 font-mono text-[10px] tracking-[1.5px] uppercase text-ink-2 hover:bg-accent-soft hover:text-accent"
                    >
                      <Edit2 size={11} /> Edit Ulasan
                    </button>
                  )}
                  {!isOwnReview && (
                    <button
                      onClick={() => {
                        setMenuOpenFor(null);
                        setReportTarget({ type: "Review", id: review.id });
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2.5 font-mono text-[10px] tracking-[1.5px] uppercase text-red-400 hover:bg-red-500/10"
                    >
                      <Flag size={11} /> Laporkan
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* RATING */}
        {!review.isDeleted && (
          <div className="px-5 flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={13}
                  className={s <= review.rating ? "fill-accent text-accent" : "fill-hairline text-hairline"}
                />
              ))}
            </div>
            <span className="font-mono text-[10px] tracking-[1.5px] uppercase text-ink-3">
              {review.rating}/5
            </span>
          </div>
        )}

        {/* CONTENT */}
        <div className="px-5 py-4">
          {review.isDeleted ? (
            <p className="font-serif italic text-ink-3 text-sm">[Komentar dihapus oleh admin]</p>
          ) : (
            review.comment && (
              <p className="font-serif text-ink-2 text-[15px] leading-[1.7]">{review.comment}</p>
            )
          )}
        </div>

        {/* ACTION BAR */}
        {!review.isDeleted && (
          <div className="flex items-center gap-5 px-5 py-3 border-t border-hairline">
            <button
              onClick={handleToggleReviewLike}
              disabled={isLiking}
              className={`flex items-center gap-1.5 font-mono text-[10px] tracking-[1.5px] uppercase transition-colors ${
                review.hasLiked ? "text-red-400" : "text-ink-3 hover:text-red-400"
              }`}
            >
              <Heart size={13} className={review.hasLiked ? "fill-red-400" : ""} />
              <span>{review.likeCount}</span>
            </button>

            {review.replies.length > 0 && (
              <button
                onClick={() => setShowReplies(!showReplies)}
                className="flex items-center gap-1.5 font-mono text-[10px] tracking-[1.5px] uppercase text-ink-3 hover:text-accent transition-colors"
              >
                <MessageSquare size={13} />
                <span>{review.replies.length} balasan</span>
              </button>
            )}

            {canReply && isLoggedIn && (
              <button
                onClick={() => {
                  setShowReplyInput(!showReplyInput);
                  setShowReplies(true);
                }}
                className="ml-auto font-mono text-[10px] tracking-[1.5px] uppercase text-accent hover:text-ink transition-colors"
              >
                {showReplyInput ? "Batal" : "Balas"}
              </button>
            )}
          </div>
        )}

        {/* REPLY INPUT */}
        {showReplyInput && (
          <div className="px-5 py-4 border-t border-hairline bg-bg-3/40">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Tulis balasan…"
              className="w-full bg-bg border border-hairline text-ink px-3 py-2 text-sm focus:outline-none focus:border-accent transition-colors resize-none font-serif"
            />
            <div className="flex items-center justify-between mt-2">
              <span className="font-mono text-[10px] tracking-[1.5px] uppercase text-ink-3">
                {replyText.length}/500
              </span>
              <button
                onClick={handleSubmitReply}
                disabled={isSubmittingReply || !replyText.trim()}
                className="flex items-center gap-1.5 bg-accent text-bg font-mono text-[10px] tracking-[2px] uppercase px-4 py-2 hover:bg-ink transition-colors disabled:opacity-50"
              >
                {isSubmittingReply ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />}
                Kirim
              </button>
            </div>
          </div>
        )}

        {/* REPLIES LIST */}
        {showReplies && review.replies.length > 0 && (
          <div className="px-5 pb-5 pt-1 space-y-3 border-t border-hairline">
            {visibleReplies.map((reply) => {
              if (reply.isHidden) {
                return (
                  <div key={reply.id} className="font-serif italic text-ink-3 text-xs pl-4 border-l border-hairline py-2">
                    [Balasan disembunyikan menunggu peninjauan]
                  </div>
                );
              }
              const isOwnReply = currentUserId === reply.userId;
              const isEditing = editingReplyId === reply.id;
              const replyInitial = (reply.userName || "?").charAt(0).toUpperCase();

              return (
                <div key={reply.id} className="pl-4 border-l border-accent/30 mt-3">
                  <div className="flex items-center justify-between mb-1.5 gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="shrink-0 w-6 h-6 bg-accent-soft border border-accent/30 flex items-center justify-center font-serif text-accent text-[11px]">
                        {replyInitial}
                      </div>
                      <span className="font-serif text-ink text-[13px] truncate">{reply.userName}</span>
                      <span className="font-mono text-[9px] tracking-[1.5px] uppercase text-ink-3">
                        {formatDate(reply.createdAt)}
                        {reply.isEdited && !reply.isDeleted && (
                          <span className="ml-1.5 italic normal-case tracking-normal">(diedit)</span>
                        )}
                      </span>
                    </div>
                    {!reply.isDeleted && !isEditing && isLoggedIn && (
                      <div className="relative shrink-0">
                        <button
                          onClick={() => setMenuOpenFor(menuOpenFor === reply.id ? null : reply.id)}
                          className="text-ink-3 hover:text-accent transition-colors p-1"
                        >
                          <MoreVertical size={12} />
                        </button>
                        {menuOpenFor === reply.id && (
                          <div className="absolute right-0 top-full mt-1 w-36 bg-bg-3 border border-hairline shadow-2xl z-10">
                            {isOwnReply && (
                              <button
                                onClick={() => startEditReply(reply)}
                                className="flex items-center gap-2 w-full px-3 py-2 font-mono text-[10px] tracking-[1.5px] uppercase text-ink-2 hover:bg-accent-soft hover:text-accent"
                              >
                                <Edit2 size={11} /> Edit
                              </button>
                            )}
                            {!isOwnReply && (
                              <button
                                onClick={() => {
                                  setMenuOpenFor(null);
                                  setReportTarget({ type: "Reply", id: reply.id });
                                }}
                                className="flex items-center gap-2 w-full px-3 py-2 font-mono text-[10px] tracking-[1.5px] uppercase text-red-400 hover:bg-red-500/10"
                              >
                                <Flag size={11} /> Laporkan
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {reply.isDeleted ? (
                    <p className="font-serif italic text-ink-3 text-xs">[Balasan dihapus oleh admin]</p>
                  ) : isEditing ? (
                    <div>
                      <textarea
                        value={editingReplyText}
                        onChange={(e) => setEditingReplyText(e.target.value)}
                        maxLength={500}
                        rows={2}
                        className="w-full bg-bg border border-hairline text-ink px-3 py-2 text-xs focus:outline-none focus:border-accent resize-none font-serif"
                      />
                      <div className="flex items-center gap-2 mt-1.5 justify-end">
                        <button
                          onClick={() => setEditingReplyId(null)}
                          className="text-ink-3 hover:text-ink p-1.5 transition-colors"
                        >
                          <X size={12} />
                        </button>
                        <button
                          onClick={handleSaveEditReply}
                          disabled={isSavingEdit || !editingReplyText.trim()}
                          className="bg-accent text-bg font-mono text-[10px] tracking-[2px] uppercase px-3 py-1.5 hover:bg-ink transition-colors disabled:opacity-50 flex items-center gap-1"
                        >
                          {isSavingEdit ? <Loader2 size={10} className="animate-spin" /> : "Simpan"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="font-serif text-ink-2 text-[13px] leading-relaxed">{reply.content}</p>
                  )}

                  {!reply.isDeleted && !isEditing && (
                    <button
                      onClick={() => handleToggleReplyLike(reply.id)}
                      className={`flex items-center gap-1 mt-2 font-mono text-[9px] tracking-[1.5px] uppercase transition-colors ${
                        reply.hasLiked ? "text-red-400" : "text-ink-3 hover:text-red-400"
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
                className="font-mono text-[10px] tracking-[1.5px] uppercase text-accent hover:text-ink transition-colors mt-2 pl-4"
              >
                Lihat {Math.min(remainingReplies, REPLIES_INCREMENT)} balasan lainnya →
              </button>
            )}
          </div>
        )}
      </article>

      <ReportModal
        isOpen={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type ?? "Review"}
        targetId={reportTarget?.id ?? 0}
      />
    </>
  );
}
