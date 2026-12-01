"use client";

import { useState } from "react";

import { UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

const avatarSizes = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

function getInitials(name) {
  if (!name?.trim()) {
    return "";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
}

export default function Avatar({
  src,
  name = "",
  size = "md",
  className = "",
}) {
  const [failedSrc, setFailedSrc] = useState(null);

  const initials = getInitials(name);

  const showImage =
    Boolean(src) && failedSrc !== src;

  return (
    <span
      role="img"
      aria-label={name || "Unknown user"}
      title={name || "Unknown user"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        "overflow-hidden rounded-full",
        "bg-primary-soft text-primary font-semibold",
        avatarSizes[size] ?? avatarSizes.md,
        className
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : initials ? (
        <span aria-hidden="true">
          {initials}
        </span>
      ) : (
        <UserRound
          size="50%"
          aria-hidden="true"
        />
      )}
    </span>
  );
}