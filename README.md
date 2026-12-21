# Rockit — Full-Stack Reddit Clone

A production-deployed, Reddit-inspired social discussion platform built with the **MERN stack**, **Google Gemini AI post summarization**, and **cursor-based infinite scroll**.

* **Live Web App:** http://rockit.ddns.net/ *(AWS EC2 IP: http://16.171.147.240)*
* **Repository:** https://github.com/defaulitwo/Web-Development-Reddit-Clone

---

## Features

### Core Reddit Functionality
* **Authentication & Sessions:** Account registration and login with `bcryptjs` password hashing, short-lived JWT access tokens kept strictly in memory, and rotating SHA-256-hashed `httpOnly` refresh cookies.
* **User Profiles:** View and edit your profile (`displayName`, `bio`, `avatar`, `banner`) and browse any user's **Posts**, **Comments**, and **Communities** tabs.
* **Communities:** 2-step community creation wizard with live preview, custom icons/banners, atomic join/leave membership tracking, and creator customization/deletion.
* **Posts & Feeds:** Global **Home** (`New`) and **Popular** (`Best/Top`) feeds, community feeds, inline post editing, and soft deletion.
* **Concurrency-Safe Voting:** Atomic upvote (`1`), downvote (`-1`), and unvote (`0`) on posts and comments backed by a unique compound index (`{ user, targetType, target }`) and atomic `$inc` score deltas in MongoDB.
* **Nested Comment Threads:** Multi-level replies with collapsible vertical thread spines, inline reply/edit composers, and Best/New sorting.
* **Community Moderation:** Community creators/moderators can remove posts and comments in their community (`[deleted]` for author vs. `[removed]` for moderator) while preserving nested reply threads.
* **Real-Time Search:** Context-aware header search (shortcut `/`) with live community matching and debounced backend user search (`GET /api/users/search`).
* **Infinite Scroll Pagination:** Base64url cursor-based pagination (`backend/utils/pagination.js`) paired with `IntersectionObserver` (`useInfiniteScroll`) across feeds, communities, post comments, and profile tabs.

### AI Integration
* **On-Demand Post Summarization:** Powered by Google's `@google/genai` SDK (`gemini-3.5-flash-lite`) via a dedicated backend service (`POST /api/ai/posts/:id/summarize`) with version-aware caching that automatically invalidates when a post is edited.

### UI / UX
* Reddit-style 3-column responsive layout with Light & Dark theme toggle.
* Context-aware **Reactive Right Sidebar** (live Upvote/Downvote, Add Comment, Join/Leave, Create Post, and Filter controls depending on the active page).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router v7, Tailwind CSS v4 |
| **Backend** | Node.js v22 (ESM), Express 5, Mongoose v9, Zod, JWT, bcryptjs |
| **Database** | MongoDB / MongoDB Atlas (8 collections) |
| **AI** | `@google/genai` (Google Gemini API) |
| **Deployment** | AWS EC2 (Amazon Linux 2023), Nginx Reverse Proxy, PM2 (`systemd`), No-IP DDNS (`rockit.ddns.net`) |

---

## Project Structure

```text
Web-Development-Reddit-Clone/
├── package.json              # Root scripts (concurrently runs backend + frontend)
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # auth, user, profile, community, post, comment, ai
│   ├── middleware/           # JWT auth (required/optional), Zod validation, errorHandler
│   ├── models/               # User, Profile, RefreshToken, Community, CommunityMember, Post, Comment, Vote
│   ├── routes/               # Express routers mounted under /api/*
│   ├── schemas/              # Zod request validation schemas
│   ├── services/aiService.js # Google Gemini SDK client + summary cache
│   ├── utils/                # pagination, voting, tokens, password, apiResponse, userSerializer
│   ├── api tests/            # REST Client (.rest) endpoint test files
│   ├── app.js                # Express app & route registration
│   └── server.js             # Entry point
└── frontend/
    └── src/
        ├── api/              # Fetch client with auto-refresh + typed API services
        ├── components/       # Header, ReactiveSidebar, PostCard, PostSummarySection, CommentThread, VoteControls, Modals
        ├── context/          # AppContext global auth, theme, votes & sidebar state
        ├── hooks/            # useInfiniteScroll (IntersectionObserver)
        ├── pages/            # FeedPage, CommunityPage, PostDetailPage, ProfilePage
        └── utils/            # formatting, tree builder, storage helpers
```

---

## Local Setup & Running

### Prerequisites
* **Node.js** `>= 20` (tested on `v22.24.0`)
* **MongoDB** (local instance or MongoDB Atlas connection string)
* **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/apikey))

### 1. Clone the Repository
```bash
git clone https://github.com/defaulitwo/Web-Development-Reddit-Clone.git
cd Web-Development-Reddit-Clone
```

### 2. Install Dependencies
```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 3. Configure Environment Variables
Create `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rockit

ACCESS_TOKEN_SECRET=replace_with_a_strong_random_secret
ACCESS_TOKEN_DURATION=15m
REFRESH_TOKEN_SECRET=replace_with_another_strong_random_secret

GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 4. Start Development Servers
From the repository root, run both backend (`:5000`) and frontend (`:5173`) concurrently:
```bash
npm run dev
```
Then open **http://localhost:5173** in your browser.

---

## Main API Endpoints

| Group | Endpoints |
| --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh` |
| **Users** | `GET /api/users/me`, `DELETE /api/users/me`, `GET /api/users/search?q=`, `GET /api/users/:id` |
| **Profile** | `GET/PUT /api/profile/me`, `GET /api/profile/:username`, `GET /api/profile/{me\|:username}/{posts,comments,communities}` |
| **Communities** | `GET/POST /api/communities`, `GET /api/communities/me/joined`, `GET/PATCH/DELETE /api/communities/:id`, `POST/DELETE /api/communities/:id/join` |
| **Posts** | `GET/POST /api/posts`, `GET/PATCH/DELETE /api/posts/:id`, `PUT /api/posts/:id/vote` |
| **Comments** | `GET/POST /api/posts/:postId/comments`, `GET/PATCH/DELETE /api/comments/:id`, `PUT /api/comments/:id/vote` |
| **AI** | `POST /api/ai/posts/:id/summarize` |

---

## Reaching the Deployed Web App & Production Architecture

The live application is hosted on **AWS EC2 (`eu-north-1`)** and is publicly accessible from any device at:

* **Domain:** http://rockit.ddns.net/
* **Direct IP:** http://16.171.147.240

### Production Setup Summary
* **Nginx (Port 80):** Serves the Vite production build (`frontend/dist/`) with SPA routing (`try_files $uri $uri/ /index.html`) and reverse-proxies all `/api/` traffic to `http://127.0.0.1:5000/api/`.
* **PM2 (`rockit-backend`):** Keeps `backend/server.js` running continuously with `systemd` boot persistence (`pm2 startup` + `pm2 save`).
* **Database:** Connected to **MongoDB Atlas** (`rockit` database).

### Redeploying Updates on EC2
```bash
cd ~/Web-Development-Reddit-Clone
git pull origin main

cd backend && npm install && pm2 restart rockit-backend --update-env
cd ../frontend && npm install && npm run build && chmod -R o+rX dist
```