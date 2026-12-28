import type { ComponentType } from "react";
import type { CategoryIcon } from "@/lib/mock-data";

export type IconProps = {
  readonly className?: string;
};

const baseSvgProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/* ---------- Brand & UI icons ---------- */

export function BagIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M5.5 8h13l-1.1 12.2a1.5 1.5 0 0 1-1.5 1.3H8.1a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function XIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function MapPinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M12 21s-6.5-5.5-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.5 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.5" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function StarIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9L12 3Z" />
    </svg>
  );
}

export function SparklesIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M12 3.5 13.8 8l4.5 1.8-4.5 1.8L12 16l-1.8-4.4L5.7 9.8 10.2 8 12 3.5Z" />
      <path d="M18.5 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9Z" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

export function CameraIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M4.5 8.5h3L9 6.5h6l1.5 2h3A1.5 1.5 0 0 1 21 10v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V10a1.5 1.5 0 0 1 1.5-1.5Z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}

export function MessageIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  );
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M12 21.5s7.5-3.7 7.5-9.5V5.8L12 2.5 4.5 5.8v6.2c0 5.8 7.5 9.5 7.5 9.5Z" />
      <path d="m8.8 12 2.3 2.3 4.1-4.6" />
    </svg>
  );
}

/* ---------- Category icons ---------- */

export function SmartphoneIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

export function SofaIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M5 11V7.5A2.5 2.5 0 0 1 7.5 5h9A2.5 2.5 0 0 1 19 7.5V11" />
      <path d="M3 13.5A1.5 1.5 0 0 1 4.5 12h15a1.5 1.5 0 0 1 1.5 1.5V18H3v-4.5Z" />
      <path d="M5 18v1.5M19 18v1.5" />
    </svg>
  );
}

export function CarIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M3 13.5 5 8.2A2 2 0 0 1 6.9 6.8h10.2A2 2 0 0 1 19 8.2l2 5.3" />
      <rect x="3" y="13.5" width="18" height="4" rx="1.2" />
      <circle cx="7.5" cy="17.5" r="1.5" />
      <circle cx="16.5" cy="17.5" r="1.5" />
    </svg>
  );
}

export function ShirtIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M8.5 3.5 4 6l2 4 2-1v11h8V9l2 1 2-4-4.5-2.5a3.5 3.5 0 0 1-7 0Z" />
    </svg>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="m3 11 9-8 9 8" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

export function DumbbellIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <rect x="2.5" y="9.5" width="3.5" height="5" rx="1.25" />
      <rect x="18" y="9.5" width="3.5" height="5" rx="1.25" />
      <path d="M6 12h12" />
      <path d="M8.5 9.5v5M15.5 9.5v5" />
    </svg>
  );
}

export function BookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  );
}

export function GamepadIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...baseSvgProps}>
      <rect x="2.5" y="7.5" width="19" height="10" rx="5" />
      <path d="M7.5 10.5v3M6 12h3" />
      <circle cx="16" cy="10.7" r="1" fill="currentColor" stroke="none" />
      <circle cx="18.3" cy="13" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export const categoryIcons: Record<CategoryIcon, ComponentType<IconProps>> = {
  electronics: SmartphoneIcon,
  furniture: SofaIcon,
  vehicles: CarIcon,
  fashion: ShirtIcon,
  home: HomeIcon,
  sports: DumbbellIcon,
  books: BookIcon,
  gaming: GamepadIcon,
};
