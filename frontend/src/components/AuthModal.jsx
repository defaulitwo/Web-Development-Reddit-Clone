import { useEffect, useState } from "react";
import { useApp } from "../context/useApp.js";
import { cn } from "../utils/helpers.js";
import { CloseIcon, RocketLogoIcon } from "./Icons.jsx";

const USERNAME_RE = /^[a-zA-Z0-9]+$/;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function AuthModalDialog({ initialTab, onClose }) {
  const { login, register } = useApp();
  const [tab, setTab] = useState(initialTab || "login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const validate = () => {
    const cleanUser = username.trim();
    if (!cleanUser) return "Username is required.";
    if (tab === "register") {
      if (cleanUser.length < 3 || cleanUser.length > 20) {
        return "Username must be between 3 and 20 characters.";
      }
      if (!USERNAME_RE.test(cleanUser)) {
        return "Username must contain only letters and numbers.";
      }
      if (!EMAIL_RE.test(email.trim())) {
        return "Please enter a valid email address.";
      }
      if (password.length < 8) {
        return "Password must be at least 8 characters long.";
      }
    } else if (!password) {
      return "Password is required.";
    }
    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    setError("");
    try {
      if (tab === "login") {
        await login(username, password);
      } else {
        await register({ username, email, password });
      }
      onClose();
    } catch (err) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs animate-fade-in"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-pop animate-pop-in">
        <div className="relative bg-reddit px-6 pt-6 pb-5 text-white">
          <button
            type="button"
            aria-label="Close authentication modal"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-1.5 text-white transition-colors hover:bg-white/25"
          >
            <CloseIcon className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20">
              <RocketLogoIcon className="h-5 w-5 text-white" />
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-serif text-2xl font-bold">
                {tab === "login" ? "Log In" : "Sign Up"}
              </h2>
              <p className="text-xs text-white/85">
                {tab === "login"
                  ? "Sign in to vote, comment, and join communities."
                  : "Create a Rockit account to post and launch communities."}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 border-b border-line bg-elevated p-1.5">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError("");
            }}
            className={cn(
              "rounded-xl py-2 text-sm font-bold transition-colors",
              tab === "login"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError("");
            }}
            className={cn(
              "rounded-xl py-2 text-sm font-bold transition-colors",
              tab === "register"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="auth-username" className="mb-1.5 block text-xs font-bold text-ink-soft">
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={tab === "register" ? "3-20 letters or numbers" : "Your username"}
              maxLength={20}
              className="h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
            />
          </div>

          {tab === "register" && (
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-bold text-ink-soft">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-bold text-ink-soft">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={tab === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === "register" ? "Minimum 8 characters" : "••••••••"}
              className="h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:bg-surface focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-full bg-reddit text-sm font-bold text-white transition-colors hover:bg-reddit-hover disabled:opacity-55"
          >
            {busy
              ? tab === "login"
                ? "Signing in..."
                : "Creating account..."
              : tab === "login"
                ? "Log In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AuthModal() {
  const { authModal, closeAuthModal } = useApp();
  if (!authModal.open) return null;
  return <AuthModalDialog initialTab={authModal.tab} onClose={closeAuthModal} />;
}