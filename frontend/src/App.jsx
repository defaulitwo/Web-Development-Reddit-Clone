import { Link, Navigate, Route, Routes, useMatch } from "react-router-dom";
import AuthModal from "./components/AuthModal.jsx";
import CreateCommunityModal from "./components/CreateCommunityModal.jsx";
import Header from "./components/Header.jsx";
import NewPostModal from "./components/NewPostModal.jsx";
import ReactiveSidebar from "./components/ReactiveSidebar.jsx";
import ToastStack from "./components/ToastStack.jsx";
import { useApp } from "./context/useApp.js";
import CommunityPage from "./pages/CommunityPage.jsx";
import FeedPage from "./pages/FeedPage.jsx";
import PostDetailPage from "./pages/PostDetailPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import { cn } from "./utils/helpers.js";
import ChatPage from "./pages/ChatPage.jsx";

function CommunityHeroBanner({ communityName }) {
  const { resolveCommunity, pageContext } = useApp();
  const community = resolveCommunity(communityName) || pageContext.community;
  const bannerUrl = community?.backgroundbanner;

  const bannerStyle = bannerUrl
    ? {
      backgroundImage: `url(${bannerUrl})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    }
    : {
      backgroundImage:
        "linear-gradient(125deg, #ff6a2b 0%, #ff4500 55%, #c83200 100%)",
    };

  return (
    <div className="relative h-44 w-full overflow-hidden sm:h-52" style={bannerStyle}>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent via-canvas/60 to-canvas"
      />
    </div>
  );
}

function ProfileHeroBanner() {
  const { pageContext, myProfile, user } = useApp();
  const bannerUrl =
    pageContext.profileData?.banner ||
    (pageContext.isOwnProfile && user ? myProfile?.banner : "");

  const bannerStyle = bannerUrl
    ? {
      backgroundImage: `url(${bannerUrl})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    }
    : {
      backgroundImage:
        "linear-gradient(180deg, #1ea1f2 0%, #2b9df4 55%, rgba(43,157,244,0.15) 100%)",
    };

  return (
    <div className="relative h-40 w-full overflow-hidden sm:h-48" style={bannerStyle}>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent via-canvas/65 to-canvas"
      />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-10 text-center shadow-card">
      <p className="text-xs font-extrabold tracking-widest text-reddit uppercase">
        404 · Not Found
      </p>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink">
        Page not found
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        The link may be broken or the resource may have been deleted.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-reddit-hover"
      >
        Return to Home
      </Link>
    </div>
  );
}

export default function App() {
  const { toasts, dismissToast, user } = useApp();
  const communityMatch = useMatch("/c/:communityName");
  const userProfileMatch = useMatch("/u/:username");
  const ownProfileMatch = useMatch("/profile");

  const activeBannerCommunity = communityMatch?.params?.communityName || "";
  const showProfileBanner = Boolean(
    userProfileMatch?.params?.username || (ownProfileMatch && user),
  );
  const hasHeroBanner = Boolean(activeBannerCommunity || showProfileBanner);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <Header />

      {/* Full-bleed Hero Banner on Community (Frame 4) and Profile (Frame 9) */}
      {activeBannerCommunity && (
        <CommunityHeroBanner communityName={activeBannerCommunity} />
      )}
      {!activeBannerCommunity && showProfileBanner && <ProfileHeroBanner />}

      {/* 3-Column Prototype Layout: [Left Empty Area] [Centered Main Column] [Right Sticky Reactive Sidebar] */}
      <div
        className={cn(
          "mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_minmax(0,680px)_1fr]",
          hasHeroBanner ? "relative z-10 -mt-14 sm:-mt-16" : "pt-6",
        )}
      >
        {/* Left empty column reserved per Prototype Frame 1 */}
        <div className="hidden lg:block" aria-hidden="true" />

        {/* Main scrolling content column */}
        <main className="min-w-0">
          <Routes>
            <Route path="/" element={<FeedPage variant="home" />} />
            <Route path="/popular" element={<FeedPage variant="popular" />} />

            <Route path="/c/:communityName" element={<CommunityPage />} />
            <Route
              path="/c/:communityName/post/:postId"
              element={<PostDetailPage />}
            />
            <Route path="/post/:postId" element={<PostDetailPage />} />
            <Route path="/messages" element={<ChatPage />} />
            <Route path="/messages/:conversationId" element={<ChatPage />} />
            <Route path="/u/:username" element={<ProfilePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        {/* Right sticky context-aware reactive sidebar */}
        <ReactiveSidebar />
      </div>

      {/* Global Modals & Toasts */}
      <AuthModal />
      <CreateCommunityModal />
      <NewPostModal />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}