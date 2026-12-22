import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { asList, chatsApi, profileApi } from "../api/services.js";
import Avatar from "../components/Avatar.jsx";
import {
  ChevronDownIcon,
  ClockIcon,
  CommentIcon,
  EditIcon,
  FilterIcon,
  PlusIcon,
  RocketLogoIcon,
  UsersIcon,
} from "../components/Icons.jsx";
import PostCard from "../components/PostCard.jsx";
import VoteControls from "../components/VoteControls.jsx";
import { useApp } from "../context/useApp.js";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll.js";
import { pluralize, shortTimeAgo } from "../utils/format.js";
import {
  cn,
  communityPath,
  idOf,
  isHttpUrl,
  postPath,
} from "../utils/helpers.js";

export default function ProfilePage() {
  const { username: paramUsername } = useParams();
  const navigate = useNavigate();
  const {
    user,
    myProfile,
    setMyProfile,
    getVote,
    castCommentVote,
    searchQuery,
    setPageContext,
    feedVersion,
    openAuthModal,
    openQuickPostModal,
    notify,
  } = useApp();

  const targetUsername = (paramUsername || user?.username || "").toLowerCase();
  const isOwnProfile =
    Boolean(user) && user.username?.toLowerCase() === targetUsername;

  const [activeTab, setActiveTab] = useState("posts"); // "posts" | "comments" | "communities"
  const [sort, setSort] = useState("new");
  const [filterOpen, setFilterOpen] = useState(false);
  const [apiState, setApiState] = useState({
    key: "",
    profileUser: null,
    profileData: null,
    items: [],
    nextCursor: null,
    notFound: false,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [localOverride, setLocalOverride] = useState(null);

  // Edit profile form (PUT /api/profile/me)
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);

  const filterRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const fetchTab = useCallback(
    (after) => {
      if (activeTab === "communities") {
        return isOwnProfile
          ? profileApi.myCommunities({ limit: 12, after })
          : profileApi.userCommunities(targetUsername, { limit: 12, after });
      }
      if (activeTab === "comments") {
        return isOwnProfile
          ? profileApi.myComments({ sort, limit: 12, after })
          : profileApi.userComments(targetUsername, { sort, limit: 12, after });
      }
      return isOwnProfile
        ? profileApi.myPosts({ sort, limit: 12, after })
        : profileApi.userPosts(targetUsername, { sort, limit: 12, after });
    },
    [activeTab, isOwnProfile, sort, targetUsername],
  );

  const queryKey = `${targetUsername}:${isOwnProfile}:${activeTab}:${sort}:${feedVersion}`;

  useEffect(() => {
    if (!targetUsername) return undefined;
    let active = true;

    async function fetchProfileBundle() {
      let pUser = { username: targetUsername };
      let pData = (isOwnProfile ? myProfile : null) || {
        displayName: "",
        bio: "",
        avatar: "",
        banner: "",
      };
      let notFound = false;

      try {
        const res = await profileApi.getByUsername(targetUsername);
        if (res?.user) pUser = res.user;
        if (res?.profile) pData = res.profile;
      } catch (err) {
        if (err?.status === 404) notFound = true;
      }

      let items = [];
      let nextCursor = null;

      if (!notFound) {
        try {
          const page = await fetchTab(undefined);
          items = asList(page).map((item) =>
            activeTab === "posts"
              ? {
                ...item,
                author: item.author?.username
                  ? item.author
                  : { _id: pUser._id || pUser.id, username: pUser.username || targetUsername },
              }
              : item,
          );
          nextCursor = page?.pagination?.hasNextPage ? page.pagination.after : null;
        } catch {
          items = [];
        }
      }

      if (!active) return;
      setApiState({
        key: queryKey,
        profileUser: pUser,
        profileData: pData,
        items,
        nextCursor,
        notFound,
      });
    }

    fetchProfileBundle();
    return () => {
      active = false;
    };
  }, [activeTab, fetchTab, isOwnProfile, myProfile, queryKey, targetUsername]);

  const loading = Boolean(targetUsername) && apiState.key !== queryKey;
  const nextCursor = apiState.key === queryKey ? apiState.nextCursor : null;
  const profileUser = apiState.profileUser;
  const profileData =
    localOverride?.key === queryKey ? localOverride.data : apiState.profileData;

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchTab(nextCursor);
      const more = asList(page).map((item) =>
        activeTab === "posts"
          ? {
            ...item,
            author: item.author?.username
              ? item.author
              : {
                _id: profileUser?._id || profileUser?.id,
                username: profileUser?.username || targetUsername,
              },
          }
          : item,
      );
      setApiState((prev) => {
        const seen = new Set(prev.items.map((x) => idOf(x)));
        return {
          ...prev,
          items: [...prev.items, ...more.filter((x) => !seen.has(idOf(x)))],
          nextCursor: page?.pagination?.hasNextPage ? page.pagination.after : null,
        };
      });
    } finally {
      setLoadingMore(false);
    }
  }, [activeTab, fetchTab, loadingMore, nextCursor, profileUser, targetUsername]);

  const sentinelRef = useInfiniteScroll({
    hasMore: Boolean(nextCursor) && !searchQuery.trim(),
    loading: loading || loadingMore,
    onLoadMore: handleLoadMore,
  });

  const openEditor = useCallback(() => {
    setDisplayName(profileData?.displayName || "");
    setBio(profileData?.bio || "");
    setAvatar(profileData?.avatar || "");
    setBanner(profileData?.banner || "");
    setEditing(true);
  }, [profileData]);

  const handleMessage = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    try {
      const res = await chatsApi.start(targetUsername);
      navigate(`/messages/${res.conversationId}`);
    } catch (err) {
      notify(err?.message || "Could not start chat.", "error");
    }
  };

  useEffect(() => {
    setPageContext({
      mode: "profile",
      profileUser:
        profileUser || (targetUsername ? { username: targetUsername } : null),
      profileData,
      isOwnProfile,
      sort,
      onSortChange: activeTab === "communities" ? null : setSort,
      onEditProfile: isOwnProfile ? openEditor : null,
    });
  }, [
    activeTab,
    isOwnProfile,
    openEditor,
    profileData,
    profileUser,
    setPageContext,
    sort,
    targetUsername,
  ]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    if (displayName.trim().length > 30) {
      notify("Display name cannot exceed 30 characters.", "error");
      return;
    }
    if (bio.trim().length > 300) {
      notify("Bio cannot exceed 300 characters.", "error");
      return;
    }
    if (!isHttpUrl(avatar.trim()) || !isHttpUrl(banner.trim())) {
      notify("Avatar and banner must be valid http:// or https:// URLs.", "error");
      return;
    }

    const payload = {
      displayName: displayName.trim(),
      bio: bio.trim(),
      avatar: avatar.trim(),
      banner: banner.trim(),
    };

    setSaving(true);
    try {
      const res = await profileApi.update(payload);
      const nextProf = res?.profile || payload;
      setLocalOverride({ key: queryKey, data: nextProf });
      setMyProfile(nextProf);
      setEditing(false);
      notify("Profile updated!");
    } catch (err) {
      notify(err?.message || "Could not update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? apiState.items.filter((item) =>
        `${item.title || ""} ${item.body || ""} ${item.name || ""} ${item.description || ""}`
          .toLowerCase()
          .includes(q),
      )
      : apiState.items;

    if (activeTab === "communities") return filtered;
    return [...filtered].sort((a, b) =>
      sort === "top"
        ? (Number(b.score) || 0) - (Number(a.score) || 0)
        : new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );
  }, [activeTab, apiState.items, searchQuery, sort]);

  if (!targetUsername) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="font-serif text-xl font-bold text-ink">
          Sign in to view your profile
        </h1>
        <button
          type="button"
          onClick={() => openAuthModal("login")}
          className="mt-4 rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white hover:bg-reddit-hover"
        >
          Log In
        </button>
      </div>
    );
  }

  if (!loading && apiState.notFound) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="font-serif text-xl font-bold text-ink">
          u/{targetUsername} not found
        </h1>
      </div>
    );
  }

  return (
    <div>
      {/* Overlapping Avatar + u/user_name + Tabs & Filter */}
      <div className="mb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Avatar
            name={targetUsername}
            src={profileData?.avatar}
            color="#0045ac"
            size="2xl"
            ring
            showInitial={Boolean(profileData?.avatar)}
          />

          {isOwnProfile && (
            <div className="flex flex-wrap items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => openQuickPostModal("")}
                className="inline-flex items-center gap-1.5 rounded-full bg-reddit px-4 py-2 text-xs font-bold text-white hover:bg-reddit-hover"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Create post</span>
              </button>
              <button
                type="button"
                onClick={openEditor}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-hover"
              >
                <EditIcon className="h-3.5 w-3.5" />
                <span>Edit profile</span>
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            u/{profileUser?.username || targetUsername}
          </h1>
          {isOwnProfile && !editing && (
            <button
              type="button"
              onClick={openEditor}
              className="hidden items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink-soft shadow-2xs hover:text-reddit lg:inline-flex"
            >
              <EditIcon className="h-3.5 w-3.5" />
              <span>Edit profile</span>
            </button>
          )}
          {!isOwnProfile && (
            <button
              type="button"
              onClick={handleMessage}
              className="inline-flex items-center gap-1.5 rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-reddit-hover"
            >
              <CommentIcon className="h-3.5 w-3.5" />
              <span>Message</span>
            </button>
          )}
        </div>

        {profileData?.displayName && (
          <p className="mt-1 text-sm font-semibold text-ink-soft">
            {profileData.displayName}
          </p>
        )}
        {profileData?.bio && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {profileData.bio}
          </p>
        )}

        {/* Inline Profile Editor */}
        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-4 space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink-soft">
                  Display name ({displayName.length}/30)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display name"
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink-soft">
                  Avatar URL
                </label>
                <input
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://..."
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-ink-soft">
                Banner Image URL
              </label>
              <input
                type="url"
                value={banner}
                onChange={(e) => setBanner(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-ink-soft">
                Bio ({bio.length}/300)
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell Rockit a little about yourself..."
                className="w-full rounded-xl border border-line bg-elevated p-3 text-sm text-ink focus:border-reddit focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-ink-soft hover:bg-hover"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-reddit px-4 py-1.5 text-xs font-bold text-white hover:bg-reddit-hover"
              >
                {saving ? "Saving..." : "Save profile"}
              </button>
            </div>
          </form>
        )}

        {/* Profile Tabs (Posts / Comments / Communities) */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {["posts", "comments", "communities"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold capitalize transition-colors",
                activeTab === tab
                  ? "bg-reddit text-white"
                  : "bg-surface text-ink-soft hover:bg-hover hover:text-ink",
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Inline Filter Trigger */}
        {activeTab !== "communities" && (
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
        )}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="animate-pulse rounded-2xl border border-line bg-surface p-6">
          <div className="mb-3 h-5 w-1/2 rounded bg-elevated" />
          <div className="h-14 w-full rounded bg-elevated" />
        </div>
      ) : visibleItems.length > 0 ? (
        <div className="space-y-4">
          {activeTab === "posts" &&
            visibleItems.map((post) => (
              <PostCard
                key={idOf(post)}
                post={post}
                showCommunity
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

          {activeTab === "comments" &&
            visibleItems.map((comment) => {
              const cid = idOf(comment);
              const parentPost = comment.post;
              const commName = parentPost?.community?.name || "community";
              const target = parentPost ? `${postPath(parentPost)}#comments` : "#";

              return (
                <article
                  key={cid}
                  className="rounded-2xl border border-line bg-surface p-5 shadow-card"
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                    <CommentIcon className="h-3.5 w-3.5 text-ink-soft" />
                    <Link to={target} className="font-bold text-ink hover:text-reddit">
                      {parentPost?.title || "Post"}
                    </Link>
                    <span>
                      · c/{commName} · {shortTimeAgo(comment.createdAt)}
                    </span>
                  </div>

                  <Link to={target} className="block whitespace-pre-line text-sm text-ink">
                    {comment.body}
                  </Link>

                  <div className="mt-2.5">
                    <VoteControls
                      size="sm"
                      score={comment.score}
                      userVote={getVote("Comment", cid)}
                      disabled={Boolean(parentPost?.deletedBy)}
                      onVote={async (val) => {
                        const res = await castCommentVote(comment, val);
                        if (res) {
                          setApiState((prev) => ({
                            ...prev,
                            items: prev.items.map((c) =>
                              idOf(c) === cid ? { ...c, score: res.score } : c,
                            ),
                          }));
                        }
                      }}
                    />
                  </div>
                </article>
              );
            })}

          {activeTab === "communities" &&
            visibleItems.map((comm) => (
              <Link
                key={idOf(comm)}
                to={communityPath(comm.name)}
                className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-ink-muted/50"
              >
                <Avatar name={comm.name} src={comm.icon} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink">c/{comm.name}</p>
                  <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <UsersIcon className="h-3.5 w-3.5" />
                    <span>{pluralize(comm.membercount || 1, "member")}</span>
                  </p>
                  {comm.description && (
                    <p className="mt-1 line-clamp-1 text-xs text-ink-soft">
                      {comm.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}

          {nextCursor && !searchQuery.trim() && (
            <div ref={sentinelRef} className="py-3 text-center text-xs text-ink-muted">
              {loadingMore ? "Loading more..." : ""}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="font-serif text-lg font-bold text-ink">
            No {activeTab} yet
          </p>
          {isOwnProfile && activeTab === "posts" && (
            <button
              type="button"
              onClick={() => openQuickPostModal("")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-reddit px-5 py-2 text-xs font-bold text-white hover:bg-reddit-hover"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Create Post</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}