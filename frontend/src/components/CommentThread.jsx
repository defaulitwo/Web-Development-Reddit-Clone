import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/useApp.js";
import { shortTimeAgo } from "../utils/format.js";
import { idOf, userPath } from "../utils/helpers.js";
import Avatar from "./Avatar.jsx";
import { CommentIcon, EditIcon, TrashIcon } from "./Icons.jsx";
import VoteControls from "./VoteControls.jsx";

function CommentNode({
  node,
  depth = 0,
  postDeleted = false,
  isModerator = false,
  onReply,
  onEdit,
  onDelete,
  onVote,
}) {
  const { user, getVote, openAuthModal } = useApp();
  const commentId = idOf(node);
  const userVote = getVote("Comment", commentId);
  const isDeleted =
    Boolean(node.deletedBy) || node.body === "[deleted]" || node.body === "[removed]";
  const authorName = node.author?.username || "user";
  const isAuthor =
    Boolean(user) &&
    !isDeleted &&
    (String(idOf(node.author)) === String(user.id) ||
      authorName.toLowerCase() === String(user.username || "").toLowerCase());

  const [collapsed, setCollapsed] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editBody, setEditBody] = useState(node.body || "");
  const [editBusy, setEditBusy] = useState(false);

  const handleReplySubmit = async (event) => {
    event.preventDefault();
    const trimmed = replyBody.trim();
    if (!trimmed || replyBusy) return;
    setReplyBusy(true);
    try {
      await onReply(commentId, trimmed);
      setReplyBody("");
      setReplyOpen(false);
      setCollapsed(false);
    } finally {
      setReplyBusy(false);
    }
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const trimmed = editBody.trim();
    if (!trimmed || editBusy) return;
    setEditBusy(true);
    try {
      await onEdit(commentId, trimmed);
      setEditOpen(false);
    } finally {
      setEditBusy(false);
    }
  };

  return (
    <div className="relative">
      {/* Horizontal branch tick connecting from parent's vertical spine (Frame 8) */}
      {depth > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 -left-4 h-px w-4 bg-line"
        />
      )}

      <div className="flex gap-2.5">
        {/* Left Avatar Dot + Vertical Thread Spine */}
        <div className="flex flex-col items-center">
          <Avatar
            name={isDeleted ? "" : authorName}
            color={isDeleted ? "#787c7e" : "#38b6ff"}
            size="xs"
            className="mt-0.5"
          />
          {!collapsed && (node.children?.length > 0 || replyOpen) && (
            <button
              type="button"
              aria-label="Collapse thread"
              onClick={() => setCollapsed(true)}
              className="group/line mt-1 flex flex-1 justify-center px-1.5"
            >
              <span className="h-full w-[1.5px] bg-line transition-colors group-hover/line:bg-reddit" />
            </button>
          )}
        </div>

        {/* Right Comment Content */}
        <div className="min-w-0 flex-1 pb-3.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {isDeleted ? (
              <span className="font-semibold text-ink-muted">[deleted]</span>
            ) : (
              <Link
                to={userPath(authorName)}
                className="font-bold text-ink hover:text-reddit"
              >
                u/{authorName}
              </Link>
            )}
            <span className="text-ink-muted">- {shortTimeAgo(node.createdAt)}</span>
            {node.editedAt && !isDeleted && (
              <span className="italic text-ink-muted">(edited)</span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted hover:bg-hover hover:text-ink"
            >
              {collapsed
                ? `[+${1 + (node.children?.length || 0)} hidden]`
                : "[-]"}
            </button>
          </div>

          {!collapsed && (
            <>
              {editOpen ? (
                <form onSubmit={handleEditSubmit} className="mt-2 space-y-2">
                  <textarea
                    rows={3}
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    maxLength={10000}
                    className="w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditOpen(false);
                        setEditBody(node.body || "");
                      }}
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-hover"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!editBody.trim() || editBusy}
                      className="rounded-full bg-reddit px-3.5 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
                    >
                      {editBusy ? "Saving..." : "Save"}
                    </button>
                  </div>
                </form>
              ) : (
                <p
                  className={
                    isDeleted
                      ? "mt-1 text-sm italic text-ink-muted"
                      : "mt-1 whitespace-pre-line text-[14px] leading-relaxed text-ink"
                  }
                >
                  {isDeleted
                    ? node.deletedBy === "moderator"
                      ? "[removed by moderator]"
                      : "[deleted by author]"
                    : node.body}
                </p>
              )}

              {/* Comment Action Row matching Frame 8 */}
              {!editOpen && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <VoteControls
                    size="sm"
                    score={node.score}
                    userVote={userVote}
                    disabled={isDeleted || postDeleted}
                    onVote={(val) => onVote(node, val)}
                  />

                  {!isDeleted && !postDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          openAuthModal("login");
                          return;
                        }
                        setReplyOpen((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-ink"
                    >
                      <CommentIcon className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>
                  )}

                  {isAuthor && !postDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditBody(node.body || "");
                        setEditOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-ink"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  {(isAuthor || isModerator) && !isDeleted && !postDeleted && (
                    <button
                      type="button"
                      onClick={() => onDelete(commentId)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-soft transition-colors hover:bg-red-500/10 hover:text-red-500"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}

              {/* Inline Nested Reply Composer */}
              {replyOpen && (
                <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
                  <textarea
                    rows={3}
                    autoFocus
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={`Reply to u/${authorName}...`}
                    maxLength={10000}
                    className="w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyOpen(false);
                        setReplyBody("");
                      }}
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-hover"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!replyBody.trim() || replyBusy}
                      className="rounded-full bg-reddit px-3.5 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
                    >
                      {replyBusy ? "Posting..." : "Reply"}
                    </button>
                  </div>
                </form>
              )}

              {/* Nested Children */}
              {node.children?.length > 0 && (
                <div className="mt-3 space-y-1 pl-2">
                  {node.children.map((child) => (
                    <CommentNode
                      key={idOf(child)}
                      node={child}
                      depth={depth + 1}
                      postDeleted={postDeleted}
                      isModerator={isModerator}
                      onReply={onReply}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onVote={onVote}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CommentThread({
  tree = [],
  postDeleted = false,
  isModerator = false,
  onReply,
  onEdit,
  onDelete,
  onVote,
}) {
  if (!tree.length) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-elevated/50 px-4 py-8 text-center">
        <p className="text-sm font-semibold text-ink-soft">No comments yet</p>
        <p className="mt-1 text-xs text-ink-muted">
          Be the first to join the conversation.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tree.map((node) => (
        <CommentNode
          key={idOf(node)}
          node={node}
          depth={0}
          postDeleted={postDeleted}
          isModerator={isModerator}
          onReply={onReply}
          onEdit={onEdit}
          onDelete={onDelete}
          onVote={onVote}
        />
      ))}
    </div>
  );
}