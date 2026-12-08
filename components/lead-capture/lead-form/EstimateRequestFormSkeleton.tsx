import Skeleton from '@/components/ui/Skeleton';

function FieldSkeleton() {
  return (
    <div>
      <Skeleton shimmer={false} className="h-5 max-w-28" />
      <Skeleton shimmer={false} className="mt-2 h-12 rounded-lg" />
    </div>
  );
}

export default function EstimateRequestFormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading estimate request form"
      className="mt-8 [--skeleton-base:rgba(255,255,255,0.15)] sm:mt-0"
    >
      <span className="sr-only">Loading estimate request form</span>
      <div aria-hidden="true" className="rounded-xl border border-blue-100/50 bg-[#0045d7]/5 p-5 ring-1 ring-white/5 backdrop-blur-xl sm:p-6">
        <Skeleton shimmer={false} className="mt-3 h-9 max-w-72" />
        <Skeleton shimmer={false} className="mt-2 h-12" />
        <Skeleton shimmer={false} className="mt-4 h-5 max-w-40" />
        <Skeleton shimmer={false} className="mt-2 h-6 max-w-80" />
        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <Skeleton shimmer={false} className="mt-6 h-12 rounded-lg" />
        <div className="mt-6 space-y-5">
          {[0, 1].map((choice) => (
            <div key={choice}>
              <Skeleton shimmer={false} className="h-12" />
              <div className="mt-4 flex gap-3">
                <Skeleton shimmer={false} className="h-10 max-w-16 rounded-lg" />
                <Skeleton shimmer={false} className="h-10 max-w-16 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="mt-5 space-y-4 px-1">
        <Skeleton shimmer={false} className="h-16" />
        <Skeleton shimmer={false} className="h-24" />
        <Skeleton shimmer={false} className="h-5 max-w-64" />
      </div>
    </div>
  );
}
