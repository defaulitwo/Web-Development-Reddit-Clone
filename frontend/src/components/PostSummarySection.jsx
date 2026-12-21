import { useState } from "react";
import { postsApi } from "../api/services.js";
import { useApp } from "../context/useApp.js";
import { cn, idOf } from "../utils/helpers.js";
import { CloseIcon, SparklesIcon } from "./Icons.jsx";
// eslint-disable-next-line react-refresh/only-export-components
export function usePostSummary(post) {
    const { notify } = useApp();
    const [summary, setSummary] = useState("");
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const toggleSummarize = async (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        const postId = idOf(post);
        if (!postId || post?.deletedBy) return;

        if (summary) {
            setOpen((prev) => !prev);
            return;
        }

        setLoading(true);
        setOpen(true);
        try {
            const res = await postsApi.summarize(postId);
            setSummary(res?.summary || "");
        } catch (err) {
            setOpen(false);
            notify(err?.message || "Could not summarize post.", "error");
        } finally {
            setLoading(false);
        }
    };

    return { summary, open, setOpen, loading, toggleSummarize };
}

export function SummarizeButton({ open, loading, disabled, onClick }) {
    if (disabled) return null;
    return (
        <button
            type="button"
            disabled={loading}
            onClick={onClick}
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors",
                open
                    ? "bg-reddit/12 text-reddit"
                    : "bg-elevated text-ink hover:bg-hover",
                loading && "opacity-70",
            )}
        >
            <SparklesIcon className="h-3.5 w-3.5 text-reddit" />
            <span>{loading ? "Summarizing..." : open ? "Hide summary" : "Summarize"}</span>
        </button>
    );
}

export function PostSummaryPanel({ open, loading, summary, onClose }) {
    if (!open) return null;
    return (
        <div
            onClick={(e) => e.stopPropagation()}
            className="mt-3 rounded-xl border border-reddit/25 bg-reddit/6 p-3.5 text-sm text-ink animate-fade-in"
        >
            <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-reddit uppercase">
                    <SparklesIcon className="h-3.5 w-3.5" />
                    <span>AI Summary</span>
                </span>
                <button
                    type="button"
                    aria-label="Close AI summary"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onClose();
                    }}
                    className="rounded-full p-1 text-ink-muted hover:bg-hover hover:text-ink"
                >
                    <CloseIcon className="h-3.5 w-3.5" />
                </button>
            </div>

            {loading ? (
                <div className="space-y-1.5 py-1">
                    <div className="h-3 w-11/12 animate-pulse rounded bg-elevated" />
                    <div className="h-3 w-4/5 animate-pulse rounded bg-elevated" />
                </div>
            ) : (
                <p className="leading-relaxed text-ink">{summary}</p>
            )}
        </div>
    );
}