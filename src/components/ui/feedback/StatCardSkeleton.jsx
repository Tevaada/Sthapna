import Card from "@/components/ui/Card";
import Skeleton from "./Skeleton";

export default function StatCardSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="p-card"
    >
      {/* Icon placeholder */}

      <Skeleton className="h-10 w-10" />

      {/* Title placeholder */}

      <Skeleton
        variant="text"
        className="mt-4 h-4 w-3/4"
      />

      {/* Statistic value placeholder */}

      <Skeleton
        variant="text"
        className="mt-2 h-9 w-16"
      />

      {/* Description placeholder */}

      <Skeleton
        variant="text"
        className="mt-2 h-3 w-5/6"
      />
    </Card>
  );
}