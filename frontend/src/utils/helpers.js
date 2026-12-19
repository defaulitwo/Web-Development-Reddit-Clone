export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

// Mongo references arrive either populated ({ _id, username/name }) or as raw id strings.
export function idOf(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value._id ?? value.id ?? null;
}

export function communityPath(name) {
  return `/c/${encodeURIComponent(name || "general")}`;
}

export function postPath(post) {
  const name =
    typeof post?.community === "object" && post?.community?.name
      ? post.community.name
      : "community";
  return `${communityPath(name)}/post/${encodeURIComponent(idOf(post))}`;
}

export function userPath(username) {
  return `/u/${encodeURIComponent(username || "deleted")}`;
}

// Matches the vibrant circular community/user indicators in the Canva prototype
const PALETTE = [
  "#38b6ff", // sky blue (c/community1 & user avatar in prototype)
  "#ff5757", // coral red (c/community2)
  "#00bf63", // emerald green (c/community3)
  "#cb6ce6", // orchid purple (community header avatar in prototype)
  "#ff6b2c", // rockit orange
  "#6a5cff", // indigo
  "#f59e0b", // amber
  "#14b8a6", // teal
];

export function colorFor(text = "") {
  const normalized = String(text).trim().toLowerCase();
  if (!normalized) return "#a1a1aa";
  let hash = 0;
  for (const char of normalized) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

export function isHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Converts a flat array of comments (with `parent` ObjectId/null) into a sorted nested tree.
export function buildCommentTree(comments = [], sort = "best") {
  const byId = new Map();
  const roots = [];

  comments.forEach((comment) => {
    const id = idOf(comment);
    if (!id) return;
    byId.set(String(id), { ...comment, children: [] });
  });

  comments.forEach((comment) => {
    const id = idOf(comment);
    if (!id) return;
    const node = byId.get(String(id));
    const parentId = idOf(comment.parent);
    if (parentId && byId.has(String(parentId))) {
      byId.get(String(parentId)).children.push(node);
    } else {
      roots.push(node);
    }
  });

  const comparator =
    sort === "new"
      ? (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      : (a, b) =>
          (Number(b.score) || 0) - (Number(a.score) || 0) ||
          new Date(a.createdAt || 0) - new Date(b.createdAt || 0);

  const sortBranch = (nodes) => {
    nodes.sort(comparator);
    nodes.forEach((node) => sortBranch(node.children));
  };

  sortBranch(roots);
  return roots;
}