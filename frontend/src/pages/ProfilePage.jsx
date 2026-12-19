import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { asList, postsApi, profileApi } from "../api/services.js";
import Avatar from "../components/Avatar.jsx";
import {
  ChevronDownIcon,
  ClockIcon,
  EditIcon,
  FilterIcon,
  PlusIcon,
  RocketLogoIcon,
} from "../components/Icons.jsx";
import PostCard from "../components/PostCard.jsx";
import { useApp } from "../context/useApp.js";
import { cn, idOf, isHttpUrl } from "../utils/helpers.js";

export default function ProfilePage() {
  const { username: paramUsername } = useParams();
  const {
    user,
    myProfile,
    setMyProfile,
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

  const [sort, setSort] = useState("new");
  const [filterOpen, setFilterOpen] = useState(false);
  const [apiState, setApiState] = useState({
    key: "",
    profileUser: null,
    profileData: null,
    posts: [],
    notFound: false,
  });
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

  const queryKey = `${targetUsername}:${isOwnProfile}:${feedVersion}`;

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

      let authoredPosts = [];
      if (!notFound) {
        if (isOwnProfile && user) {
          try {
            const myPostsRes = await profileApi.myPosts({ limit: 50 });
            authoredPosts = asList(myPostsRes).map((p) => ({
              ...p,
              author: p.author?.username
                ? p.author
                : { _id: user.id, username: user.username },
            }));
          } catch {
            authoredPosts = [];
          }
        } else {
          try {
            const feed = await postsApi.list({ sort: "new", limit: 100 });
            authoredPosts = asList(feed).filter(
              (p) => (p.author?.username || "").toLowerCase() === targetUsername,
            );
          } catch {
            authoredPosts = [];
          }
        }
      }

      if (!active) return;
      setApiState({
        key: queryKey,
        profileUser: pUser,
        profileData: pData,
        posts: authoredPosts,
        notFound,
      });
    }

    fetchProfileBundle();
    return () => {
      active = false;
    };
  }, [isOwnProfile, myProfile, queryKey, targetUsername, user]);

  const loading = Boolean(targetUsername) && apiState.key !== queryKey;
  const profileUser = apiState.profileUser;
  const profileData =
    localOverride?.key === queryKey ? localOverride.data : apiState.profileData;

  const openEditor = useCallback(() => {
    setDisplayName(profileData?.displayName || "");
    setBio(profileData?.bio || "");
    setAvatar(profileData?.avatar || "");
    setBanner(profileData?.banner || "");
    setEditing(true);
  }, [profileData]);

  useEffect(() => {
    setPageContext({
      mode: "profile",
      profileUser:
        profileUser || (targetUsername ? { username: targetUsername } : null),
      profileData,
      isOwnProfile,
      sort,
      onSortChange: setSort,
      onEditProfile: isOwnProfile ? openEditor : null,
    });
  }, [isOwnProfile, openEditor, profileData, profileUser, setPageContext, sort, targetUsername]);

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

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? apiState.posts.filter(
          (p) =>
            (p.title || "").toLowerCase().includes(q) ||
            (p.body || "").toLowerCase().includes(q),
        )
      : apiState.posts;

    return [...filtered].sort((a, b) =>
      sort === "top"
        ? (Number(b.score) || 0) - (Number(a.score) || 0)
        : new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );
  }, [apiState.posts, searchQuery, sort]);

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
      {/* Overlapping Avatar + u/user_name + Filter matching Prototype Frame 9 */}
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

        {/* Inline Filter Trigger matching Frame 9 */}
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

      {/* Authored Posts List */}
      {loading ? (
        <div className="animate-pulse rounded-2xl border border-line bg-surface p-6">
          <div className="mb-3 h-5 w-1/2 rounded bg-elevated" />
          <div className="h-14 w-full rounded bg-elevated" />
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
                  posts: prev.posts.map((p) =>
                    idOf(p) === idOf(updated) ? { ...p, ...updated } : p,
                  ),
                }))
              }
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="font-serif text-lg font-bold text-ink">
            No posts published yet
          </p>
          {isOwnProfile && (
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