import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";

import {
  LoadingSpinner,
  Skeleton,
} from "@/components/ui/feedback";

export default function ScenarioLoading() {
  return (
    <PageContainer>

      <Card className="p-card">

        <div className="flex flex-col items-center gap-5 py-12">

          <LoadingSpinner
            size="lg"
            label="Loading route..."
          />

          <div
            aria-hidden="true"
            className="w-full max-w-sm space-y-3"
          >
            <Skeleton className="mx-auto h-7 w-3/4" />

            <Skeleton className="h-4 w-full" />

            <Skeleton className="mx-auto h-4 w-2/3" />

          </div>

        </div>

      </Card>

    </PageContainer>
  );
}