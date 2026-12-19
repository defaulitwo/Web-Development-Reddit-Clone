import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/useApp.js";
import { communityPath, isHttpUrl } from "../utils/helpers.js";
import Avatar from "./Avatar.jsx";
import { CloseIcon, RocketLogoIcon } from "./Icons.jsx";

const COMMUNITY_NAME_RE = /^[a-zA-Z0-9_]+$/;

function CreateCommunityDialog({ onClose }) {
  const { createNewCommunity } = useApp();
  const navigate = useNavigate();

  // 2-step flow matching Prototype Frames 6 & 7 using ONLY backend fields:
  // { name, description, icon, backgroundbanner }
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [backgroundbanner, setBackgroundbanner] = useState("");
  const [showMediaFields, setShowMediaFields] = useState(false);

  const [createdCommunity, setCreatedCommunity] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleCreate = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();

    if (trimmedName.length < 3 || trimmedName.length > 21) {
      setError("Community name must be between 3 and 21 characters.");
      return;
    }
    if (!COMMUNITY_NAME_RE.test(trimmedName)) {
      setError("Only letters, numbers, and underscores are allowed.");
      return;
    }
    if (trimmedDesc.length > 500) {
      setError("Description cannot exceed 500 characters.");
      return;
    }
    if (!isHttpUrl(icon.trim()) || !isHttpUrl(backgroundbanner.trim())) {
      setError("Icon and banner URLs must start with http:// or https://.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const created = await createNewCommunity({
        name: trimmedName,
        description: trimmedDesc,
        icon,
        backgroundbanner,
      });
      setCreatedCommunity(created);
      setStep(2);
    } catch (err) {
      setError(err?.message || "Failed to create community.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-comm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs animate-fade-in"
      />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-zinc-800 bg-[#13171a] text-zinc-100 shadow-pop animate-pop-in">
        <button
          type="button"
          aria-label="Close community modal"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-300 transition-colors hover:bg-white/20 hover:text-white"
        >
          <CloseIcon className="h-4 w-4" />
        </button>

        {/* --------- STEP 1: Name, Description & Live Preview (Frame 6) --------- */}
        {step === 1 && (
          <form onSubmit={handleCreate} className="p-6 sm:p-7">
            <h2 id="create-comm-title" className="text-xl font-bold text-white sm:text-2xl">
              Tell us about your community
            </h2>
            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
              A name and description help people understand what your community is all about.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-medium text-red-200">
                {error}
              </div>
            )}

            <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_1fr]">
              {/* Left Inputs */}
              <div className="space-y-3.5">
                <div>
                  <input
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={21}
                    placeholder="Community name *"
                    aria-label="Community name"
                    className="h-12 w-full rounded-2xl border border-zinc-700 bg-[#22282d] px-4 text-sm text-white placeholder:text-zinc-400 focus:border-reddit focus:outline-none"
                  />
                  <div className="mt-1 flex justify-between px-1 text-[11px] text-zinc-400">
                    <span>Letters, numbers &amp; underscores</span>
                    <span>{name.trim().length}/21</span>
                  </div>
                </div>

                <div>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={500}
                    placeholder="Description"
                    aria-label="Community description"
                    className="w-full rounded-2xl border border-zinc-700 bg-[#22282d] p-4 text-sm text-white placeholder:text-zinc-400 focus:border-reddit focus:outline-none"
                  />
                  <div className="mt-1 text-right text-[11px] text-zinc-400">
                    {description.trim().length}/500
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowMediaFields((prev) => !prev)}
                    className="text-xs font-semibold text-reddit hover:underline"
                  >
                    {showMediaFields ? "Hide icon & banner URLs" : "+ Optional icon & banner URLs"}
                  </button>

                  {showMediaFields && (
                    <div className="mt-2 space-y-2">
                      <input
                        type="url"
                        value={icon}
                        onChange={(e) => setIcon(e.target.value)}
                        placeholder="Icon image URL (https://...)"
                        className="h-10 w-full rounded-xl border border-zinc-700 bg-[#22282d] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-reddit focus:outline-none"
                      />
                      <input
                        type="url"
                        value={backgroundbanner}
                        onChange={(e) => setBackgroundbanner(e.target.value)}
                        placeholder="Banner image URL (https://...)"
                        className="h-10 w-full rounded-xl border border-zinc-700 bg-[#22282d] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-reddit focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Live Community Preview Card */}
              <div className="self-start overflow-hidden rounded-2xl border border-zinc-800 bg-[#1a1f24] shadow-lg">
                <div
                  style={
                    backgroundbanner.trim()
                      ? {
                          backgroundImage: `url(${backgroundbanner.trim()})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : undefined
                  }
                  className="h-16 w-full bg-[#252b31]"
                />
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={name.trim() || "c"}
                      src={icon.trim()}
                      color="#ff4500"
                      size="lg"
                      showInitial
                    />
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-white">
                        c/{name.trim() || "communityname"}
                      </p>
                      <p className="text-xs text-zinc-400">1 member</p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-zinc-300">
                    {description.trim() || "Your community description"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-white" />
                <span className="h-2 w-2 rounded-full bg-zinc-700" />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || name.trim().length < 3}
                  className="rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-reddit-hover disabled:bg-zinc-800 disabled:text-zinc-500"
                >
                  {busy ? "Creating..." : "Create Community"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* --------- STEP 2: Celebration Launch Screen (Frame 7) --------- */}
        {step === 2 && createdCommunity && (
          <div>
            <div className="grid md:grid-cols-2">
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-reddit text-white">
                  <RocketLogoIcon className="h-5 w-5" />
                </span>
                <h2
                  id="create-comm-title"
                  className="text-2xl font-extrabold leading-tight text-white"
                >
                  You launched a new community!
                </h2>
                <p className="mt-3 text-xs font-bold text-zinc-200">
                  c/{createdCommunity.name} is live
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  You can customize your description, icon, and banner anytime from your community page, or publish the first post to welcome members.
                </p>
              </div>

              {/* Terracotta backdrop card matching Frame 7 */}
              <div className="flex items-center justify-center bg-gradient-to-br from-[#7c351e] via-[#6b2d1a] to-[#4b1f12] p-6 sm:p-8">
                <div className="w-full max-w-[260px] overflow-hidden rounded-2xl border border-black/30 bg-[#16191d] shadow-2xl">
                  <div
                    className="relative h-20 bg-reddit p-3"
                    style={
                      createdCommunity.backgroundbanner
                        ? {
                            backgroundImage: `url(${createdCommunity.backgroundbanner})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : undefined
                    }
                  >
                    {!createdCommunity.backgroundbanner && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle at 16px 16px, rgba(255,255,255,0.65) 10px, transparent 11px)",
                          backgroundSize: "32px 32px",
                        }}
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={createdCommunity.name}
                        src={createdCommunity.icon}
                        color="#ff4500"
                        size="md"
                        showInitial
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          c/{createdCommunity.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">1 member</p>
                      </div>
                    </div>
                    {createdCommunity.description && (
                      <p className="mt-2.5 line-clamp-2 text-xs text-zinc-300">
                        {createdCommunity.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-zinc-800 bg-[#0e1113] px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  const target = communityPath(createdCommunity.name);
                  onClose();
                  navigate(target);
                }}
                className="rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-reddit-hover"
              >
                Go To Community Page
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CreateCommunityModal() {
  const { createCommunityOpen, closeCreateCommunityModal } = useApp();
  if (!createCommunityOpen) return null;
  return <CreateCommunityDialog onClose={closeCreateCommunityModal} />;
}