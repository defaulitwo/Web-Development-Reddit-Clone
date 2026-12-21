import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { asList, commentsApi, postsApi } from "../api/services.js";
import Avatar from "../components/Avatar.jsx";
import CommentThread from "../components/CommentThread.jsx";
import {
  ClockIcon,
  CommentIcon,
  EditIcon,
  RocketLogoIcon,
  TrashIcon,
} from "../components/Icons.jsx";
import {
  PostSummaryPanel,
  SummarizeButton,
  usePostSummary,
} from "../components/PostSummarySection.jsx";
import VoteControls from "../components/VoteControls.jsx";
import { useApp } from "../context/useApp.js";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll.js";
import { compactNumber, timeAgo } from "../utils/format.js";
import {
  buildCommentTree,
  cn,
  communityPath,
  idOf,
  userPath,
} from "../utils/helpers.js";

export default function PostDetailPage() {
  const { postId = "", communityName = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const {
    user,
    resolveCommunity,
    rememberCommunities,
    getVote,
    castPostVote,
    castCommentVote,
    setPageContext,
    openAuthModal,
    bumpFeed,
    notify,
  } = useApp();

  const [commentSort, setCommentSort] = useState("best");
  const backendSort = commentSort === "best" ? "top" : "new";
  const queryKey = `${postId}:${backendSort}`;

  const [apiState, setApiState] = useState({
    key: "",
    post: null,
    comments: [],
    nextCursor: null,
    error: "",
  });
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);

  // "Join the conversation" composer
  const [commentDraft, setCommentDraft] = useState("");
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // Post editing state
  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [savingPost, setSavingPost] = useState(false);

  const commentInputRef = useRef(null);

  const focusCommentComposer = useCallback(() => {
    setComposerExpanded(true);
    window.setTimeout(() => {
      commentInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      commentInputRef.current?.focus();
    }, 40);
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([
      postsApi.get(postId),
      commentsApi.list(postId, { sort: backendSort, limit: 15 }),
    ])
      .then(([fetchedPost, commentData]) => {
        if (!active) return;
        if (fetchedPost?.community?.name) {
          rememberCommunities([fetchedPost.community]);
        }
        setApiState({
          key: queryKey,
          post: fetchedPost,
          comments: asList(commentData),
          nextCursor: commentData?.pagination?.hasNextPage
            ? commentData.pagination.after
            : null,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setApiState({
          key: queryKey,
          post: null,
          comments: [],
          nextCursor: null,
          error: err?.message || "Could not load this post.",
        });
      });

    return () => {
      active = false;
    };
  }, [backendSort, postId, queryKey, rememberCommunities]);

  const loading = apiState.key !== queryKey && !apiState.post;
  const post = apiState.post;
  const comments = apiState.comments;
  const nextCursor = apiState.key === queryKey ? apiState.nextCursor : null;
  const error = apiState.key === queryKey ? apiState.error : "";
  const summaryCtrl = usePostSummary(post);

  const handleLoadMoreComments = useCallback(async () => {
    if (!nextCursor || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const data = await commentsApi.list(postId, {
        sort: backendSort,
        limit: 15,
        after: nextCursor,
      });
      const more = asList(data);
      setApiState((prev) => {
        const seen = new Set(prev.comments.map((c) => idOf(c)));
        return {
          ...prev,
          comments: [...prev.comments, ...more.filter((c) => !seen.has(idOf(c)))],
          nextCursor: data?.pagination?.hasNextPage ? data.pagination.after : null,
        };
      });
    } finally {
      setLoadingMoreComments(false);
    }
  }, [backendSort, loadingMoreComments, nextCursor, postId]);

  const commentsSentinelRef = useInfiniteScroll({
    hasMore: Boolean(nextCursor),
    loading: loading || loadingMoreComments,
    onLoadMore: handleLoadMoreComments,
  });

  useEffect(() => {
    if (!loading && post && location.hash === "#comments") {
      commentInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [loading, location.hash, post]);

  const updateLivePost = useCallback((updater) => {
    setApiState((prev) => ({
      ...prev,
      post: prev.post ? updater(prev.post) : prev.post,
    }));
  }, []);

  const updateLiveComments = useCallback((updater) => {
    setApiState((prev) => ({
      ...prev,
      comments: updater(prev.comments),
    }));
  }, []);

  const handleVotePost = useCallback(
    async (nextValue) => {
      if (!post) return;
      try {
        const res = await castPostVote(post, nextValue);
        if (res) {
          updateLivePost((prev) => ({ ...prev, score: res.score }));
        }
      } catch {
        // toast already shown
      }
    },
    [castPostVote, post, updateLivePost],
  );

  const commName = post?.community?.name || communityName || "community";
  const resolvedCommunity = resolveCommunity(commName) || post?.community || null;

  // Register live Post context with the Reactive Right Sidebar
  useEffect(() => {
    setPageContext({
      mode: "post",
      post,
      community: resolvedCommunity,
      onFocusComment: focusCommentComposer,
      onVotePost: handleVotePost,
    });
  }, [focusCommentComposer, handleVotePost, post, resolvedCommunity, setPageContext]);

  const handleStartEditPost = () => {
    if (!post) return;
    setEditTitle(post.title || "");
    setEditBody(post.body || "");
    setEditingPost(true);
  };

  const handleDeletePost = async () => {
    if (!post) return;
    if (!window.confirm("Delete this post? Comments will remain visible under [deleted].")) {
      return;
    }

    try {
      await postsApi.remove(idOf(post));
      const isAuthorUser =
        Boolean(user) && String(idOf(post.author)) === String(user.id);
      updateLivePost((prev) => ({
        ...prev,
        body: "[deleted]",
        deletedBy: isAuthorUser ? "author" : "moderator",
      }));
      bumpFeed();
      notify("Post deleted.", "info");
    } catch (err) {
      notify(err?.message || "Could not delete post.", "error");
    }
  };

  const handleSavePostEdits = async (event) => {
    event.preventDefault();
    if (!post || !editTitle.trim()) return;
    setSavingPost(true);
    try {
      const updated = await postsApi.update(idOf(post), {
        title: editTitle.trim(),
        body: editBody.trim(),
      });
      updateLivePost((prev) => ({
        ...prev,
        title: updated.title ?? editTitle.trim(),
        body: updated.body ?? editBody.trim(),
        editedAt: updated.editedAt || new Date().toISOString(),
      }));
      setEditingPost(false);
      bumpFeed();
      notify("Post updated!");
    } catch (err) {
      notify(err?.message || "Failed to update post.", "error");
    } finally {
      setSavingPost(false);
    }
  };

  /* --------------------------- Comment handlers -------------------------- */
  const handleAddComment = async (parentId, bodyText) => {
    if (!user) {
      openAuthModal("login");
      return;
    }

    try {
      const created = await commentsApi.create(idOf(post), {
        body: bodyText,
        parent: parentId || undefined,
      });
      const hydrated = {
        ...created,
        author:
          typeof created.author === "object" && created.author?.username
            ? created.author
            : { _id: user.id, username: user.username },
      };
      updateLiveComments((prev) => [...prev, hydrated]);
      updateLivePost((prev) => ({
        ...prev,
        commentCount: (prev.commentCount || 0) + 1,
      }));
      notify("Comment posted!");
    } catch (err) {
      notify(err?.message || "Could not post comment.", "error");
      throw err;
    }
  };

  const handleTopLevelSubmit = async (event) => {
    event.preventDefault();
    const trimmed = commentDraft.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await handleAddComment(null, trimmed);
      setCommentDraft("");
      setComposerExpanded(false);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleEditComment = async (commentId, newBody) => {
    try {
      const updated = await commentsApi.update(commentId, newBody);
      updateLiveComments((prev) =>
        prev.map((c) =>
          idOf(c) === commentId
            ? {
              ...c,
              body: updated.body ?? newBody,
              editedAt: updated.editedAt || new Date().toISOString(),
            }
            : c,
        ),
      );
      notify("Comment updated!");
    } catch (err) {
      notify(err?.message || "Could not update comment.", "error");
      throw err;
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;

    try {
      await commentsApi.remove(commentId);
      const target = comments.find((c) => idOf(c) === commentId);
      const isCommentAuthor =
        Boolean(user) &&
        target &&
        (String(idOf(target.author)) === String(user.id) ||
          (target.author?.username || "").toLowerCase() ===
          String(user.username || "").toLowerCase());
      const deletedBy = isCommentAuthor ? "author" : "moderator";
      updateLiveComments((prev) =>
        prev.map((c) =>
          idOf(c) === commentId
            ? {
              ...c,
              body: isCommentAuthor ? "[deleted]" : "[removed]",
              deletedBy,
            }
            : c,
        ),
      );
      notify(
        isCommentAuthor ? "Comment deleted." : "Comment removed by moderator.",
        "info",
      );
    } catch (err) {
      notify(err?.message || "Could not delete comment.", "error");
    }
  };

  const handleVoteComment = async (commentNode, nextValue) => {
    const cid = idOf(commentNode);
    try {
      const res = await castCommentVote(commentNode, nextValue);
      if (res) {
        updateLiveComments((prev) =>
          prev.map((c) => (idOf(c) === cid ? { ...c, score: res.score } : c)),
        );
      }
    } catch {
      // toast already shown
    }
  };

  const commentTree = useMemo(
    () => buildCommentTree(comments, commentSort),
    [commentSort, comments],
  );

  if (loading) {
    return (
      <div className="animate-pulse rounded-2xl border border-line bg-surface p-6 shadow-card">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-elevated" />
          <div className="space-y-1.5">
            <div className="h-3 w-40 rounded bg-elevated" />
            <div className="h-2.5 w-24 rounded bg-elevated" />
          </div>
        </div>
        <div className="mb-3 h-7 w-3/4 rounded bg-elevated" />
        <div className="mb-6 h-24 w-full rounded bg-elevated" />
        <div className="h-10 w-full rounded-xl bg-elevated" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="font-serif text-xl font-bold text-ink">
          {error || "Post not found"}
        </h1>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-4 rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white hover:bg-reddit-hover"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const isDeleted = Boolean(post.deletedBy);
  const authorName = post.author?.username || "unknown";
  const isAuthor =
    Boolean(user) &&
    !isDeleted &&
    (String(idOf(post.author)) === String(user.id) ||
      authorName.toLowerCase() === String(user.username || "").toLowerCase());
  const isModerator =
    Boolean(user) &&
    !isDeleted &&
    (String(idOf(resolvedCommunity?.creator)) === String(user.id) ||
      (Array.isArray(resolvedCommunity?.moderators) &&
        resolvedCommunity.moderators.some((modId) => String(idOf(modId)) === String(user.id))));
  const canDelete = isAuthor || isModerator;
  const userVote = getVote("Post", idOf(post));

  return (
    /* Single unified Post + Conversation card matching Prototype Frame 8 */
    <article className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
      {/* Two-line Post Metadata Header */}
      <div className="mb-3 flex items-center gap-3">
        <Link to={communityPath(commName)}>
          <Avatar
            name={commName}
            src={resolvedCommunity?.icon}
            color="#cb6ce6"
            size="md"
          />
        </Link>
        <div className="min-w-0 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to={communityPath(commName)}
              className="font-bold text-ink-soft hover:text-reddit"
            >
              c/{commName}
            </Link>
            <span className="text-ink-muted">- {timeAgo(post.createdAt)}</span>
            {post.editedAt && !isDeleted && (
              <span className="italic text-ink-muted">(edited)</span>
            )}
          </div>
          <Link
            to={userPath(authorName)}
            className="block truncate text-ink-muted hover:text-ink"
          >
            u/{authorName}
          </Link>
        </div>
      </div>

      {/* Post Title & Body (or Inline Edit Form) */}
      {editingPost ? (
        <form onSubmit={handleSavePostEdits} className="my-4 space-y-3">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            maxLength={300}
            className="h-11 w-full rounded-xl border border-line bg-elevated px-3.5 font-serif text-lg font-bold text-ink focus:border-reddit focus:bg-surface focus:outline-none"
          />
          <textarea
            rows={6}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            maxLength={40000}
            className="w-full rounded-xl border border-line bg-elevated p-3.5 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingPost(false)}
              className="rounded-full px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!editTitle.trim() || savingPost}
              className="rounded-full bg-reddit px-5 py-2 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
            >
              {savingPost ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <h1 className="mb-3 font-serif text-2xl font-bold leading-snug text-ink sm:text-[27px]">
            {post.title}
          </h1>

          {isDeleted ? (
            <p className="mb-5 rounded-xl bg-elevated px-4 py-3 text-sm italic text-ink-muted">
              [This post was deleted by {post.deletedBy}]
            </p>
          ) : (
            post.body && (
              <div className="mb-5 whitespace-pre-line text-[15px] leading-relaxed text-ink">
                {post.body}
              </div>
            )
          )}
        </>
      )}

      {/* Post Action Bar matching Prototype Frame 8 */}
      <div className="flex flex-wrap items-center gap-2 pb-5">
        <VoteControls
          score={post.score}
          userVote={userVote}
          disabled={isDeleted}
          onVote={handleVotePost}
        />

        <button
          type="button"
          onClick={focusCommentComposer}
          className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-hover"
        >
          <CommentIcon className="h-4 w-4 text-ink-soft" />
          <span>{compactNumber(post.commentCount ?? comments.length)}</span>
        </button>

        <SummarizeButton
          open={summaryCtrl.open}
          loading={summaryCtrl.loading}
          disabled={isDeleted}
          onClick={summaryCtrl.toggleSummarize}
        />

        {isAuthor && !editingPost && (
          <button
            type="button"
            onClick={handleStartEditPost}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-ink"
          >
            <EditIcon className="h-4 w-4" />
            <span>Edit</span>
          </button>
        )}

        {canDelete && !editingPost && (
          <button
            type="button"
            onClick={handleDeletePost}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-red-500/10 hover:text-red-500"
          >
            <TrashIcon className="h-4 w-4" />
            <span>Delete</span>
          </button>
        )}
      </div>

      <div className="mb-4">
        <PostSummaryPanel
          open={summaryCtrl.open}
          loading={summaryCtrl.loading}
          summary={summaryCtrl.summary}
          onClose={() => summaryCtrl.setOpen(false)}
        />
      </div>

      {/* "Join the conversation" Composer */}
      <div id="comments" className="mb-6">
        {isDeleted ? (
          <div className="rounded-xl border border-line bg-elevated px-4 py-3 text-xs text-ink-muted">
            New comments are disabled because this post was deleted.
          </div>
        ) : (
          <form
            onSubmit={handleTopLevelSubmit}
            className={cn(
              "overflow-hidden rounded-xl border transition-colors",
              composerExpanded
                ? "border-reddit bg-surface"
                : "border-line bg-surface hover:border-ink-muted",
            )}
          >
            <textarea
              ref={commentInputRef}
              rows={composerExpanded ? 3 : 1}
              value={commentDraft}
              onFocus={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                setComposerExpanded(true);
              }}
              onChange={(e) => setCommentDraft(e.target.value)}
              maxLength={10000}
              placeholder="Join the conversation"
              className="w-full resize-none bg-transparent px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {composerExpanded && (
              <div className="flex items-center justify-between border-t border-line bg-elevated px-3 py-2">
                <span className="text-[11px] text-ink-muted">
                  Commenting as <strong className="text-ink">u/{user?.username}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setComposerExpanded(false);
                      setCommentDraft("");
                    }}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-hover"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!commentDraft.trim() || submittingComment}
                    className="rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
                  >
                    {submittingComment ? "Posting..." : "Comment"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {/* Comment Sort Header */}
      {comments.length > 0 && (
        <div className="mb-4 flex items-center justify-between border-b border-line pb-2.5">
          <span className="text-xs font-bold text-ink-muted">
            {comments.length} comment{comments.length === 1 ? "" : "s"}
          </span>
          <div className="inline-flex items-center gap-1 text-xs">
            <span className="mr-1 text-ink-muted">Sort by:</span>
            <button
              type="button"
              onClick={() => setCommentSort("best")}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition-colors",
                commentSort === "best"
                  ? "bg-reddit/12 text-reddit"
                  : "text-ink-muted hover:bg-hover",
              )}
            >
              <RocketLogoIcon className="h-3 w-3" />
              <span>Best</span>
            </button>
            <button
              type="button"
              onClick={() => setCommentSort("new")}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition-colors",
                commentSort === "new"
                  ? "bg-reddit/12 text-reddit"
                  : "text-ink-muted hover:bg-hover",
              )}
            >
              <ClockIcon className="h-3 w-3" />
              <span>New</span>
            </button>
          </div>
        </div>
      )}

      {/* Nested Threaded Comments */}
      <CommentThread
        tree={commentTree}
        postDeleted={isDeleted}
        isModerator={isModerator}
        onReply={handleAddComment}
        onEdit={handleEditComment}
        onDelete={handleDeleteComment}
        onVote={handleVoteComment}
      />

      {nextCursor && (
        <div ref={commentsSentinelRef} className="py-3 text-center text-xs text-ink-muted">
          {loadingMoreComments ? "Loading more comments..." : ""}
        </div>
      )}
    </article>
  );
}