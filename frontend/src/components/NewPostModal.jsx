import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/useApp.js";
import { idOf, postPath } from "../utils/helpers.js";
import { CloseIcon } from "./Icons.jsx";

function NewPostModalDialog({ initialCommunityName, onClose }) {
  const {
    allCommunities,
    joinedCommunities,
    createNewPost,
    openCreateCommunityModal,
  } = useApp();

  const navigate = useNavigate();

  const selectableCommunities =
    joinedCommunities.length > 0 ? joinedCommunities : allCommunities;

  const [communityId, setCommunityId] = useState(() => {
    const preselected = initialCommunityName
      ? allCommunities.find(
          (c) => c.name.toLowerCase() === initialCommunityName.toLowerCase(),
        )
      : selectableCommunities[0];
    return idOf(preselected) || "";
  });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!communityId) {
      setError("Please select a community first.");
      return;
    }
    if (!title.trim()) {
      setError("Post title is required.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const created = await createNewPost({
        title,
        body,
        community: communityId,
      });
      onClose();
      navigate(postPath(created));
    } catch (err) {
      setError(err?.message || "Could not create post.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-post-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-sm animate-fade-in"
      />

      {/* Blurred-backdrop modal matching Prototype Frame 5 */}
      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-line bg-surface p-6 shadow-pop animate-pop-in sm:p-7">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="new-post-title" className="text-2xl font-extrabold text-ink">
            New Post
          </h2>
          <button
            type="button"
            aria-label="Close new post modal"
            onClick={onClose}
            className="rounded-full p-1.5 text-ink-muted hover:bg-hover hover:text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <select
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              aria-label="Choose a community"
              className="h-10 flex-1 rounded-xl border border-line bg-elevated px-3 text-sm font-semibold text-ink focus:border-reddit focus:bg-surface focus:outline-none"
            >
              <option value="">Choose a community...</option>
              {allCommunities.map((comm) => (
                <option key={idOf(comm)} value={idOf(comm)}>
                  c/{comm.name}
                </option>
              ))}
            </select>

            {allCommunities.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openCreateCommunityModal();
                }}
                className="rounded-xl bg-reddit/12 px-3 py-2 text-xs font-bold text-reddit hover:bg-reddit/20"
              >
                + Start community
              </button>
            )}
          </div>

          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={300}
            placeholder="Post title"
            className="h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
          />

          <textarea
            rows={8}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={40000}
            placeholder="Body text"
            className="w-full rounded-xl border border-line bg-elevated p-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !title.trim()}
              className="rounded-full bg-reddit px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-reddit-hover disabled:opacity-45"
            >
              {busy ? "Posting..." : "Post"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function NewPostModal() {
  const { quickPostModal, closeQuickPostModal } = useApp();
  if (!quickPostModal.open) return null;
  return (
    <NewPostModalDialog
      initialCommunityName={quickPostModal.communityName}
      onClose={closeQuickPostModal}
    />
  );
}