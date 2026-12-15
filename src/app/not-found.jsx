import NotFoundState from "@/components/ui/feedback/NotFoundState";

export default function NotFound() {
  return (
    <NotFoundState
      title="Page not found"
      description="The page you are looking for does not exist or may have been moved."
      backHref="/"
      backLabel="Go Home"
    />
  );
}