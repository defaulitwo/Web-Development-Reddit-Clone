// Zero-dependency SVG icons matching the Rockit prototype + Sun/Moon for dark mode.

export function RocketLogoIcon({ className = "w-6 h-6" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.85 2.15a1.2 1.2 0 0 1 2 0c.28.43.3 1.28.05 2.52-.42 2.08-1.63 4.86-3.93 7.16l-.94.94.47 3.31a1.5 1.5 0 0 1-.43 1.27l-2.12 2.12a.75.75 0 0 1-1.26-.37l-.89-3.12-2.67-2.67-3.12-.89a.75.75 0 0 1-.37-1.26l2.12-2.12a1.5 1.5 0 0 1 1.27-.43l3.31.47.94-.94c2.3-2.3 5.08-3.51 7.16-3.93 1.24-.25 2.09-.23 2.41-.06ZM15.5 6.5a1.5 1.5 0 1 0 2.12 2.12A1.5 1.5 0 0 0 15.5 6.5ZM5.2 15.68c1.12-.35 2.4.76 2.02 1.97-.33 1.07-1.57 2.07-3.68 2.56a.45.45 0 0 1-.54-.54c.49-2.11 1.49-3.35 2.2-3.99Z" />
    </svg>
  );
}

export function RocketUpIcon({ className = "w-5 h-5", active = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={active ? "1.4" : "1.9"}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.5c2.7 2.5 4.2 5.9 4.2 9.6v2.4l2.3 2.1c.33.3.42.78.22 1.18l-.62 1.22-3.7-1.15H9.6L5.9 19l-.62-1.22a1 1 0 0 1 .22-1.18l2.3-2.1v-2.4C7.8 8.4 9.3 5 12 2.5Z" />
      <circle
        cx="12"
        cy="10"
        r="1.6"
        fill={active ? "var(--surface)" : "currentColor"}
        stroke="none"
      />
      <path d="M10.2 17.85 12 21.5l1.8-3.65" />
    </svg>
  );
}

export function RocketDownIcon({ className = "w-5 h-5", active = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={active ? "1.4" : "1.9"}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <g transform="rotate(180 12 12)">
        <path d="M12 2.5c2.7 2.5 4.2 5.9 4.2 9.6v2.4l2.3 2.1c.33.3.42.78.22 1.18l-.62 1.22-3.7-1.15H9.6L5.9 19l-.62-1.22a1 1 0 0 1 .22-1.18l2.3-2.1v-2.4C7.8 8.4 9.3 5 12 2.5Z" />
        <circle
          cx="12"
          cy="10"
          r="1.6"
          fill={active ? "var(--surface)" : "currentColor"}
          stroke="none"
        />
        <path d="M10.2 17.85 12 21.5l1.8-3.65" />
      </g>
    </svg>
  );
}

export function SearchIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7.5" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export function CommentIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4.25 4A2.25 2.25 0 0 0 2 6.25v8.5A2.25 2.25 0 0 0 4.25 17h2.5v3.05c0 .57.66.89 1.11.53L11.4 17h8.35A2.25 2.25 0 0 0 22 14.75v-8.5A2.25 2.25 0 0 0 19.75 4H4.25Z" />
    </svg>
  );
}

export function HomeIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.33 3.24a1 1 0 0 1 1.34 0l8 7.2a1 1 0 0 1-.67 1.74H19v7.57A1.25 1.25 0 0 1 17.75 21h-3.5A1.25 1.25 0 0 1 13 19.75v-4.5h-2v4.5A1.25 1.25 0 0 1 9.75 21h-3.5A1.25 1.25 0 0 1 5 19.75v-7.57H4a1 1 0 0 1-.67-1.74l8-7.2Z" />
    </svg>
  );
}

export function FlameIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.92 2.32a.75.75 0 0 0-1.25.37c-.66 2.38-2.08 3.92-3.44 5.39-1.45 1.56-2.73 2.95-2.73 5.67a6.5 6.5 0 0 0 13 0c0-3.47-1.88-6.44-4.08-8.87a14.4 14.4 0 0 1-1.5-2.56Zm-.92 16.43a2.75 2.75 0 0 1-2.75-2.75c0-1.36.73-2.16 1.62-3.1.48-.5.98-1.03 1.32-1.69.34.66.84 1.19 1.32 1.69.89.94 1.63 1.74 1.63 3.1a2.75 2.75 0 0 1-3.14 2.75Z" />
    </svg>
  );
}

export function FilterIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="2" fill="currentColor" />
      <circle cx="15" cy="12" r="2" fill="currentColor" />
      <circle cx="10" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

export function PlusIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function JoinIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14" />
      <path d="M4 12h11m0 0-3.5-3.5M15 12l-3.5 3.5" />
    </svg>
  );
}

export function ClockIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.2V12l3.2 2" />
    </svg>
  );
}

export function EditIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </svg>
  );
}

export function TrashIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 6h18M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6m2 0v13.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5V6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

export function ChevronDownIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function CheckIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CloseIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function UserIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

export function MenuIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function SunIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function MoonIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
    </svg>
  );
}

export function SparklesIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.18 2.42a.85.85 0 0 1 1.64 0l1.36 4.54a2.5 2.5 0 0 0 1.68 1.68l4.54 1.36a.85.85 0 0 1 0 1.64l-4.54 1.36a2.5 2.5 0 0 0-1.68 1.68l-1.36 4.54a.85.85 0 0 1-1.64 0l-1.36-4.54a2.5 2.5 0 0 0-1.68-1.68L3.6 11.64a.85.85 0 0 1 0-1.64l4.54-1.36a2.5 2.5 0 0 0 1.68-1.68l1.36-4.54ZM19 16.25a.6.6 0 0 1 1.14 0l.56 1.68a1 1 0 0 0 .63.63l1.68.56a.6.6 0 0 1 0 1.14l-1.68.56a1 1 0 0 0-.63.63l-.56 1.68a.6.6 0 0 1-1.14 0l-.56-1.68a1 1 0 0 0-.63-.63l-1.68-.56a.6.6 0 0 1 0-1.14l1.68-.56a1 1 0 0 0 .63-.63l.56-1.68Z" />
    </svg>
  );
}

export function UsersIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M18 14.5a5 5 0 0 1 4 4.9" />
    </svg>
  );
}

export function SendIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3.4 20.4 21 12 3.4 3.6a.75.75 0 0 0-1.05.9L4.5 11l9 1-9 1-2.15 6.5a.75.75 0 0 0 1.05.9Z" />
    </svg>
  );
}