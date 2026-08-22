import { PageSkeleton } from "@/components/app/ui";

export default function Loading() {
  return (
    <main className="min-h-screen px-3 pt-24 pb-28 sm:px-6">
      <div className="mx-auto w-full max-w-6xl py-6" role="status" aria-label="Loading PNWC workspace">
        <span className="skeletonLine skeletonRouteTitle" aria-hidden="true" />
        <PageSkeleton />
      </div>
    </main>
  );
}
