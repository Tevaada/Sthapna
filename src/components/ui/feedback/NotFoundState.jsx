import Link from "next/link";

import {
  FileQuestion,
  ArrowLeft,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";

import ErrorState from "./ErrorState";

export default function NotFoundState({
  title = "Page not found",
  description = "The page you are looking for does not exist or may have been removed.",
  backHref = "/",
  backLabel = "Go Home",
}) {
  return (
    <PageContainer className="flex min-h-[60vh] items-center justify-center">

      <div className="w-full max-w-xl">

        <ErrorState
          icon={FileQuestion}
          title={title}
          description={description}
          errorCode={404}
          size="lg"
          bordered={false}
          action={
            <Link
              href={backHref}
              className="
                inline-flex items-center justify-center
                gap-2 rounded-md bg-primary
                px-5 py-3 text-sm font-medium text-white
                transition-colors hover:bg-primary-hover
              "
            >
              <ArrowLeft size={18} />
              {backLabel}
            </Link>
          }
        />

      </div>

    </PageContainer>
  );
}