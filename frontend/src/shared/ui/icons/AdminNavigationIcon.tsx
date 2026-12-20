export type AdminNavigationIconName =
  | "overview"
  | "products"
  | "categories"
  | "comments"
  | "complaints"
  | "translations";

type AdminNavigationIconProps = {
  name: AdminNavigationIconName;
  size?: number;
};

export function AdminNavigationIcon({
  name,
  size = 21,
}: AdminNavigationIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {name === "overview" && (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
          <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.4" />
          <rect x="13.5" y="10.5" width="7" height="10" rx="1.4" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
        </>
      )}
      {name === "products" && (
        <>
          <path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z" />
          <path d="m3.8 7.7 8.2 4.6 8.2-4.6M12 12.3V21M8 5.2l8.4 4.6" />
        </>
      )}
      {name === "categories" && (
        <>
          <path d="M3.5 7.5h6l2 2h9v9.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V7.5Z" />
          <path d="M3.5 7.5V5.3a1.8 1.8 0 0 1 1.8-1.8h4.2l2 2h7.2a1.8 1.8 0 0 1 1.8 1.8v2.2" />
          <path d="M8 13h8M8 16.5h5" />
        </>
      )}
      {name === "comments" && (
        <>
          <path d="M20.5 11.3a7.7 7.7 0 0 1-8.2 7.7 8.9 8.9 0 0 1-3.5-.8l-4.3 1.3 1.3-4a7.6 7.6 0 1 1 14.7-4.2Z" />
          <path d="M8.2 10.5h7.6M8.2 14h5.1" />
        </>
      )}
      {name === "complaints" && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
          <path d="M17.7 3.2v2.1" />
        </>
      )}
      {name === "translations" && (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Book outline */}
          <path d="M12 7.5C9.5 5.7 6.5 5.5 3.5 6.5v12c3-1 6-.8 8.5 1.2" />
          <path d="M12 7.5c2.5-1.8 5.5-2 8.5-1v12c-3-1-6-.8-8.5 1.2" />
          <path d="M12 7.5v12.2" />

          {/* Translation symbols */}
          <path d="M5.5 10.5h4" />
          <path d="m6.5 13 1-3 1 3" />

          <path d="M14.5 10.5h4" />
          <path d="M16.5 9.5v1.8c0 1.2-.8 2.1-2 2.7" />
          <path d="M15 11.5c.5 1 1.3 1.8 2.5 2.5" />
        </g>
      )}
    </svg>
  );
}
