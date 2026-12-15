import Card, {
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";

import Skeleton from "@/components/ui/feedback/Skeleton";

export default function ProjectCardSkeleton() {
  return (
    <Card aria-hidden="true">

      <CardHeader>

        {/* Project icon and status */}

        <div className="flex items-center justify-between">

          <Skeleton className="h-10 w-10" />

          <Skeleton
            className="h-6 w-24 rounded-full"
          />

        </div>

        {/* Project name */}

        <Skeleton
          variant="text"
          className="mt-3 h-5 w-3/4"
        />

        {/* Project description */}

        <Skeleton
          variant="text"
          className="h-3 w-full"
        />

        <Skeleton
          variant="text"
          className="h-3 w-2/3"
        />

      </CardHeader>

      <CardContent>

        {/* Progress information */}

        <div className="mb-2 flex justify-between">

          <Skeleton
            variant="text"
            className="h-3 w-16"
          />

          <Skeleton
            variant="text"
            className="h-3 w-8"
          />

        </div>

        {/* Progress bar */}

        <Skeleton
          className="h-2 w-full rounded-full"
        />

      </CardContent>

      <CardFooter className="justify-between">

        {/* Team member avatars */}

        <div className="flex -space-x-2">

          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton
              key={index}
              variant="circle"
              className="h-8 w-8 ring-2 ring-surface"
            />
          ))}

        </div>

        {/* Member count */}

        <Skeleton
          variant="text"
          className="h-3 w-16"
        />

      </CardFooter>

    </Card>
  );
}