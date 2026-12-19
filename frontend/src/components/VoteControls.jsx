import { compactNumber } from "../utils/format.js";
import { cn } from "../utils/helpers.js";
import { RocketDownIcon, RocketUpIcon } from "./Icons.jsx";

// Prototype rocket vote widget ([RocketUp] 1k [RocketDown]) with Reddit Orangered & Periwinkle colors.
export default function VoteControls({
  score = 0,
  userVote = 0,
  onVote,
  disabled = false,
  size = "md",
  className = "",
}) {
  const handleClick = (event, direction) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || !onVote) return;
    const nextValue = userVote === direction ? 0 : direction;
    onVote(nextValue);
  };

  const iconSize = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  const btnPadding = size === "sm" ? "p-1" : "p-1.5";
  const textSize = size === "sm" ? "text-xs min-w-[1.4rem]" : "text-[13px] min-w-[1.8rem]";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full transition-colors",
        userVote === 1
          ? "bg-reddit/12 text-reddit"
          : userVote === -1
            ? "bg-downvote/15 text-downvote"
            : "bg-elevated text-ink hover:bg-hover",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label={userVote === 1 ? "Remove upvote" : "Upvote"}
        aria-pressed={userVote === 1}
        onClick={(event) => handleClick(event, 1)}
        className={cn(
          "rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-reddit",
          btnPadding,
          userVote === 1
            ? "text-reddit"
            : "text-ink-soft hover:bg-reddit/12 hover:text-reddit",
          disabled && "cursor-not-allowed",
        )}
      >
        <RocketUpIcon className={iconSize} active={userVote === 1} />
      </button>

      <span
        className={cn(
          "px-0.5 text-center font-bold tabular-nums select-none",
          textSize,
          userVote === 1 && "text-reddit",
          userVote === -1 && "text-downvote",
        )}
      >
        {compactNumber(score)}
      </span>

      <button
        type="button"
        disabled={disabled}
        aria-label={userVote === -1 ? "Remove downvote" : "Downvote"}
        aria-pressed={userVote === -1}
        onClick={(event) => handleClick(event, -1)}
        className={cn(
          "rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-downvote",
          btnPadding,
          userVote === -1
            ? "text-downvote"
            : "text-ink-soft hover:bg-downvote/15 hover:text-downvote",
          disabled && "cursor-not-allowed",
        )}
      >
        <RocketDownIcon className={iconSize} active={userVote === -1} />
      </button>
    </div>
  );
}