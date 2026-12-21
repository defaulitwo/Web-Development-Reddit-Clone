import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { asList, postsApi } from "../api/services.js";
import {
  ChevronDownIcon,
  ClockIcon,
  FilterIcon,
  PlusIcon,
  RocketLogoIcon,
} from "../components/Icons.jsx";
import PostCard from "../components/PostCard.jsx";
import { useApp } from "../context/useApp.js";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll.js";
import { cn, idOf } from "../utils/helpers.js";

export default function FeedPage({ variant = "home" }) {
  const {
    user,
    searchQuery,
    setSearchQuery,
    rememberCommunities,
    setPageContext,
    feedVersion,
    openAuthModal,
    openCreateCommunityModal,
    openQuickPostModal,
  } = useApp();

  const [sort, setSort] = useState(variant === "popular" ? "top" : "new");
  const [filterOpen, setFilterOpen] = useState(false);
  const [apiState, setApiState] = useState({
    key: "",
    items: [],
    nextCursor: null,
    error: "",
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const filterRef = useRef(null);

  const [prevVariant, setPrevVariant] = useState(variant);
  if (prevVariant !== variant) {
    setPrevVariant(variant);
    setSort(variant === "popular" ? "top" : "new");
  }

  useEffect(() => {
    const onPointerDown = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const queryKey = `${variant}:${sort}:${feedVersion}:${retryTick}`;

  // Sync with Reactive Right Sidebar
  useEffect(() => {
    setPageContext({
      mode: "feed",
      feedKey: variant,
      sort,
      onSortChange: setSort,
    });
  }, [setPageContext, sort, variant]);

  useEffect(() => {
    let active = true;

    postsApi
      .list({ sort, limit: 12 })
      .then((data) => {
        if (!active) return;
        const items = asList(data);
        const discovered = items
          .map((p) => p?.community)
          .filter((c) => c && typeof c === "object" && c.name);
        rememberCommunities(discovered);
        setApiState({
          key: queryKey,
          items,
          nextCursor: data?.pagination?.hasNextPage ? data.pagination.after : null,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setApiState({
          key: queryKey,
          items: [],
          nextCursor: null,
          error: err?.message || "Unable to load posts.",
        });
      });

    return () => {
      active = false;
    };
  }, [queryKey, rememberCommunities, sort]);

  const loading = apiState.key !== queryKey;
  const error = apiState.key === queryKey ? apiState.error : "";
  const nextCursor = apiState.key === queryKey ? apiState.nextCursor : null;

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await postsApi.list({ sort, limit: 12, after: nextCursor });
      const more = asList(data);
      const discovered = more
        .map((p) => p?.community)
        .filter((c) => c && typeof c === "object" && c.name);
      rememberCommunities(discovered);
      setApiState((prev) => {
        const seen = new Set(prev.items.map((p) => idOf(p)));
        return {
          ...prev,
          items: [...prev.items, ...more.filter((p) => !seen.has(idOf(p)))],
          nextCursor: data?.pagination?.hasNextPage ? data.pagination.after : null,
        };
      });
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, nextCursor, rememberCommunities, sort]);

  const sentinelRef = useInfiniteScroll({
    hasMore: Boolean(nextCursor) && !searchQuery.trim(),
    loading: loading || loadingMore,
    onLoadMore: handleLoadMore,
  });

  const handlePostUpdated = useCallback((updated) => {
    const targetId = idOf(updated);
    setApiState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        idOf(item) === targetId ? { ...item, ...updated } : item,
      ),
    }));
  }, []);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return apiState.items;
    return apiState.items.filter(
      (post) =>
        (post.title || "").toLowerCase().includes(q) ||
        (post.body || "").toLowerCase().includes(q) ||
        (post.community?.name || "").toLowerCase().includes(q) ||
        (post.author?.username || "").toLowerCase().includes(q),
    );
  }, [apiState.items, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Subtle inline Filter trigger matching Prototype Frame 3 */}
      <div className="flex items-center justify-between">
        <div ref={filterRef} className="relative inline-block">
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface"
          >
            <FilterIcon className="h-4 w-4 text-ink-soft" />
            <span>Filter</span>
            <span className="text-xs font-bold text-reddit">
              · {sort === "top" ? "Best" : "New"}
            </span>
            <ChevronDownIcon className="h-3.5 w-3.5 text-ink-muted" />
          </button>

          {filterOpen && (
            <div className="absolute left-0 z-30 mt-1 w-36 rounded-xl border border-line bg-surface p-1 shadow-pop animate-pop-in">
              <button
                type="button"
                onClick={() => {
                  setSort("top");
                  setFilterOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                  sort === "top"
                    ? "bg-reddit/12 font-bold text-reddit"
                    : "font-medium text-ink hover:bg-hover",
                )}
              >
                <RocketLogoIcon className="h-4 w-4" />
                <span>Best</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSort("new");
                  setFilterOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                  sort === "new"
                    ? "bg-reddit/12 font-bold text-reddit"
                    : "font-medium text-ink hover:bg-hover",
                )}
              >
                <ClockIcon className="h-4 w-4" />
                <span>New</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active search filter indicator */}
      {searchQuery.trim() && (
        <div className="flex items-center justify-between rounded-2xl border border-reddit/30 bg-reddit/10 px-4 py-2.5 text-xs text-ink">
          <span>
            Showing <strong>{visiblePosts.length}</strong> match
            {visiblePosts.length === 1 ? "" : "es"} for &ldquo;{searchQuery.trim()}&rdquo;
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="font-bold text-reddit hover:underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-2xl border border-line bg-surface p-6 shadow-card"
            >
              <div className="mb-3 h-3 w-36 rounded bg-elevated" />
              <div className="mb-3 h-6 w-3/4 rounded bg-elevated" />
              <div className="mb-2 h-3.5 w-full rounded bg-elevated" />
              <div className="mb-5 h-3.5 w-5/6 rounded bg-elevated" />
              <div className="flex gap-2">
                <div className="h-8 w-24 rounded-full bg-elevated" />
                <div className="h-8 w-16 rounded-full bg-elevated" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-500/30 bg-surface p-6 text-center shadow-card">
          <p className="text-sm font-bold text-red-500">{error}</p>
          <button
            type="button"
            onClick={() => setRetryTick((t) => t + 1)}
            className="mt-3 rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover"
          >
            Try again
          </button>
        </div>
      )}

      {/* Post List */}
      {!loading && !error && visiblePosts.length > 0 && (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={idOf(post)}
              post={post}
              showCommunity
              onPostUpdated={handlePostUpdated}
            />
          ))}

          {nextCursor && !searchQuery.trim() && (
            <div ref={sentinelRef} className="py-3 text-center text-xs text-ink-muted">
              {loadingMore ? "Loading more posts..." : ""}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && visiblePosts.length === 0 && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <h2 className="font-serif text-xl font-bold text-ink">
            {searchQuery.trim() ? "No matching posts found" : "No posts yet"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            {searchQuery.trim()
              ? "Try a different search term or clear the search bar."
              : "Start a community and publish the first post on Rockit."}
          </p>

          {!searchQuery.trim() && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!user) openAuthModal("login");
                  else openCreateCommunityModal();
                }}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-4 py-2 text-sm font-bold text-ink hover:bg-hover"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Start a community</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) openAuthModal("login");
                  else openQuickPostModal("");
                }}
                className="inline-flex items-center gap-2 rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white hover:bg-reddit-hover"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Create Post</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}