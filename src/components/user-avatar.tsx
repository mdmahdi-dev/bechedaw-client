"use client";

import { useState } from "react";

type UserAvatarProps = {
  readonly name: string;
  readonly image?: string | null;
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
};

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-14 w-14 text-lg",
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/**
 * Renders the user's profile image with a graceful initials fallback if no
 * image URL is set or the remote image fails to load.
 */
export function UserAvatar({
  name,
  image,
  size = "sm",
  className = "",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = typeof image === "string" && image.trim().length > 0 ? image.trim() : null;
  const showImage = src !== null && failedSrc !== src;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 font-semibold text-emerald-700 ring-1 ring-emerald-200/70 ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- profile images are arbitrary user URLs
        <img
          src={src}
          alt={name}
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}
