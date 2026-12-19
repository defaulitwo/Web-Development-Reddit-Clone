import { useState } from "react";
import { cn, colorFor } from "../utils/helpers.js";

const SIZES = {
  xs: "w-4 h-4 text-[9px]",
  sm: "w-5 h-5 text-[10px]",
  md: "w-8 h-8 text-xs",
  lg: "w-11 h-11 text-sm",
  xl: "w-20 h-20 text-2xl",
  "2xl": "w-24 h-24 text-3xl",
};

export default function Avatar({
  name = "",
  src = "",
  color,
  size = "sm",
  showInitial = false,
  ring = false,
  className = "",
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const bg = color || colorFor(name);
  const initial = String(name || "R").trim().charAt(0).toUpperCase();
  const sizeClass = SIZES[size] || SIZES.sm;
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailedSrc(src)}
        className={cn(
          "shrink-0 rounded-full object-cover bg-elevated",
          sizeClass,
          ring && "ring-4 ring-surface shadow-md",
          className,
        )}
      />
    );
  }

  return (
    <span
      style={{ backgroundColor: bg }}
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white select-none",
        sizeClass,
        ring && "ring-4 ring-surface shadow-md",
        className,
      )}
    >
      {showInitial ? initial : null}
    </span>
  );
}