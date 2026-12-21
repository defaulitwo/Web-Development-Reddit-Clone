import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { postsApi } from "../api/services.js";
import { useApp } from "../context/useApp.js";
import { compactNumber, timeAgo } from "../utils/format.js";
import { communityPath, idOf, postPath, userPath } from "../utils/helpers.js";
import Avatar from "./Avatar.jsx";
import { CommentIcon, EditIcon, TrashIcon } from "./Icons.jsx";
import VoteControls from "./VoteControls.jsx";
import { PostSummaryPanel, SummarizeButton, usePostSummary, } from "./PostSummarySection.jsx";

export default function PostCard({
  post,
  showCommunity = true,
  onPostUpdated,
}) {
  const {
    user,
    getVote,
    castPostVote,
    resolveCommunity,
    bumpFeed,
    notify,
  } = useApp();

  const navigate = useNavigate();
  const postId = idOf(post);
  const userVote = getVote("Post", postId);
  const isDeleted = Boolean(post?.deletedBy);

  const commName = post?.community?.name || "community";
  const commDetails = resolveCommunity(commName);
  const authorName = post?.author?.username || "unknown";
  const targetUrl = postPath(post);

  const isAuthor =
    Boolean(user) &&
    !isDeleted &&
    (String(idOf(post?.author)) === String(user.id) ||
      authorName.toLowerCase() === String(user.username || "").toLowerCase());

  const isModerator =
    Boolean(user) &&
    !isDeleted &&
    Array.isArray(commDetails?.moderators) &&
    commDetails.moderators.some((modId) => String(idOf(modId)) === String(user.id));

  const canDelete = isAuthor || isModerator;

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post?.title || "");
  const [editBody, setEditBody] = useState(post?.body || "");
  const [saving, setSaving] = useState(false);
  const summaryCtrl = usePostSummary(post);
  const handleVote = async (nextValue) => {
    try {
      const result = await castPostVote(post, nextValue);
      if (result && onPostUpdated) {
        onPostUpdated({ ...post, score: result.score });
      }
    } catch {
      // handled in castPostVote
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!editTitle.trim() || saving) return;
    setSaving(true);
    try {
      const updated = await postsApi.update(postId, {
        title: editTitle.trim(),
        body: editBody.trim(),
      });
      onPostUpdated?.({
        ...post,
        title: updated.title ?? editTitle.trim(),
        body: updated.body ?? editBody.trim(),
        editedAt: updated.editedAt || new Date().toISOString(),
      });
      setEditing(false);
      notify("Post updated!");
    } catch (err) {
      notify(err?.message || "Could not update post.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!window.confirm("Delete this post?")) return;
    try {
      await postsApi.remove(postId);
      const deletedBy = isAuthor ? "author" : "moderator";
      onPostUpdated?.({ ...post, body: "[deleted]", deletedBy });
      bumpFeed();
      notify("Post deleted.", "info");
    } catch (err) {
      notify(err?.message || "Could not delete post.", "error");
    }
  };

  const handleCardClick = (event) => {
    if (editing || event.target.closest("a, button, input, textarea, form")) return;
    navigate(targetUrl);
  };

  return (
    <article
      onClick={handleCardClick}
      className="group cursor-pointer rounded-2xl border border-line bg-surface p-5 shadow-card transition-colors duration-150 hover:border-ink-muted/50 sm:p-6"
    >
      {/* Header metadata: c/community_name on global feed, u/user_name in community & profile */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
        {showCommunity ? (
          <>
            <Link
              to={communityPath(commName)}
              className="inline-flex items-center gap-2 font-bold text-ink-soft transition-colors hover:text-reddit"
            >
              <Avatar name={commName} src={commDetails?.icon} size="xs" />
              <span>c/{commName}</span>
            </Link>
            <span aria-hidden="true">-</span>
            <span>{timeAgo(post.createdAt)}</span>
          </>
        ) : (
          <>
            <Link
              to={userPath(authorName)}
              className="inline-flex items-center gap-2 font-bold text-ink-soft transition-colors hover:text-reddit"
            >
              <Avatar name={authorName} size="xs" />
              <span>u/{authorName}</span>
            </Link>
            <span aria-hidden="true">-</span>
            <span>{timeAgo(post.createdAt)}</span>
          </>
        )}

        {post.editedAt && !isDeleted && <span className="italic">(edited)</span>}
      </div>

      {/* Inline Editor or Title + Body */}
      {editing ? (
        <form onSubmit={handleSaveEdit} className="mb-3 space-y-2.5">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            maxLength={300}
            className="h-10 w-full rounded-xl border border-line bg-elevated px-3 font-serif text-lg font-bold text-ink focus:border-reddit focus:bg-surface focus:outline-none"
          />
          <textarea
            rows={4}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            maxLength={40000}
            className="w-full rounded-xl border border-line bg-elevated p-3 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!editTitle.trim() || saving}
              className="rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <h2 className="mb-2 font-serif text-xl font-bold leading-snug text-ink transition-colors group-hover:text-reddit sm:text-[22px]">
            <Link to={targetUrl} className="focus-visible:outline-none">
              {post.title}
            </Link>
          </h2>

          {isDeleted ? (
            <p className="mb-4 rounded-xl bg-elevated px-3 py-2 text-sm italic text-ink-muted">
              [post deleted by {post.deletedBy}]
            </p>
          ) : (
            post.body && (
              <p className="mb-4 line-clamp-4 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-soft">
                {post.body}
              </p>
            )
          )}
        </>
      )}

      {/* Action Footer matching Prototype Frames 2, 4, and 9 */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <VoteControls
          score={post.score}
          userVote={userVote}
          disabled={isDeleted}
          onVote={handleVote}
        />

        <Link
          to={`${targetUrl}#comments`}
          className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-hover"
        >
          <CommentIcon className="h-4 w-4 text-ink-soft" />
          <span>{compactNumber(post.commentCount || 0)}</span>
        </Link>

        <SummarizeButton
          open={summaryCtrl.open}
          loading={summaryCtrl.loading}
          disabled={isDeleted}
          onClick={summaryCtrl.toggleSummarize}
        />

        {isAuthor && !editing && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setEditTitle(post.title || "");
              setEditBody(post.body || "");
              setEditing(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-ink"
          >
            <EditIcon className="h-4 w-4" />
            <span>Edit</span>
          </button>
        )}

        {canDelete && !editing && (
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-red-500/10 hover:text-red-500"
          >
            <TrashIcon className="h-4 w-4" />
            <span>Delete</span>
          </button>
        )}
      </div>
      <PostSummaryPanel
        open={summaryCtrl.open}
        loading={summaryCtrl.loading}
        summary={summaryCtrl.summary}
        onClose={() => summaryCtrl.setOpen(false)}
      />
    </article>
  );
}