"use client";

import { useState } from "react";
import { Heart, Share2 } from "lucide-react";
import ShareModal from "@/components/affiliate/ShareModal";

type SocialPostActionsProps = {
  postId: string;
  title: string;
  likeCount: number | null;
  commentCount: number | null;
  likedByMe: boolean | null;
};

type LikeResponse = {
  success?: boolean;
  liked?: boolean;
  likeCount?: number | null;
  commentCount?: number | null;
  error?: string;
};

export default function SocialPostActions({
  postId,
  title,
  likeCount: initialLikeCount,
  commentCount: initialCommentCount,
  likedByMe: initialLikedByMe,
}: SocialPostActionsProps) {
  const [liked, setLiked] = useState<boolean | null>(initialLikedByMe);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [commentCount, setCommentCount] = useState(initialCommentCount);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  async function toggleLike() {
    if (saving) return;

    const previousLiked = liked === true;
    const previousCount = likeCount;
    const nextLiked = !previousLiked;

    setSaving(true);
    setError(null);
    setLiked(nextLiked);
    setLikeCount(previousCount === null ? null : Math.max(0, previousCount + (nextLiked ? 1 : -1)));

    try {
      const response = await fetch("/api/social/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, liked: nextLiked }),
      });
      const result = await response.json().catch(() => ({})) as LikeResponse;

      if (!response.ok || result.success !== true || typeof result.liked !== "boolean") {
        throw new Error(result.error || "No fue posible actualizar tu reacción.");
      }

      setLiked(result.liked);
      if (typeof result.likeCount === "number" && Number.isFinite(result.likeCount)) {
        setLikeCount(Math.max(0, result.likeCount));
      }
      if (typeof result.commentCount === "number" && Number.isFinite(result.commentCount)) {
        setCommentCount(Math.max(0, result.commentCount));
      }
    } catch (caught) {
      setLiked(previousLiked);
      setLikeCount(previousCount);
      setError(caught instanceof Error ? caught.message : "No fue posible actualizar tu reacción.");
    } finally {
      setSaving(false);
    }
  }

  function openShare() {
    setShareUrl(
      window.location.origin +
      "/social?postId=" + encodeURIComponent(postId) +
      "#post-" + encodeURIComponent(postId),
    );
    setShareOpen(true);
  }

  return (
    <div className="mt-5 border-t border-[var(--border)] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)]" aria-live="polite">
          <span>{likeCount === null ? "—" : likeCount.toLocaleString("es-ES")} Me gusta</span>
          <span aria-hidden="true">·</span>
          <span>{commentCount === null ? "—" : commentCount.toLocaleString("es-ES")} comentarios</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleLike}
            disabled={saving}
            aria-pressed={liked ?? undefined}
            aria-label={liked === true ? "Quitar Me gusta" : "Me gusta"}
            className={
              "inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-wait disabled:opacity-60 " +
              (liked === true
                ? "border-rose-300/50 bg-rose-50 text-rose-700"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]")
            }
          >
            <Heart className={"size-4 " + (liked === true ? "fill-current" : "")} aria-hidden="true" />
            {saving ? "Guardando…" : liked === true ? "Te gusta" : "Me gusta"}
          </button>
          <button
            type="button"
            onClick={openShare}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--foreground)] transition hover:bg-[var(--surface-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <Share2 className="size-4" aria-hidden="true" />
            Compartir
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-xs font-medium text-rose-700">{error}</p>}
      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        url={shareUrl}
        title={title || "Publicación de CREDI"}
        description="Mira esta publicación en CREDI."
      />
    </div>
  );
}
