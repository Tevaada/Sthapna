import Avatar from "./Avatar";

import { cn } from "@/lib/utils";

const groupSizes = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

export default function AvatarGroup({
  members = [],
  max = 3,
  size = "sm",
  className = "",
}) {
  const visibleMembers = members.slice(0, max);

  const remainingCount =
    members.length - visibleMembers.length;

  return (
    <div
      role="group"
      aria-label={`${members.length} team members`}
      className={cn(
        "flex items-center -space-x-2",
        className
      )}
    >
      {visibleMembers.map((member) => (
        <Avatar
          key={member.id}
          name={member.name}
          src={member.avatar}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}

      {remainingCount > 0 && (
        <span
          title={`${remainingCount} more members`}
          aria-label={`${remainingCount} more members`}
          className={cn(
            "inline-flex shrink-0 items-center justify-center",
            "rounded-full bg-neutral-soft text-foreground",
            "font-medium ring-2 ring-surface",
            groupSizes[size] ?? groupSizes.sm
          )}
        >
          +{remainingCount}
        </span>
      )}
    </div>
  );
}