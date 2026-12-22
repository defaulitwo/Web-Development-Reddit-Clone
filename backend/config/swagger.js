const idParam = (name = "id", description = "24-hex MongoDB ObjectId") => ({
    name,
    in: "path",
    required: true,
    schema: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
    description,
});

const paginationParams = [
    { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 25 } },
    { name: "after", in: "query", schema: { type: "string" }, description: "Base64url cursor for next page" },
    { name: "before", in: "query", schema: { type: "string" }, description: "Base64url cursor for previous page" },
];

const jsonBody = (schema) => ({
    required: true,
    content: { "application/json": { schema } },
});

const auth = [{ bearerAuth: [] }];

export const swaggerSpec = {
    openapi: "3.0.3",
    info: {
        title: "Rockit API",
        version: "1.0.0",
        description:
            "REST API for Rockit (MERN Reddit Clone) including auth, users, profiles, communities, moderators, posts, nested comments, AI summarization, and 1-to-1 chats.",
    },
    servers: [
        { url: "http://localhost:5000", description: "Local Development" },
        { url: "http://rockit.ddns.net", description: "Production (AWS EC2)" },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Paste the accessToken returned by POST /api/auth/login",
            },
        },
    },
    tags: [
        { name: "Health" },
        { name: "Auth" },
        { name: "Users" },
        { name: "Profile" },
        { name: "Communities" },
        { name: "Posts" },
        { name: "Comments" },
        { name: "AI" },
        { name: "Chats" },
    ],
    paths: {
        /* ------------------------------ Health ------------------------------ */
        "/api/health": {
            get: {
                tags: ["Health"],
                summary: "API health check",
                responses: { 200: { description: '{ "status": "OK" }' } },
            },
        },

        /* ------------------------------- Auth ------------------------------- */
        "/api/auth/register": {
            post: {
                tags: ["Auth"],
                summary: "Register a new user",
                requestBody: jsonBody({
                    type: "object",
                    required: ["username", "email", "password"],
                    properties: {
                        username: { type: "string", minLength: 3, maxLength: 20, example: "alice" },
                        email: { type: "string", format: "email", example: "alice@example.com" },
                        password: { type: "string", minLength: 8, example: "password123" },
                    },
                }),
                responses: { 201: { description: "User created" }, 400: { description: "Validation error" }, 409: { description: "Username or email exists" } },
            },
        },
        "/api/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Login (returns accessToken + sets httpOnly refreshToken cookie)",
                requestBody: jsonBody({
                    type: "object",
                    required: ["username", "password"],
                    properties: {
                        username: { type: "string", example: "alice" },
                        password: { type: "string", example: "password123" },
                    },
                }),
                responses: { 200: { description: "Logged in" }, 401: { description: "Invalid credentials" } },
            },
        },
        "/api/auth/refresh": {
            post: {
                tags: ["Auth"],
                summary: "Rotate refreshToken cookie and return a new accessToken",
                responses: { 200: { description: "New access token issued" }, 401: { description: "Missing/invalid refresh cookie" } },
            },
        },
        "/api/auth/logout": {
            post: {
                tags: ["Auth"],
                summary: "Revoke refresh token and clear cookie",
                responses: { 200: { description: "Logged out" } },
            },
        },

        /* ------------------------------- Users ------------------------------ */
        "/api/users/me": {
            get: {
                tags: ["Users"],
                summary: "Get logged-in user",
                security: auth,
                responses: { 200: { description: "Current user" }, 401: { description: "Unauthorized" } },
            },
            delete: {
                tags: ["Users"],
                summary: "Soft-delete logged-in user and revoke refresh tokens",
                security: auth,
                responses: { 200: { description: "User deleted" } },
            },
        },
        "/api/users/search": {
            get: {
                tags: ["Users"],
                summary: "Search users by username",
                parameters: [
                    { name: "q", in: "query", required: true, schema: { type: "string" }, example: "ali" },
                    ...paginationParams,
                ],
                responses: { 200: { description: "Matching users" }, 400: { description: "Missing query q" } },
            },
        },
        "/api/users/{id}": {
            get: {
                tags: ["Users"],
                summary: "Get public user by ID",
                parameters: [idParam()],
                responses: { 200: { description: "Public user" }, 400: { description: "Invalid ID" }, 404: { description: "Not found" } },
            },
        },

        /* ------------------------------ Profile ----------------------------- */
        "/api/profile/me": {
            get: {
                tags: ["Profile"],
                summary: "Get own profile",
                security: auth,
                responses: { 200: { description: "Own profile" } },
            },
            put: {
                tags: ["Profile"],
                summary: "Update own profile",
                security: auth,
                requestBody: jsonBody({
                    type: "object",
                    properties: {
                        displayName: { type: "string", maxLength: 30 },
                        bio: { type: "string", maxLength: 300 },
                        avatar: { type: "string", example: "https://example.com/avatar.png" },
                        banner: { type: "string", example: "https://example.com/banner.png" },
                    },
                }),
                responses: { 200: { description: "Profile updated" }, 400: { description: "Validation error" } },
            },
        },
        "/api/profile/me/communities": {
            get: { tags: ["Profile"], summary: "List own communities", security: auth, parameters: paginationParams, responses: { 200: { description: "Paginated communities" } } },
        },
        "/api/profile/me/posts": {
            get: { tags: ["Profile"], summary: "List own posts", security: auth, parameters: paginationParams, responses: { 200: { description: "Paginated posts" } } },
        },
        "/api/profile/me/comments": {
            get: { tags: ["Profile"], summary: "List own comments", security: auth, parameters: paginationParams, responses: { 200: { description: "Paginated comments" } } },
        },
        "/api/profile/{username}": {
            get: {
                tags: ["Profile"],
                summary: "Get user profile by username",
                parameters: [{ name: "username", in: "path", required: true, schema: { type: "string" } }],
                responses: { 200: { description: "Profile" }, 404: { description: "Not found" } },
            },
        },
        "/api/profile/{username}/communities": {
            get: {
                tags: ["Profile"],
                summary: "List a user's communities",
                parameters: [{ name: "username", in: "path", required: true, schema: { type: "string" } }, ...paginationParams],
                responses: { 200: { description: "Paginated communities" } },
            },
        },
        "/api/profile/{username}/posts": {
            get: {
                tags: ["Profile"],
                summary: "List a user's posts",
                parameters: [{ name: "username", in: "path", required: true, schema: { type: "string" } }, ...paginationParams],
                responses: { 200: { description: "Paginated posts" } },
            },
        },
        "/api/profile/{username}/comments": {
            get: {
                tags: ["Profile"],
                summary: "List a user's comments",
                parameters: [{ name: "username", in: "path", required: true, schema: { type: "string" } }, ...paginationParams],
                responses: { 200: { description: "Paginated comments" } },
            },
        },

        /* ---------------------------- Communities --------------------------- */
        "/api/communities": {
            get: {
                tags: ["Communities"],
                summary: "List all active communities",
                parameters: paginationParams,
                responses: { 200: { description: "Paginated communities" } },
            },
            post: {
                tags: ["Communities"],
                summary: "Create a community",
                security: auth,
                requestBody: jsonBody({
                    type: "object",
                    required: ["name"],
                    properties: {
                        name: { type: "string", minLength: 3, maxLength: 21, example: "webdev" },
                        description: { type: "string", maxLength: 500, example: "Web development discussions" },
                        icon: { type: "string", example: "" },
                        backgroundbanner: { type: "string", example: "" },
                    },
                }),
                responses: { 201: { description: "Community created" }, 409: { description: "Name already exists" } },
            },
        },
        "/api/communities/me/joined": {
            get: {
                tags: ["Communities"],
                summary: "List communities joined by logged-in user",
                security: auth,
                parameters: paginationParams,
                responses: { 200: { description: "Joined communities" } },
            },
        },
        "/api/communities/{id}": {
            get: {
                tags: ["Communities"],
                summary: "Get community by ID (populates moderators)",
                parameters: [idParam()],
                responses: { 200: { description: "Community details" }, 404: { description: "Not found" } },
            },
            patch: {
                tags: ["Communities"],
                summary: "Update community (creator only)",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    properties: {
                        name: { type: "string", minLength: 3, maxLength: 21 },
                        description: { type: "string", maxLength: 500 },
                        icon: { type: "string" },
                        backgroundbanner: { type: "string" },
                    },
                }),
                responses: { 200: { description: "Updated" }, 403: { description: "Creator only" } },
            },
            delete: {
                tags: ["Communities"],
                summary: "Soft-delete community (creator only)",
                security: auth,
                parameters: [idParam()],
                responses: { 200: { description: "Deleted" }, 403: { description: "Creator only" } },
            },
        },
        "/api/communities/{id}/join": {
            post: { tags: ["Communities"], summary: "Join a community", security: auth, parameters: [idParam()], responses: { 200: { description: "Joined" } } },
            delete: { tags: ["Communities"], summary: "Leave a community", security: auth, parameters: [idParam()], responses: { 200: { description: "Left" } } },
        },
        "/api/communities/{id}/members": {
            get: {
                tags: ["Communities"],
                summary: "List/search community members by username prefix",
                parameters: [
                    idParam(),
                    { name: "q", in: "query", schema: { type: "string" }, description: "Username prefix filter" },
                    ...paginationParams,
                ],
                responses: { 200: { description: "Paginated members" } },
            },
        },
        "/api/communities/{id}/moderators": {
            post: {
                tags: ["Communities"],
                summary: "Add a moderator (creator only; target must be a member)",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    required: ["username"],
                    properties: { username: { type: "string", example: "bob" } },
                }),
                responses: { 200: { description: "Moderator added" }, 400: { description: "Not a member" }, 403: { description: "Creator only" }, 409: { description: "Already a moderator" } },
            },
        },
        "/api/communities/{id}/moderators/{username}": {
            delete: {
                tags: ["Communities"],
                summary: "Remove a moderator (creator only)",
                security: auth,
                parameters: [
                    idParam(),
                    { name: "username", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: { 200: { description: "Moderator removed" }, 400: { description: "Cannot remove creator" }, 403: { description: "Creator only" } },
            },
        },

        /* ------------------------------- Posts ------------------------------ */
        "/api/posts": {
            get: {
                tags: ["Posts"],
                summary: "List feed or community posts",
                parameters: [
                    { name: "community", in: "query", schema: { type: "string" }, description: "Community ObjectId" },
                    { name: "sort", in: "query", schema: { type: "string", enum: ["new", "top"], default: "new" } },
                    ...paginationParams,
                ],
                responses: { 200: { description: "Paginated posts" } },
            },
            post: {
                tags: ["Posts"],
                summary: "Create a post",
                security: auth,
                requestBody: jsonBody({
                    type: "object",
                    required: ["title", "community"],
                    properties: {
                        title: { type: "string", maxLength: 300, example: "Hello Rockit!" },
                        body: { type: "string", maxLength: 40000, example: "My first post." },
                        community: { type: "string", description: "Community ObjectId" },
                    },
                }),
                responses: { 201: { description: "Post created" }, 404: { description: "Community not found" } },
            },
        },
        "/api/posts/{id}": {
            get: { tags: ["Posts"], summary: "Get post by ID", parameters: [idParam()], responses: { 200: { description: "Post" }, 404: { description: "Not found" } } },
            patch: {
                tags: ["Posts"],
                summary: "Edit own post",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    properties: {
                        title: { type: "string", maxLength: 300 },
                        body: { type: "string", maxLength: 40000 },
                    },
                }),
                responses: { 200: { description: "Post updated" }, 403: { description: "Author only" } },
            },
            delete: {
                tags: ["Posts"],
                summary: "Soft-delete post (author or moderator)",
                security: auth,
                parameters: [idParam()],
                responses: { 200: { description: "Post deleted" }, 403: { description: "Forbidden" } },
            },
        },
        "/api/posts/{id}/vote": {
            put: {
                tags: ["Posts"],
                summary: "Upvote (1), downvote (-1), or remove vote (0)",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    required: ["value"],
                    properties: { value: { type: "integer", enum: [-1, 0, 1], example: 1 } },
                }),
                responses: { 200: { description: "Updated score" } },
            },
        },

        /* ----------------------------- Comments ----------------------------- */
        "/api/posts/{postId}/comments": {
            get: {
                tags: ["Comments"],
                summary: "List comments on a post",
                parameters: [
                    idParam("postId", "Post ObjectId"),
                    { name: "sort", in: "query", schema: { type: "string", enum: ["new", "top"], default: "new" } },
                    ...paginationParams,
                ],
                responses: { 200: { description: "Paginated comments" } },
            },
            post: {
                tags: ["Comments"],
                summary: "Create a comment or reply",
                security: auth,
                parameters: [idParam("postId", "Post ObjectId")],
                requestBody: jsonBody({
                    type: "object",
                    required: ["body"],
                    properties: {
                        body: { type: "string", maxLength: 10000, example: "Great post!" },
                        parent: { type: "string", description: "Optional parent Comment ObjectId" },
                    },
                }),
                responses: { 201: { description: "Comment created" } },
            },
        },
        "/api/comments/{id}": {
            get: { tags: ["Comments"], summary: "Get comment by ID", parameters: [idParam()], responses: { 200: { description: "Comment" } } },
            patch: {
                tags: ["Comments"],
                summary: "Edit own comment",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    required: ["body"],
                    properties: { body: { type: "string", maxLength: 10000 } },
                }),
                responses: { 200: { description: "Comment updated" } },
            },
            delete: {
                tags: ["Comments"],
                summary: "Soft-delete comment (author or moderator)",
                security: auth,
                parameters: [idParam()],
                responses: { 200: { description: "Comment deleted" } },
            },
        },
        "/api/comments/{id}/vote": {
            put: {
                tags: ["Comments"],
                summary: "Vote on a comment (-1, 0, or 1)",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    required: ["value"],
                    properties: { value: { type: "integer", enum: [-1, 0, 1], example: 1 } },
                }),
                responses: { 200: { description: "Updated score" } },
            },
        },

        /* -------------------------------- AI -------------------------------- */
        "/api/ai/posts/{id}/summarize": {
            post: {
                tags: ["AI"],
                summary: "Summarize a post using Google Gemini",
                parameters: [idParam()],
                responses: { 200: { description: "AI summary generated" }, 404: { description: "Post not found" }, 502: { description: "AI unavailable" } },
            },
        },

        /* ------------------------------- Chats ------------------------------ */
        "/api/chats": {
            get: { tags: ["Chats"], summary: "List active 1-to-1 conversations (inbox)", security: auth, responses: { 200: { description: "Conversations list" } } },
            post: {
                tags: ["Chats"],
                summary: "Start or retrieve a 1-to-1 conversation",
                security: auth,
                requestBody: jsonBody({
                    type: "object",
                    required: ["username"],
                    properties: { username: { type: "string", example: "bob" } },
                }),
                responses: { 200: { description: "Returns conversationId" }, 400: { description: "Cannot message yourself" }, 404: { description: "User not found" } },
            },
        },
        "/api/chats/unread-count": {
            get: { tags: ["Chats"], summary: "Get total unread message count", security: auth, responses: { 200: { description: "Unread count" } } },
        },
        "/api/chats/{id}": {
            get: { tags: ["Chats"], summary: "Get conversation metadata", security: auth, parameters: [idParam()], responses: { 200: { description: "Conversation" }, 404: { description: "Not found" } } },
        },
        "/api/chats/{id}/messages": {
            get: {
                tags: ["Chats"],
                summary: "Get paginated messages (newest first)",
                security: auth,
                parameters: [idParam(), ...paginationParams],
                responses: { 200: { description: "Paginated messages" } },
            },
            post: {
                tags: ["Chats"],
                summary: "Send a message (also emits Socket.io message:new)",
                security: auth,
                parameters: [idParam()],
                requestBody: jsonBody({
                    type: "object",
                    required: ["body"],
                    properties: { body: { type: "string", maxLength: 2000, example: "Hey there!" } },
                }),
                responses: { 201: { description: "Message sent" } },
            },
        },
        "/api/chats/{id}/read": {
            put: {
                tags: ["Chats"],
                summary: "Mark incoming messages as read (emits Socket.io message:read)",
                security: auth,
                parameters: [idParam()],
                responses: { 200: { description: "Marked read" } },
            },
        },
    },
};