import React from "react";

export type IconName =
  | "home"
  | "chevron"
  | "pin"
  | "search"
  | "clock"
  | "lang"
  | "close"
  | "menu"
  | "drug"
  | "bottle"
  | "box"
  | "licence"
  | "person"
  | "calendar"
  | "download"
  | "phone"
  | "print"
  | "copy"
  | "truck"
  | "heart";

function renderIconPaths(name: IconName): React.ReactNode {
  switch (name) {
    case "home":
      return <path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />;
    case "chevron":
      return <path d="m6 9 6 6 6-6" />;
    case "pin":
      return (
        <>
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.8" />
        </>
      );
    case "search":
      return (
        <>
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 5 5" />
        </>
      );
    case "clock":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6v6l4 2" />
        </>
      );
    case "lang":
      return (
        <>
          <circle cx="12" cy="12" r="9.5" />
          <ellipse cx="12" cy="12" rx="4.5" ry="9.5" />
          <path d="M3 12h18" />
        </>
      );
    case "close":
      return <path d="m5 5 14 14M19 5 5 19" />;
    case "menu":
      return <path d="M3 7h18M3 16h18" />;
    case "drug":
      return <path d="M4 11 11 4a6.4 6.4 0 0 1 9 9l-7 7a6.4 6.4 0 0 1-9-9ZM8 8l8 8" />;
    case "bottle":
      return (
        <>
          <rect x="5" y="8" width="14" height="13" rx="3" />
          <path d="M8 8V6h8v2M5 13h14M5 17h14" />
          <rect x="6" y="2" width="12" height="4" rx="1" />
        </>
      );
    case "box":
      return <path d="m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5" />;
    case "licence":
      return (
        <>
          <rect x="4" y="2" width="16" height="20" rx="3" />
          <path d="M8 7h8M8 11h5M9 16l2 2 4-4" />
        </>
      );
    case "person":
      return (
        <>
          <circle cx="12" cy="7" r="4" />
          <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M8 14v4m8-4v4" />
        </>
      );
    case "calendar":
      return (
        <>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5" />
        </>
      );
    case "download":
      return <path d="M4 14v6h16v-6M12 3v12m-4-4 4 4 4-4" />;
    case "phone":
      return (
        <path d="M5 3h4l1 5-2 2a17 17 0 0 0 6 6l2-2 5 1v4c0 2-2 3-4 2C10 19 5 14 3 7c-1-2 0-4 2-4Z" />
      );
    case "print":
      return <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6z" />;
    case "copy":
      return (
        <>
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M5 16H3V3h13v2" />
        </>
      );
    case "truck":
      return (
        <>
          <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7V9Z" />
          <circle cx="7.5" cy="17.5" r="2" />
          <circle cx="17.5" cy="17.5" r="2" />
        </>
      );
    case "heart":
      return (
        <path d="M12 20.5s-7.5-4.7-9.2-9C1.4 8 3.6 4.5 7.3 4.5c2 0 3.6 1 4.7 2.6 1.1-1.6 2.7-2.6 4.7-2.6 3.7 0 5.9 3.5 4.5 7-1.7 4.3-9.2 9-9.2 9Z" />
      );
  }
}

export function Icon({ name }: { name: IconName }) {
  return (
    <i data-icon={name}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {renderIconPaths(name)}
      </svg>
    </i>
  );
}
