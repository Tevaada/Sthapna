"use client";

import { useState } from "react";

import Image from "next/image";

import { UserRound } from "lucide-react";

import { entityIdentity } from "@/lib/entityIdentity";
import { cn } from "@/lib/utils";

const avatarSizes = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

function getInitials(name) {
  if (!name.trim()) {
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
  const [failedSrc, setFailedSrc] =
    useState(null);

  const initials = getInitials(name);

  const showImage =
    src && failedSrc !== src;

  return (
    <span
      style={entityIdentity(null, name).style}
      role="img"
      aria-label={name || "User avatar"}
      title={name}
      className={cn(
        "relative inline-flex shrink-0",
        "items-center justify-center",
        "overflow-hidden rounded-full",
        "sth-entity-tile",
        "font-semibold",
        avatarSizes[size] ?? avatarSizes.md,
        className
      )}
    >
      {showImage ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="64px"
          unoptimized
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : initials ? (
        initials
      ) : (
        <UserRound
          className="h-1/2 w-1/2"
          aria-hidden="true"
        />
      )}
    </span>
  );
}