import { cn } from "../utils/helpers.js";
import { CheckIcon, CloseIcon } from "./Icons.jsx";

export default function ToastStack({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-4 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-pop animate-slide-up",
            toast.tone === "error"
              ? "border-red-500/40 bg-red-950 text-red-50"
              : "border-zinc-700 bg-[#1a1a1b] text-zinc-100",
          )}
        >
          <span
            className={cn(
              "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white",
              toast.tone === "error" ? "bg-red-600" : "bg-reddit",
            )}
          >
            <CheckIcon className="h-3 w-3" />
          </span>
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
            className="rounded-md p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}