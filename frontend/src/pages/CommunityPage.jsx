import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { asList, communitiesApi, postsApi } from "../api/services.js";
import Avatar from "../components/Avatar.jsx";
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  FilterIcon,
  JoinIcon,
  PlusIcon,
  RocketLogoIcon,
  TrashIcon,
  UsersIcon,
} from "../components/Icons.jsx";
import PostCard from "../components/PostCard.jsx";
import { useApp } from "../context/useApp.js";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll.js";
import { pluralize } from "../utils/format.js";
import { cn, idOf, isHttpUrl, userPath } from "../utils/helpers.js";

export default function CommunityPage() {
  const { communityName = "" } = useParams();
  const navigate = useNavigate();

  const {
    user,
    resolveCommunity,
    rememberCommunities,
    forgetCommunity,
    isCommunityJoined,
    toggleJoinCommunity,
    searchQuery,
    setPageContext,
    feedVersion,
    openAuthModal,
    openQuickPostModal,
    notify,
  } = useApp();

  const [sort, setSort] = useState("new");
  const [filterOpen, setFilterOpen] = useState(false);
  const [apiState, setApiState] = useState({
    key: "",
    items: [],
    nextCursor: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);

  // Creator customization form (PATCH /api/communities/:id)
  const [editing, setEditing] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editBanner, setEditBanner] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Creator moderator management (POST/DELETE /api/communities/:id/moderators)
  const [managingMods, setManagingMods] = useState(false);
  const [moderators, setModerators] = useState([]);
  const [loadingMods, setLoadingMods] = useState(false);
  const [modUsername, setModUsername] = useState("");
  const [modBusy, setModBusy] = useState(false);
  const [modDropdownOpen, setModDropdownOpen] = useState(false);
  const [modSearch, setModSearch] = useState({ key: "", items: [] });

  const filterRef = useRef(null);
  const modBoxRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
      if (modBoxRef.current && !modBoxRef.current.contains(event.target)) {
        setModDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const knownCommunity = resolveCommunity(communityName);
  const knownId = idOf(knownCommunity);
  const isMongoId = Boolean(knownId && /^[a-f0-9]{24}$/i.test(String(knownId)));

  const community = useMemo(
    () =>
      knownCommunity || {
        _id: null,
        name: communityName,
        lowername: communityName.toLowerCase(),
        description: "",
        membercount: 1,
        icon: "",
        backgroundbanner: "",
      },
    [communityName, knownCommunity],
  );

  const joined = isCommunityJoined(community.name);
  const isCreator =
    Boolean(user) &&
    Boolean(community.creator) &&
    String(idOf(community.creator)) === String(user.id);

  // Debounced member search for the "Add moderator" autocomplete dropdown
  const cleanModQuery = modUsername.trim().replace(/^u\//i, "");
  const modSearchKey = `${knownId}:${cleanModQuery}`;

  useEffect(() => {
    if (!managingMods || !isMongoId || !modDropdownOpen) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      communitiesApi
        .members(knownId, { q: cleanModQuery, limit: 6 })
        .then((data) => {
          if (active) setModSearch({ key: modSearchKey, items: asList(data) });
        })
        .catch(() => {
          if (active) setModSearch({ key: modSearchKey, items: [] });
        });
    }, cleanModQuery ? 200 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cleanModQuery, isMongoId, knownId, managingMods, modDropdownOpen, modSearchKey]);

  const memberSuggestions = useMemo(() => {
    if (modSearch.key !== modSearchKey) return [];
    const modIds = new Set(moderators.map((m) => String(idOf(m))));
    return modSearch.items.filter((m) => !modIds.has(String(idOf(m))));
  }, [modSearch, modSearchKey, moderators]);

  // Sync Reactive Right Sidebar context
  useEffect(() => {
    setPageContext({
      mode: "community",
      community,
      sort,
      onSortChange: setSort,
    });
  }, [community, setPageContext, sort]);

  const queryKey = `${communityName.toLowerCase()}:${knownId || "by-name"}:${sort}:${feedVersion}`;

  useEffect(() => {
    let active = true;
    const lowerTarget = communityName.toLowerCase();

    const request = isMongoId
      ? postsApi.list({ community: knownId, sort, limit: 15 })
      : postsApi.list({ sort, limit: 50 });

    request
      .then((data) => {
        if (!active) return;
        const allItems = asList(data);
        if (!isMongoId) {
          const discovered = allItems
            .map((p) => p?.community)
            .filter((c) => c && typeof c === "object" && c.name);
          rememberCommunities(discovered);
        }
        const items = isMongoId
          ? allItems
          : allItems.filter(
            (p) => (p.community?.name || "").toLowerCase() === lowerTarget,
          );
        setApiState({
          key: queryKey,
          items,
          nextCursor:
            isMongoId && data?.pagination?.hasNextPage
              ? data.pagination.after
              : null,
        });
      })
      .catch(() => {
        if (!active) return;
        setApiState({ key: queryKey, items: [], nextCursor: null });
      });

    return () => {
      active = false;
    };
  }, [communityName, isMongoId, knownId, queryKey, rememberCommunities, sort]);

  const loading = apiState.key !== queryKey;
  const nextCursor = apiState.key === queryKey ? apiState.nextCursor : null;

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || !isMongoId || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await postsApi.list({
        community: knownId,
        sort,
        limit: 15,
        after: nextCursor,
      });
      const more = asList(data);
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
  }, [isMongoId, knownId, loadingMore, nextCursor, sort]);

  const sentinelRef = useInfiniteScroll({
    hasMore: Boolean(nextCursor) && !searchQuery.trim(),
    loading: loading || loadingMore,
    onLoadMore: handleLoadMore,
  });

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return apiState.items;
    return apiState.items.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.body || "").toLowerCase().includes(q) ||
        (p.author?.username || "").toLowerCase().includes(q),
    );
  }, [apiState.items, searchQuery]);

  const handleOpenEdit = () => {
    setManagingMods(false);
    setEditDesc(community.description || "");
    setEditIcon(community.icon || "");
    setEditBanner(community.backgroundbanner || "");
    setEditing(true);
  };

  const handleToggleMods = async () => {
    if (managingMods) {
      setManagingMods(false);
      setModDropdownOpen(false);
      return;
    }
    setEditing(false);
    setManagingMods(true);
    setLoadingMods(true);
    try {
      const fresh = await communitiesApi.get(idOf(community));
      if (fresh) {
        setModerators(Array.isArray(fresh.moderators) ? fresh.moderators : []);
        rememberCommunities([fresh]);
      }
    } catch (err) {
      notify(err?.message || "Could not load moderators.", "error");
    } finally {
      setLoadingMods(false);
    }
  };

  const handleAddModerator = async (event) => {
    event.preventDefault();
    const clean = modUsername.trim().replace(/^u\//i, "");
    if (!clean || modBusy) return;
    setModBusy(true);
    try {
      const updated = await communitiesApi.addModerator(idOf(community), clean);
      setModerators(Array.isArray(updated?.moderators) ? updated.moderators : []);
      if (updated) rememberCommunities([updated]);
      setModUsername("");
      setModDropdownOpen(false);
      notify(`Added u/${clean} as a moderator.`);
    } catch (err) {
      notify(err?.message || "Could not add moderator.", "error");
    } finally {
      setModBusy(false);
    }
  };

  const handleRemoveModerator = async (username) => {
    if (modBusy) return;
    setModBusy(true);
    try {
      const updated = await communitiesApi.removeModerator(idOf(community), username);
      setModerators(Array.isArray(updated?.moderators) ? updated.moderators : []);
      if (updated) rememberCommunities([updated]);
      notify(`Removed u/${username} as a moderator.`, "info");
    } catch (err) {
      notify(err?.message || "Could not remove moderator.", "error");
    } finally {
      setModBusy(false);
    }
  };

  const handleSaveCommunity = async (event) => {
    event.preventDefault();
    if (!isHttpUrl(editIcon.trim()) || !isHttpUrl(editBanner.trim())) {
      notify("Icon and banner must be valid http:// or https:// URLs.", "error");
      return;
    }
    setSavingEdit(true);
    try {
      const patch = {
        description: editDesc.trim(),
        icon: editIcon.trim(),
        backgroundbanner: editBanner.trim(),
      };
      const updated = await communitiesApi.update(idOf(community), patch);
      rememberCommunities([{ ...community, ...patch, ...(updated || {}) }]);
      setEditing(false);
      notify(`Updated c/${community.name}!`);
    } catch (err) {
      notify(err?.message || "Could not update community.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteCommunity = async () => {
    if (!window.confirm(`Delete c/${community.name}? This action cannot be undone.`)) {
      return;
    }
    try {
      await communitiesApi.remove(idOf(community));
      forgetCommunity(community.name);
      notify(`Deleted c/${community.name}.`, "info");
      navigate("/");
    } catch (err) {
      notify(err?.message || "Could not delete community.", "error");
    }
  };

  return (
    <div>
      {/* Overlapping Avatar + Community Title + Filter Row (Prototype Frame 4) */}
      <div className="mb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Avatar
            name={community.name}
            src={community.icon}
            color="#cb6ce6"
            size="2xl"
            ring
            showInitial={Boolean(community.icon)}
          />

          {/* Mobile Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => {
                if (!user) openAuthModal("login");
                else openQuickPostModal(community.name);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-reddit px-4 py-2 text-xs font-bold text-white hover:bg-reddit-hover"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Create post</span>
            </button>
            {idOf(community) && !isCreator && (
              <button
                type="button"
                onClick={() => toggleJoinCommunity(community)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-hover"
              >
                {joined ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-reddit" />
                    <span>Joined</span>
                  </>
                ) : (
                  <>
                    <JoinIcon className="h-3.5 w-3.5" />
                    <span>Join</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            c/{community.name}
          </h1>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-ink-soft shadow-2xs">
            {pluralize(community.membercount || 1, "member")}
          </span>

          {isCreator && idOf(community) && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleOpenEdit}
                className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink-soft shadow-2xs hover:text-reddit"
              >
                <EditIcon className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMods}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-semibold shadow-2xs transition-colors",
                  managingMods
                    ? "text-reddit"
                    : "text-ink-soft hover:text-reddit",
                )}
              >
                <UsersIcon className="h-3.5 w-3.5" />
                <span>Moderators</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteCommunity}
                aria-label="Delete community"
                className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-red-500 shadow-2xs hover:bg-red-500/10"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {community.description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {community.description}
          </p>
        )}

        {/* Creator Customization Form */}
        {editing && (
          <form
            onSubmit={handleSaveCommunity}
            className="mt-4 space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <p className="text-xs font-bold tracking-wide text-ink uppercase">
              Edit c/{community.name}
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Community description"
              className="w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="url"
                value={editIcon}
                onChange={(e) => setEditIcon(e.target.value)}
                placeholder="Icon URL (https://...)"
                className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink focus:border-reddit focus:bg-surface focus:outline-none"
              />
              <input
                type="url"
                value={editBanner}
                onChange={(e) => setEditBanner(e.target.value)}
                placeholder="Banner URL (https://...)"
                className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink focus:border-reddit focus:bg-surface focus:outline-none"
              />
            </div>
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
                disabled={savingEdit}
                className="rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover"
              >
                {savingEdit ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        )}

        {/* Creator Moderator Management Panel */}
        {managingMods && (
          <div className="mt-4 space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold tracking-wide text-ink uppercase">
                Moderators of c/{community.name}
              </p>
              <button
                type="button"
                onClick={() => {
                  setManagingMods(false);
                  setModDropdownOpen(false);
                }}
                aria-label="Close moderators panel"
                className="rounded-full p-1 text-ink-muted hover:bg-hover hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            <div ref={modBoxRef} className="relative">
              <form onSubmit={handleAddModerator} className="flex gap-2">
                <input
                  type="text"
                  value={modUsername}
                  onFocus={() => setModDropdownOpen(true)}
                  onChange={(e) => {
                    setModUsername(e.target.value);
                    setModDropdownOpen(true);
                  }}
                  placeholder="Search member by username..."
                  autoComplete="off"
                  className="h-9 flex-1 rounded-xl border border-line bg-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!modUsername.trim() || modBusy}
                  className="rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover disabled:opacity-50"
                >
                  Add
                </button>
              </form>

              {modDropdownOpen && (
                <div className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-pop animate-pop-in">
                  {memberSuggestions.length > 0 ? (
                    <ul className="max-h-52 space-y-0.5 overflow-y-auto">
                      {memberSuggestions.map((member) => (
                        <li key={idOf(member) || member.username}>
                          <button
                            type="button"
                            onClick={() => {
                              setModUsername(member.username);
                              setModDropdownOpen(false);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-hover"
                          >
                            <Avatar
                              name={member.username}
                              src={member.avatar}
                              color="#38b6ff"
                              size="sm"
                              showInitial
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-ink">
                                u/{member.username}
                              </p>
                              {member.displayName && (
                                <p className="truncate text-[11px] text-ink-muted">
                                  {member.displayName}
                                </p>
                              )}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : modSearch.key === modSearchKey ? (
                    <p className="px-2.5 py-2 text-xs text-ink-muted">
                      {cleanModQuery
                        ? `No eligible members starting with "${cleanModQuery}".`
                        : "No other members to add."}
                    </p>
                  ) : (
                    <p className="px-2.5 py-2 text-xs text-ink-muted">
                      Searching members...
                    </p>
                  )}
                </div>
              )}
            </div>

            {loadingMods ? (
              <p className="text-xs text-ink-muted">Loading moderators...</p>
            ) : moderators.length === 0 ? (
              <p className="text-xs text-ink-muted">No moderators yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {moderators.map((mod) => {
                  const modId = idOf(mod);
                  const uname = typeof mod === "object" ? mod.username : String(mod);
                  const isModCreator =
                    String(modId) === String(idOf(community.creator));

                  return (
                    <li
                      key={modId || uname}
                      className="flex items-center justify-between rounded-xl bg-elevated px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Link
                          to={userPath(uname)}
                          className="font-bold text-ink hover:text-reddit"
                        >
                          u/{uname}
                        </Link>
                        {isModCreator && (
                          <span className="rounded-full bg-reddit/15 px-2 py-0.5 text-[10px] font-bold text-reddit">
                            Creator
                          </span>
                        )}
                      </div>
                      {!isModCreator && (
                        <button
                          type="button"
                          disabled={modBusy}
                          onClick={() => handleRemoveModerator(uname)}
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Inline Filter Trigger matching Frame 4 */}
        <div ref={filterRef} className="relative mt-4 inline-block">
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface"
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

      {/* Community Posts Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-2xl border border-line bg-surface p-6 shadow-card"
            >
              <div className="mb-3 h-3 w-36 rounded bg-elevated" />
              <div className="mb-3 h-6 w-2/3 rounded bg-elevated" />
              <div className="h-16 w-full rounded bg-elevated" />
            </div>
          ))}
        </div>
      ) : visiblePosts.length > 0 ? (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={idOf(post)}
              post={post}
              showCommunity={false}
              onPostUpdated={(updated) =>
                setApiState((prev) => ({
                  ...prev,
                  items: prev.items.map((p) =>
                    idOf(p) === idOf(updated) ? { ...p, ...updated } : p,
                  ),
                }))
              }
            />
          ))}

          {nextCursor && !searchQuery.trim() && (
            <div ref={sentinelRef} className="py-3 text-center text-xs text-ink-muted">
              {loadingMore ? "Loading more posts..." : ""}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <h2 className="font-serif text-xl font-bold text-ink">
            {searchQuery.trim()
              ? `No posts in c/${community.name} match "${searchQuery.trim()}"`
              : `No posts in c/${community.name} yet`}
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Start the first conversation in this community!
          </p>
          <button
            type="button"
            onClick={() => {
              if (!user) openAuthModal("login");
              else openQuickPostModal(community.name);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white hover:bg-reddit-hover"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create Post</span>
          </button>
        </div>
      )}
    </div>
  );
}