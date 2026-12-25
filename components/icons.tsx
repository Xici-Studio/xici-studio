import type { SVGProps } from "react";

export function ContactIcon({
  platform,
}: {
  platform: "Instagram" | "TikTok" | "YouTube" | "Email";
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {platform === "Instagram" && (
        <g stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </g>
      )}
      {platform === "TikTok" && (
        <path
          fill="currentColor"
          d="M14 2h3a5.5 5.5 0 0 0 5 5v3a8.5 8.5 0 0 1-5-1.7V16a6 6 0 1 1-6-6h1v3h-1a3 3 0 1 0 3 3V2Z"
        />
      )}
      {platform === "YouTube" && (
        <>
          <rect x="1" y="4" width="22" height="16" rx="5" fill="currentColor" />
          <path d="m10 8 6 4-6 4Z" fill="white" />
        </>
      )}
      {platform === "Email" && (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="m3 6 9 7 9-7" />
        </g>
      )}
    </svg>
  );
}

export function CubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9m-4-16.25 8 4.5" />
    </svg>
  );
}

export function GridIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="5" height="5" />
      <rect x="12" y="3" width="5" height="5" />
      <rect x="3" y="12" width="5" height="5" />
      <rect x="12" y="12" width="5" height="5" />
    </svg>
  );
}

export function ListIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 4h14M3 10h14M3 16h14" />
    </svg>
  );
}
