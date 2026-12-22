import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { asList, authApi } from "../api/services.js";
import { useApp } from "../context/useApp.js";
import { useChat } from "../context/useChat.js";
import { communityPath, userPath } from "../utils/helpers.js";
import Avatar from "./Avatar.jsx";
import {
  CloseIcon,
  CommentIcon,
  MenuIcon,
  MoonIcon,
  PlusIcon,
  RocketLogoIcon,
  SearchIcon,
  SunIcon,
  UserIcon,
} from "./Icons.jsx";

export default function Header() {
  const {
    theme,
    toggleTheme,
    user,
    myProfile,
    logout,
    allCommunities,
    searchQuery,
    setSearchQuery,
    pageContext,
    openAuthModal,
    openCreateCommunityModal,
    openQuickPostModal,
    setMobileSidebarOpen,
  } = useApp();
  const { unreadCount } = useChat();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchFocused, setSearchFocused] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userSearch, setUserSearch] = useState({ q: "", items: [] });

  const searchInputRef = useRef(null);
  const userMenuRef = useRef(null);
  const searchBoxRef = useRef(null);

  const trimmedQuery = searchQuery.trim();

  // Debounced backend user search (GET /api/users/search?q=...)
  useEffect(() => {
    if (!trimmedQuery) return undefined;

    let active = true;
    const timer = window.setTimeout(() => {
      authApi
        .searchUsers({ q: trimmedQuery, limit: 5 })
        .then((data) => {
          if (active) setUserSearch({ q: trimmedQuery, items: asList(data) });
        })
        .catch(() => {
          if (active) setUserSearch({ q: trimmedQuery, items: [] });
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const matchingUsers =
    trimmedQuery && userSearch.q === trimmedQuery ? userSearch.items : [];

  // Press "/" anywhere outside an input to jump to search
  useEffect(() => {
    const onKeyDown = (event) => {
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) &&
        !document.activeElement?.isContentEditable
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === "Escape") {
        setSearchFocused(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const onPointerDown = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Context-aware search placeholder matching Prototype Frames 2, 4, 8, and 9
  const activeCommunityName =
    pageContext.community?.name || pageContext.post?.community?.name || "";

  const searchPlaceholder = activeCommunityName
    ? `Search in c/${activeCommunityName}`
    : pageContext.mode === "profile" && pageContext.profileUser?.username
      ? `Search in u/${pageContext.profileUser.username}`
      : "Search Rockit";

  const matchingCommunities = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return allCommunities.slice(0, 5);
    return allCommunities
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [allCommunities, trimmedQuery]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setSearchFocused(false);
    const isSearchablePage =
      location.pathname === "/" ||
      location.pathname === "/popular" ||
      /^\/c\/[^/]+$/.test(location.pathname) ||
      /^\/u\/[^/]+$/.test(location.pathname) ||
      location.pathname === "/profile";

    if (!isSearchablePage) {
      if (activeCommunityName) {
        navigate(communityPath(activeCommunityName));
      } else {
        navigate("/");
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-[1440px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6 lg:grid-cols-[1fr_minmax(0,680px)_1fr]">
        {/* Left: Rockit Logo */}
        <div className="flex items-center">
          <Link
            to="/"
            onClick={() => setSearchQuery("")}
            className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-reddit"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-reddit text-white shadow-xs transition-transform duration-150 group-hover:scale-105">
              <RocketLogoIcon className="h-5 w-5" />
            </span>
            <span className="font-serif text-2xl font-bold tracking-tight text-ink">
              Rockit
            </span>
          </Link>
        </div>

        {/* Center: Context-Aware Search Bar */}
        <div ref={searchBoxRef} className="relative w-full">
          <form onSubmit={handleSearchSubmit} className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 w-full rounded-full border border-line bg-elevated pr-10 pl-10 text-sm text-ink placeholder:text-ink-muted transition-colors hover:bg-hover focus:border-reddit focus:bg-surface focus:outline-none"
            />

            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:bg-hover hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Instant community & user suggestions popover */}
          {searchFocused && (matchingCommunities.length > 0 || trimmedQuery) && (
            <div className="absolute top-12 right-0 left-0 z-50 overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-pop animate-pop-in">
              {activeCommunityName && trimmedQuery && (
                <div className="mb-1 flex items-center justify-between rounded-xl bg-reddit/10 px-3 py-2 text-xs text-ink">
                  <span>
                    Filtering <strong>c/{activeCommunityName}</strong> for &ldquo;
                    {trimmedQuery}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      navigate("/");
                    }}
                    className="font-bold text-reddit hover:underline"
                  >
                    Search all Rockit
                  </button>
                </div>
              )}

              <p className="px-3 pt-1.5 pb-1 text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                {trimmedQuery ? "Matching communities" : "Communities"}
              </p>

              {matchingCommunities.length > 0 ? (
                <ul className="space-y-0.5">
                  {matchingCommunities.map((comm) => (
                    <li key={comm._id || comm.name}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          setSearchQuery("");
                          navigate(communityPath(comm.name));
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-hover"
                      >
                        <Avatar name={comm.name} src={comm.icon} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-ink">c/{comm.name}</p>
                          {comm.description && (
                            <p className="truncate text-xs text-ink-muted">
                              {comm.description}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-ink-muted">
                          {comm.membercount || 1} member
                          {(comm.membercount || 1) === 1 ? "" : "s"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-2 text-xs text-ink-muted">
                  No communities matching &ldquo;{trimmedQuery}&rdquo;. Press Enter to filter posts.
                </p>
              )}

              {trimmedQuery && (
                <div className="mt-2 border-t border-line pt-2">
                  <p className="px-3 pt-1 pb-1 text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                    Matching users
                  </p>

                  {matchingUsers.length > 0 ? (
                    <ul className="space-y-0.5">
                      {matchingUsers.map((u) => (
                        <li key={u.id || u.username}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchQuery("");
                              navigate(userPath(u.username));
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-hover"
                          >
                            <Avatar
                              name={u.username}
                              src={u.avatar}
                              color="#38b6ff"
                              size="sm"
                              showInitial
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-ink">
                                u/{u.username}
                              </p>
                              {u.displayName && (
                                <p className="truncate text-xs text-ink-muted">
                                  {u.displayName}
                                </p>
                              )}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-2 text-xs text-ink-muted">
                      No users matching &ldquo;{trimmedQuery}&rdquo;.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Dark Mode Toggle, Account Avatar / Auth, Mobile Menu */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          {user && (
            <Link
              to="/messages"
              aria-label="Messages"
              title="Messages"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink"
            >
              <CommentIcon className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-reddit px-1 text-center text-[10px] leading-4 font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-reddit"
          >
            {theme === "dark" ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>

          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                aria-label="Account menu"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-reddit"
              >
                <Avatar
                  name={user.username}
                  src={myProfile?.avatar}
                  color="#38b6ff"
                  size="md"
                  showInitial
                />
                <span className="hidden max-w-[110px] truncate text-xs font-bold text-ink xl:inline">
                  u/{user.username}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-surface p-2 shadow-pop animate-pop-in">
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-ink">
                      {myProfile?.displayName || `u/${user.username}`}
                    </p>
                    <p className="truncate text-xs text-ink-muted">u/{user.username}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      to={userPath(user.username)}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-hover"
                    >
                      <UserIcon className="h-4 w-4 text-ink-muted" />
                      <span>View profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        openQuickPostModal(activeCommunityName);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-hover"
                    >
                      <PlusIcon className="h-4 w-4 text-ink-muted" />
                      <span>Create post</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        openCreateCommunityModal();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-hover"
                    >
                      <RocketLogoIcon className="h-4 w-4 text-reddit" />
                      <span>Start a community</span>
                    </button>
                  </div>

                  <div className="border-t border-line pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-500 hover:bg-red-500/10"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="rounded-full bg-reddit px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-reddit-hover"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="hidden rounded-full border border-line bg-elevated px-3.5 py-1.5 text-sm font-bold text-ink transition-colors hover:bg-hover sm:inline-flex"
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile Sidebar Trigger */}
          <button
            type="button"
            aria-label="Open navigation sidebar"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-hover lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}