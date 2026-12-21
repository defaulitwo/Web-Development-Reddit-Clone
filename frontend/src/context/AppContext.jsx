import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onSessionExpired } from "../api/client.js";
import { authApi, commentsApi, communitiesApi, postsApi, profileApi } from "../api/services.js";
import { idOf } from "../utils/helpers.js";
import { readStorage, writeStorage } from "../utils/storage.js";
import { AppContext } from "./useApp.js";

const DEFAULT_PAGE_CONTEXT = {
  mode: "feed", // 'feed' | 'community' | 'post' | 'profile'
  feedKey: "home",
  sort: "new",
  onSortChange: null,
  community: null,
  post: null,
  onFocusComment: null,
  onVotePost: null,
  profileUser: null,
  profileData: null,
  isOwnProfile: false,
  onEditProfile: null,
};

function mergeCommunities(...lists) {
  const map = new Map();
  lists.flat().forEach((item) => {
    if (!item || typeof item !== "object" || !item.name) return;
    const key = String(item.lowername || item.name).toLowerCase();
    const prev = map.get(key) || {};
    map.set(key, {
      ...prev,
      ...item,
      _id: idOf(item) || idOf(prev) || key,
      lowername: key,
    });
  });
  return Array.from(map.values());
}

export function AppProvider({ children }) {
  // Light / Dark theme (persisted cleanly in localStorage)
  const [theme, setTheme] = useState(() => {
    const saved = readStorage("theme", null);
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    writeStorage("theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  // Authentication & current user profile
  const [user, setUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Live communities from backend
  const [communities, setCommunities] = useState([]);
  const [joinedCommunities, setJoinedCommunities] = useState([]);

  // Tracks active user's vote direction so clicking an active vote sends value: 0 to PUT /vote
  const [voteMap, setVoteMap] = useState(() => readStorage("votes", {}));

  // Global search & active page context for the Reactive Right Sidebar
  const [searchQuery, setSearchQuery] = useState("");
  const [pageContext, setPageContextState] = useState(DEFAULT_PAGE_CONTEXT);

  // Modals & mobile sidebar drawer
  const [authModal, setAuthModal] = useState({ open: false, tab: "login" });
  const [createCommunityOpen, setCreateCommunityOpen] = useState(false);
  const [quickPostModal, setQuickPostModal] = useState({ open: false, communityName: "" });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(1);

  // Feed refresh counter
  const [feedVersion, setFeedVersion] = useState(0);
  const bumpFeed = useCallback(() => setFeedVersion((v) => v + 1), []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message, tone = "success") => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 3600);
    },
    [dismissToast],
  );

  const openAuthModal = useCallback((tab = "login") => {
    setAuthModal({ open: true, tab });
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModal((prev) => ({ ...prev, open: false }));
  }, []);

  const openCreateCommunityModal = useCallback(() => {
    setCreateCommunityOpen(true);
  }, []);

  const closeCreateCommunityModal = useCallback(() => {
    setCreateCommunityOpen(false);
  }, []);

  const openQuickPostModal = useCallback((communityName = "") => {
    setQuickPostModal({ open: true, communityName });
  }, []);

  const closeQuickPostModal = useCallback(() => {
    setQuickPostModal({ open: false, communityName: "" });
  }, []);

  const rememberCommunities = useCallback((items) => {
    if (!items?.length) return;
    setCommunities((prev) => mergeCommunities(prev, items));
  }, []);

  const forgetCommunity = useCallback((nameOrId) => {
    if (!nameOrId) return;
    const target = String(nameOrId).toLowerCase();
    const keep = (c) =>
      String(idOf(c)).toLowerCase() !== target &&
      String(c.lowername || c.name).toLowerCase() !== target;
    setCommunities((prev) => prev.filter(keep));
    setJoinedCommunities((prev) => prev.filter(keep));
  }, []);

  const loadAuthenticatedState = useCallback(async () => {
    const me = await authApi.me();
    setUser(me);
    try {
      const joined = await communitiesApi.listJoined();
      setJoinedCommunities(joined);
      rememberCommunities(joined);
    } catch {
      setJoinedCommunities([]);
    }
    try {
      const prof = await profileApi.me();
      setMyProfile(prof?.profile || null);
    } catch {
      setMyProfile(null);
    }
    return me;
  }, [rememberCommunities]);

  // Bootstrap live communities & restore session cookie
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const list = await communitiesApi.list({ limit: 100 });
        if (!active) return;
        setCommunities(list);

        const token = await authApi.refresh();
        if (!active) return;
        if (token) {
          await loadAuthenticatedState();
        }
      } catch {
        // Unauthenticated or server offline; individual pages display API errors cleanly
      } finally {
        if (active) setAuthReady(true);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [loadAuthenticatedState]);

  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
      setMyProfile(null);
      setJoinedCommunities([]);
      notify("Your session expired. Please sign in again.", "info");
    });
  }, [notify]);

  /* ----------------------------- Auth actions ---------------------------- */
  const login = useCallback(
    async (username, password) => {
      await authApi.login(username.trim(), password);
      const me = await loadAuthenticatedState();
      notify(`Welcome back, u/${me.username}!`);
      return me;
    },
    [loadAuthenticatedState, notify],
  );

  const register = useCallback(
    async ({ username, email, password }) => {
      await authApi.register({
        username: username.trim(),
        email: email.trim(),
        password,
      });
      await authApi.login(username.trim(), password);
      const me = await loadAuthenticatedState();
      notify(`Account created! Welcome to Rockit, u/${me.username}.`);
      return me;
    },
    [loadAuthenticatedState, notify],
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setMyProfile(null);
    setJoinedCommunities([]);
    notify("Signed out of Rockit.", "info");
  }, [notify]);

  /* -------------------------- Communities state -------------------------- */
  const allCommunities = useMemo(
    () => mergeCommunities(communities, joinedCommunities),
    [communities, joinedCommunities],
  );

  const isCommunityJoined = useCallback(
    (nameOrCommunity) => {
      const target =
        typeof nameOrCommunity === "string"
          ? nameOrCommunity
          : nameOrCommunity?.lowername || nameOrCommunity?.name;
      if (!target) return false;
      const lower = String(target).toLowerCase();
      return joinedCommunities.some(
        (c) => String(c.lowername || c.name).toLowerCase() === lower,
      );
    },
    [joinedCommunities],
  );

  const resolveCommunity = useCallback(
    (name) => {
      if (!name) return null;
      const lower = String(name).toLowerCase();
      return (
        allCommunities.find(
          (c) => String(c.lowername || c.name).toLowerCase() === lower,
        ) || null
      );
    },
    [allCommunities],
  );

  const createNewCommunity = useCallback(
    async ({ name, description, icon, backgroundbanner }) => {
      if (!user) {
        openAuthModal("login");
        throw new Error("Please sign in to create a community.");
      }

      const trimmed = name.trim();
      const created = await communitiesApi.create({
        name: trimmed,
        description: description.trim(),
        icon: icon?.trim() || "",
        backgroundbanner: backgroundbanner?.trim() || "",
      });
      rememberCommunities([created]);
      setJoinedCommunities((prev) => mergeCommunities(prev, [created]));
      notify(`Launched c/${created.name || trimmed}!`);
      return created;
    },
    [notify, openAuthModal, rememberCommunities, user],
  );

  const toggleJoinCommunity = useCallback(
    async (community) => {
      if (!community?.name) return;
      if (!user) {
        openAuthModal("login");
        return;
      }

      const lower = String(community.lowername || community.name).toLowerCase();
      const currentlyJoined = isCommunityJoined(lower);
      const identifier = idOf(community);
      if (!identifier) return;

      try {
        if (currentlyJoined) {
          const updated = await communitiesApi.leave(identifier);
          setJoinedCommunities((prev) =>
            prev.filter((c) => String(c.lowername || c.name).toLowerCase() !== lower),
          );
          if (updated?.name) rememberCommunities([updated]);
          notify(`Left c/${community.name}`, "info");
        } else {
          const updated = await communitiesApi.join(identifier);
          const nextComm = updated?.name
            ? updated
            : { ...community, membercount: (community.membercount || 1) + 1 };
          setJoinedCommunities((prev) => mergeCommunities(prev, [nextComm]));
          rememberCommunities([nextComm]);
          notify(`Joined c/${community.name}!`);
        }
      } catch (error) {
        notify(error.message || "Could not update community membership.", "error");
      }
    },
    [isCommunityJoined, notify, openAuthModal, rememberCommunities, user],
  );

  /* ------------------------------- Voting -------------------------------- */
  const voteKeyFor = useCallback(
    (targetType, id) => `${user?.id || "guest"}:${targetType}:${id}`,
    [user?.id],
  );

  const getVote = useCallback(
    (targetType, id) => (user ? voteMap[voteKeyFor(targetType, id)] || 0 : 0),
    [user, voteKeyFor, voteMap],
  );

  const recordVote = useCallback(
    (targetType, id, value) => {
      const key = voteKeyFor(targetType, id);
      setVoteMap((prev) => {
        const next = { ...prev };
        if (value === 0) delete next[key];
        else next[key] = value;
        writeStorage("votes", next);
        return next;
      });
    },
    [voteKeyFor],
  );

  const castPostVote = useCallback(
    async (post, nextValue) => {
      const postId = idOf(post);
      if (!postId) return null;
      if (!user) {
        openAuthModal("login");
        return null;
      }

      const prevVote = getVote("Post", postId);
      const optimisticScore = (Number(post.score) || 0) + (nextValue - prevVote);
      recordVote("Post", postId, nextValue);

      try {
        const res = await postsApi.vote(postId, nextValue);
        return { score: res.score ?? optimisticScore, value: nextValue };
      } catch (error) {
        recordVote("Post", postId, prevVote);
        notify(error.message || "Could not register vote.", "error");
        throw error;
      }
    },
    [getVote, notify, openAuthModal, recordVote, user],
  );

  const castCommentVote = useCallback(
    async (comment, nextValue) => {
      const commentId = idOf(comment);
      if (!commentId) return null;
      if (!user) {
        openAuthModal("login");
        return null;
      }

      const prevVote = getVote("Comment", commentId);
      const optimisticScore = (Number(comment.score) || 0) + (nextValue - prevVote);
      recordVote("Comment", commentId, nextValue);

      try {
        const res = await commentsApi.vote(commentId, nextValue);
        return { score: res.score ?? optimisticScore, value: nextValue };
      } catch (error) {
        recordVote("Comment", commentId, prevVote);
        notify(error.message || "Could not vote on comment.", "error");
        throw error;
      }
    },
    [getVote, notify, openAuthModal, recordVote, user],
  );

  /* ----------------------------- Create Post ----------------------------- */
  const createNewPost = useCallback(
    async ({ title, body, community }) => {
      if (!user) {
        openAuthModal("login");
        throw new Error("Please sign in to publish a post.");
      }

      const commId = typeof community === "object" ? idOf(community) : community;
      const commObj = allCommunities.find((c) => idOf(c) === commId);
      const created = await postsApi.create({
        title: title.trim(),
        body: body.trim(),
        community: commId,
      });
      const hydrated = {
        ...created,
        author:
          typeof created.author === "object"
            ? created.author
            : { _id: user.id, username: user.username },
        community:
          typeof created.community === "object"
            ? created.community
            : { _id: commId, name: commObj?.name || "community" },
      };
      bumpFeed();
      notify("Post published!");
      return hydrated;
    },
    [allCommunities, bumpFeed, notify, openAuthModal, user],
  );

  const setPageContext = useCallback((partial) => {
    setPageContextState({ ...DEFAULT_PAGE_CONTEXT, ...partial });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      user,
      myProfile,
      setMyProfile,
      authReady,
      login,
      register,
      logout,
      allCommunities,
      joinedCommunities,
      rememberCommunities,
      forgetCommunity,
      isCommunityJoined,
      resolveCommunity,
      createNewCommunity,
      toggleJoinCommunity,
      getVote,
      castPostVote,
      castCommentVote,
      createNewPost,
      feedVersion,
      bumpFeed,
      searchQuery,
      setSearchQuery,
      pageContext,
      setPageContext,
      authModal,
      openAuthModal,
      closeAuthModal,
      createCommunityOpen,
      openCreateCommunityModal,
      closeCreateCommunityModal,
      quickPostModal,
      openQuickPostModal,
      closeQuickPostModal,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      toasts,
      notify,
      dismissToast,
    }),
    [
      allCommunities,
      authModal,
      authReady,
      bumpFeed,
      castCommentVote,
      castPostVote,
      closeAuthModal,
      closeCreateCommunityModal,
      closeQuickPostModal,
      createCommunityOpen,
      createNewCommunity,
      createNewPost,
      dismissToast,
      feedVersion,
      forgetCommunity,
      getVote,
      isCommunityJoined,
      joinedCommunities,
      login,
      logout,
      mobileSidebarOpen,
      myProfile,
      notify,
      openAuthModal,
      openCreateCommunityModal,
      openQuickPostModal,
      pageContext,
      quickPostModal,
      register,
      rememberCommunities,
      resolveCommunity,
      searchQuery,
      setPageContext,
      theme,
      toasts,
      toggleJoinCommunity,
      toggleTheme,
      user,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}