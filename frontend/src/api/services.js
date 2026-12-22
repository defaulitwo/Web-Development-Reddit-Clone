// Maps strictly to existing Express routes in backend/routes/*.js.
// No non-existent backend endpoints are invented here.
import { apiRequest, refreshSession, setAccessToken } from "./client.js";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const asList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const enc = encodeURIComponent;

/* ----------------------------- auth / users ----------------------------- */
export const authApi = {
  async login(username, password) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: { username, password },
      auth: false,
    });
    setAccessToken(data.accessToken);
    return data;
  },
  register: ({ username, email, password }) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: { username, email, password },
      auth: false,
    }),
  async logout() {
    try {
      await apiRequest("/auth/logout", { method: "POST", auth: false });
    } finally {
      setAccessToken(null);
    }
  },
  refresh: refreshSession,
  me: () => apiRequest("/users/me"),
  getUserById: (id) => apiRequest(`/users/${enc(id)}`, { auth: false }),
  searchUsers: ({ q, limit = 5, after } = {}) =>
    apiRequest(`/users/search${query({ q, limit, after })}`, { auth: false }),
};

/* --------------------------------- posts -------------------------------- */
export const postsApi = {
  // GET /api/posts?sort=new|top&community=<communityObjectId>&limit=&after=
  list: ({ sort = "new", community, limit = 15, after } = {}) =>
    apiRequest(`/posts${query({ sort, community, limit, after })}`, { auth: false }),
  get: (id) => apiRequest(`/posts/${enc(id)}`, { auth: false }),
  create: ({ title, body, community }) =>
    apiRequest("/posts", { method: "POST", body: { title, body, community } }),
  update: (id, { title, body }) =>
    apiRequest(`/posts/${enc(id)}`, { method: "PATCH", body: { title, body } }),
  remove: (id) => apiRequest(`/posts/${enc(id)}`, { method: "DELETE" }),
  vote: (id, value) =>
    apiRequest(`/posts/${enc(id)}/vote`, { method: "PUT", body: { value } }),
  summarize: (id) =>
    apiRequest(`/ai/posts/${enc(id)}/summarize`, { method: "POST", auth: false }),
};

/* ------------------------------- comments ------------------------------- */
export const commentsApi = {
  list: (postId, { sort = "new", limit = 15, after } = {}) =>
    apiRequest(
      `/posts/${enc(postId)}/comments${query({ sort, limit, after })}`,
      { auth: false },
    ),
  // Fetches all pages of comments for a post so nested trees render completely.
  async listAll(postId, { sort = "new", maxPages = 10 } = {}) {
    const all = [];
    let after;
    for (let page = 0; page < maxPages; page += 1) {
      const data = await apiRequest(
        `/posts/${enc(postId)}/comments${query({ sort, limit: 100, after })}`,
        { auth: false },
      );
      all.push(...asList(data));
      if (!data?.pagination?.hasNextPage || !data.pagination.after) break;
      after = data.pagination.after;
    }
    return all;
  },
  create: (postId, { body, parent }) =>
    apiRequest(`/posts/${enc(postId)}/comments`, {
      method: "POST",
      body: { body, ...(parent ? { parent } : {}) },
    }),
  update: (id, body) =>
    apiRequest(`/comments/${enc(id)}`, { method: "PATCH", body: { body } }),
  remove: (id) => apiRequest(`/comments/${enc(id)}`, { method: "DELETE" }),
  vote: (id, value) =>
    apiRequest(`/comments/${enc(id)}/vote`, { method: "PUT", body: { value } }),
};

/* ------------------------------ communities ----------------------------- */
const unwrapCommunity = (data) => data?.community ?? data;

export const communitiesApi = {
  list: async ({ limit = 100, after } = {}) =>
    asList(await apiRequest(`/communities${query({ limit, after })}`, { auth: false })),
  get: async (id) =>
    unwrapCommunity(await apiRequest(`/communities/${enc(id)}`, { auth: false })),
  members: (id, { q = "", limit = 6, after } = {}) =>
    apiRequest(`/communities/${enc(id)}/members${query({ q, limit, after })}`, {
      auth: false,
    }),
  listJoined: async () => asList(await apiRequest("/communities/me/joined")),
  create: async ({ name, description = "", icon = "", backgroundbanner = "" }) =>
    unwrapCommunity(
      await apiRequest("/communities", {
        method: "POST",
        body: { name, description, icon, backgroundbanner },
      }),
    ),
  update: async (id, payload) =>
    unwrapCommunity(
      await apiRequest(`/communities/${enc(id)}`, { method: "PATCH", body: payload }),
    ),
  remove: (id) =>
    apiRequest(`/communities/${enc(id)}`, { method: "DELETE" }),
  join: async (id) =>
    unwrapCommunity(
      await apiRequest(`/communities/${enc(id)}/join`, { method: "POST" }),
    ),
  leave: async (id) =>
    unwrapCommunity(
      await apiRequest(`/communities/${enc(id)}/join`, { method: "DELETE" }),
    ),
  addModerator: async (id, username) =>
    unwrapCommunity(
      await apiRequest(`/communities/${enc(id)}/moderators`, {
        method: "POST",
        body: { username },
      }),
    ),
  removeModerator: async (id, username) =>
    unwrapCommunity(
      await apiRequest(`/communities/${enc(id)}/moderators/${enc(username)}`, {
        method: "DELETE",
      }),
    ),
};

/* -------------------------------- profile ------------------------------- */
export const profileApi = {
  getByUsername: (username) =>
    apiRequest(`/profile/${enc(username)}`, { auth: false }),
  me: () => apiRequest("/profile/me"),
  update: (payload) => apiRequest("/profile/me", { method: "PUT", body: payload }),
  myCommunities: ({ limit = 12, after } = {}) =>
    apiRequest(`/profile/me/communities${query({ limit, after })}`),
  myPosts: ({ sort = "new", limit = 12, after } = {}) =>
    apiRequest(`/profile/me/posts${query({ sort, limit, after })}`),
  myComments: ({ sort = "new", limit = 12, after } = {}) =>
    apiRequest(`/profile/me/comments${query({ sort, limit, after })}`),
  userCommunities: (username, { limit = 12, after } = {}) =>
    apiRequest(`/profile/${enc(username)}/communities${query({ limit, after })}`, { auth: false }),
  userPosts: (username, { sort = "new", limit = 12, after } = {}) =>
    apiRequest(`/profile/${enc(username)}/posts${query({ sort, limit, after })}`, { auth: false }),
  userComments: (username, { sort = "new", limit = 12, after } = {}) =>
    apiRequest(`/profile/${enc(username)}/comments${query({ sort, limit, after })}`, { auth: false }),
};

/* --------------------------------- chats -------------------------------- */
export const chatsApi = {
  list: () => apiRequest("/chats"),
  start: (username) => apiRequest("/chats", { method: "POST", body: { username } }),
  unreadCount: () => apiRequest("/chats/unread-count"),
  get: (id) => apiRequest(`/chats/${enc(id)}`),
  messages: (id, { limit = 30, after } = {}) =>
    apiRequest(`/chats/${enc(id)}/messages${query({ limit, after })}`),
  send: (id, body) =>
    apiRequest(`/chats/${enc(id)}/messages`, { method: "POST", body: { body } }),
  markRead: (id) => apiRequest(`/chats/${enc(id)}/read`, { method: "PUT" }),
};