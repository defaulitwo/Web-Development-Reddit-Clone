import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { useApp } from "../context/useApp.js";
import { compactNumber } from "../utils/format.js";
import { cn, communityPath, idOf } from "../utils/helpers.js";
import Avatar from "./Avatar.jsx";
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CloseIcon,
  CommentIcon,
  EditIcon,
  FilterIcon,
  FlameIcon,
  HomeIcon,
  JoinIcon,
  PlusIcon,
  RocketDownIcon,
  RocketLogoIcon,
  RocketUpIcon,
} from "./Icons.jsx";

// Prototype Frame 3 Filter control ("Best" with Rocket icon, "New" with Clock icon)
function SortFilterControl({ sort = "new", onSortChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  if (!onSortChange) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-hover"
      >
        <span className="inline-flex items-center gap-2.5">
          <FilterIcon className="h-4 w-4 text-ink-soft" />
          <span>Filter</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
          <span>{sort === "top" ? "Best" : "New"}</span>
          <ChevronDownIcon
            className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
          />
        </span>
      </button>

      {open && (
        <div className="mt-1 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop animate-pop-in">
          <button
            type="button"
            onClick={() => {
              onSortChange("top");
              setOpen(false);
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
              sort === "top"
                ? "bg-reddit/12 font-bold text-reddit"
                : "font-medium text-ink hover:bg-hover",
            )}
          >
            <RocketLogoIcon className="h-4 w-4" />
            <span className="flex-1 text-left">Best</span>
            {sort === "top" && <CheckIcon className="h-4 w-4 text-reddit" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onSortChange("new");
              setOpen(false);
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
              sort === "new"
                ? "bg-reddit/12 font-bold text-reddit"
                : "font-medium text-ink hover:bg-hover",
            )}
          >
            <ClockIcon className="h-4 w-4" />
            <span className="flex-1 text-left">New</span>
            {sort === "new" && <CheckIcon className="h-4 w-4 text-reddit" />}
          </button>
        </div>
      )}
    </div>
  );
}

function SidebarContent({ onNavigate }) {
  const {
    user,
    pageContext,
    joinedCommunities,
    allCommunities,
    isCommunityJoined,
    toggleJoinCommunity,
    getVote,
    openCreateCommunityModal,
    openQuickPostModal,
    openAuthModal,
  } = useApp();

  const [communitiesOpen, setCommunitiesOpen] = useState(true);
  const { mode, community, post, sort, onSortChange } = pageContext;

  const displayedCommunities = user ? joinedCommunities : allCommunities;

  const handleOpenNewPost = (communityName = "") => {
    onNavigate?.();
    if (!user) {
      openAuthModal("login");
      return;
    }
    openQuickPostModal(communityName);
  };

  /* -------------------- 1. Dynamic Context Top Section ------------------- */
  const renderContextSection = () => {
    // CONTEXT A: Post Detail Page (Upvote / Downvote + Add comment + Join community)
    if (mode === "post" && post) {
      const postCommunity = community || post.community;
      const commName = postCommunity?.name;
      const joined = commName ? isCommunityJoined(commName) : false;
      const isDeleted = Boolean(post.deletedBy);
      const userVote = getVote("Post", idOf(post));
      const isCreator =
        Boolean(user) &&
        Boolean(postCommunity?.creator) &&
        String(idOf(postCommunity.creator)) === String(user.id);

      return (
        <div className="space-y-1 border-b border-line pb-3">
          {!isDeleted && (
            <>
              <button
                type="button"
                aria-pressed={userVote === 1}
                onClick={() => pageContext.onVotePost?.(userVote === 1 ? 0 : 1)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                  userVote === 1
                    ? "bg-reddit/12 text-reddit"
                    : "text-ink hover:bg-hover",
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <RocketUpIcon
                    className={cn(
                      "h-4 w-4",
                      userVote === 1 ? "text-reddit" : "text-ink-soft",
                    )}
                    active={userVote === 1}
                  />
                  <span>{userVote === 1 ? "Upvoted" : "Upvote"}</span>
                </span>
                <span className="text-xs font-bold tabular-nums">
                  {compactNumber(post.score || 0)}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={userVote === -1}
                onClick={() => pageContext.onVotePost?.(userVote === -1 ? 0 : -1)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                  userVote === -1
                    ? "bg-downvote/15 text-downvote"
                    : "text-ink hover:bg-hover",
                )}
              >
                <RocketDownIcon
                  className={cn(
                    "h-4 w-4",
                    userVote === -1 ? "text-downvote" : "text-ink-soft",
                  )}
                  active={userVote === -1}
                />
                <span>{userVote === -1 ? "Downvoted" : "Downvote"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigate?.();
                  pageContext.onFocusComment?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-hover"
              >
                <CommentIcon className="h-4 w-4 text-ink-soft" />
                <span>Add comment</span>
              </button>
            </>
          )}

          {commName && idOf(postCommunity) && (
            <button
              type="button"
              disabled={isCreator}
              onClick={() => toggleJoinCommunity(postCommunity)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                joined
                  ? "bg-elevated text-ink hover:bg-hover"
                  : "text-ink hover:bg-hover",
                isCreator && "cursor-default opacity-75",
              )}
            >
              {joined ? (
                <>
                  <CheckIcon className="h-4 w-4 text-reddit" />
                  <span>{isCreator ? "Creator · Joined" : "Joined"}</span>
                </>
              ) : (
                <>
                  <JoinIcon className="h-4 w-4 text-ink-soft" />
                  <span>Join community</span>
                </>
              )}
            </button>
          )}
        </div>
      );
    }

    // CONTEXT B: Community Page (Prototype Frame 4: "+ Create post" + "Join community" + Filter)
    if (mode === "community" && community) {
      const joined = isCommunityJoined(community.name);
      const isCreator =
        Boolean(user) &&
        Boolean(community.creator) &&
        String(idOf(community.creator)) === String(user.id);

      return (
        <div className="space-y-1 border-b border-line pb-3">
          <button
            type="button"
            onClick={() => handleOpenNewPost(community.name)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-hover"
          >
            <PlusIcon className="h-4 w-4 text-ink-soft" />
            <span>Create post</span>
          </button>

          {idOf(community) && (
            <button
              type="button"
              disabled={isCreator}
              onClick={() => toggleJoinCommunity(community)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                joined
                  ? "bg-elevated text-ink hover:bg-hover"
                  : "text-ink hover:bg-hover",
                isCreator && "cursor-default opacity-75",
              )}
            >
              {joined ? (
                <>
                  <CheckIcon className="h-4 w-4 text-reddit" />
                  <span>{isCreator ? "Creator · Joined" : "Joined"}</span>
                </>
              ) : (
                <>
                  <JoinIcon className="h-4 w-4 text-ink-soft" />
                  <span>Join community</span>
                </>
              )}
            </button>
          )}

          <SortFilterControl sort={sort} onSortChange={onSortChange} />
        </div>
      );
    }

    // CONTEXT C: Profile Page (Prototype Frame 9 note: "+ Create post" ONLY on own profile!)
    if (mode === "profile") {
      if (!pageContext.isOwnProfile && !onSortChange) return null;

      return (
        <div className="space-y-1 border-b border-line pb-3">
          {pageContext.isOwnProfile && (
            <button
              type="button"
              onClick={() => handleOpenNewPost("")}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-hover"
            >
              <PlusIcon className="h-4 w-4 text-ink-soft" />
              <span>Create post</span>
            </button>
          )}

          {pageContext.isOwnProfile && pageContext.onEditProfile && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                pageContext.onEditProfile();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-hover"
            >
              <EditIcon className="h-4 w-4 text-ink-soft" />
              <span>Edit profile</span>
            </button>
          )}

          <SortFilterControl sort={sort} onSortChange={onSortChange} />
        </div>
      );
    }

    // CONTEXT D: Home / Popular Feed (Prototype Frames 2 & 3)
    if (!onSortChange) return null;
    return (
      <div className="border-b border-line pb-2.5">
        <SortFilterControl sort={sort} onSortChange={onSortChange} />
      </div>
    );
  };

  const navLinkClass = ({ isActive }) =>
    cn(
      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
      isActive
        ? "bg-reddit/12 font-bold text-reddit"
        : "font-medium text-ink hover:bg-hover",
    );

  const contextSection = renderContextSection();

  return (
    <div className="space-y-3">
      {contextSection}

      {/* 2. Persistent Navigation Section */}
      <div>
        <p className="px-3 pb-1.5 text-xs font-semibold text-ink-muted">Navigation</p>
        <nav aria-label="Main navigation" className="space-y-0.5">
          <NavLink to="/" end onClick={onNavigate} className={navLinkClass}>
            <HomeIcon className="h-4 w-4 shrink-0" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/popular" onClick={onNavigate} className={navLinkClass}>
            <FlameIcon className="h-4 w-4 shrink-0" />
            <span>Popular</span>
          </NavLink>
        </nav>
      </div>

      {/* 3. Collapsible "My communities" Section */}
      <div className="border-t border-line pt-2.5">
        <button
          type="button"
          onClick={() => setCommunitiesOpen((prev) => !prev)}
          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-hover hover:text-ink"
        >
          <ChevronDownIcon
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              !communitiesOpen && "-rotate-90",
            )}
          />
          <span>{user ? "My communities" : "Communities"}</span>
        </button>

        {communitiesOpen && (
          <div className="mt-1 space-y-0.5">
            {displayedCommunities.length > 0 ? (
              displayedCommunities.map((comm) => (
                <NavLink
                  key={comm._id || comm.name}
                  to={communityPath(comm.name)}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-reddit/12 font-bold text-reddit"
                        : "font-medium text-ink hover:bg-hover",
                    )
                  }
                >
                  <Avatar name={comm.name} src={comm.icon} size="xs" />
                  <span className="truncate">c/{comm.name}</span>
                </NavLink>
              ))
            ) : (
              <p className="px-3 py-2 text-xs text-ink-muted">
                {user
                  ? "You haven't joined any communities yet."
                  : "No communities created yet."}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 4. "+ Start a community" Footer Action */}
      <div className="border-t border-line pt-2">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            if (!user) openAuthModal("login");
            else openCreateCommunityModal();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-reddit/12 hover:text-reddit"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Start a community</span>
        </button>
      </div>
    </div>
  );
}

export default function ReactiveSidebar() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useApp();

  return (
    <>
      {/* Desktop Sticky Right Sidebar */}
      <aside aria-label="Context and navigation sidebar" className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100dvh-6rem)] w-full max-w-[264px] overflow-y-auto scrollbar-thin rounded-2xl border border-line bg-surface p-3.5 shadow-card">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-fade-in"
          />
          <div className="fixed top-0 right-0 bottom-0 w-76 max-w-[85vw] overflow-y-auto border-l border-line bg-surface p-4 shadow-pop animate-slide-up">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
              <span className="font-serif text-lg font-bold text-ink">Rockit</span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setMobileSidebarOpen(false)}
                className="rounded-full p-1.5 text-ink-muted hover:bg-hover hover:text-ink"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <SidebarContent onNavigate={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}