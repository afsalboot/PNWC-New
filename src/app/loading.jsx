import { PageSkeleton } from "@/components/app/ui";

export default function Loading() {
  return (
    <main className="min-h-dvh px-4 pt-20 pb-28 sm:px-6 md:pl-[108px] lg:pl-[288px]" role="status" aria-label="Loading PNWC workspace">
      <div className="mx-auto grid w-full max-w-7xl gap-5">
        <div className="grid gap-2" aria-hidden="true">
          <span className="skeleton h-8 w-48" />
          <span className="skeleton h-4 w-72 max-w-full" />
        </div>
        <PageSkeleton />
      </div>
    </main>
  );
}
