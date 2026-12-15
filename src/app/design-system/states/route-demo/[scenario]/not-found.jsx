import NotFoundState from "@/components/ui/feedback/NotFoundState";

export default function ScenarioNotFound() {
  return (
    <NotFoundState
      title="Scenario not found"
      description="The requested demonstration scenario does not exist."
      backHref="/design-system/states/route-demo"
      backLabel="Back to Route Tests"
    />
  );
}