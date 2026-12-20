
import { Users } from "lucide-react";

function getInitials(name) {
  if (typeof name !== "string") {
    return "?";
  }

  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) =>
        Array.from(word)[0]?.toUpperCase()
      )
      .join("") || "?"
  );
}

export default function TaskAssignees({
  assignees = [],
}) {
  if (assignees.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-muted">
        <Users
          size={15}
          className="shrink-0"
          aria-hidden="true"
        />

        <span>Unassigned</span>
      </div>
    );
  }

  const visibleAssignees =
    assignees.slice(0, 3);

  const remainingCount =
    assignees.length -
    visibleAssignees.length;

  return (
    <div
      role="group"
      aria-label={`Assigned to ${assignees
        .map((member) => member.name)
        .join(", ")}`}
      className="flex shrink-0 items-center -space-x-2"
    >
      {visibleAssignees.map((member) => (
        <span
          key={member.id}
          title={member.name}
          className="flex size-8 items-center justify-center rounded-full border-2 border-surface bg-primary-soft text-xs font-semibold text-primary"
        >
          {getInitials(member.name)}
        </span>
      ))}

      {remainingCount > 0 && (
        <span
          title={`${remainingCount} more members`}
          className="flex size-8 items-center justify-center rounded-full border-2 border-surface bg-neutral-soft text-xs font-medium text-muted"
        >
          +{remainingCount}
        </span>
      )}
    </div>
  );
}
