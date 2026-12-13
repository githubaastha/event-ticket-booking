/** Loading skeleton cards for the events grid, bookings list, and admin table. */
export function EventGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-[#111318] p-5"
        >
          <div className="flex items-center justify-between">
            <div className="h-5 w-20 animate-pulse rounded-full bg-white/7" />
            <div className="h-4 w-14 animate-pulse rounded bg-white/5" />
          </div>
          <div className="space-y-2.5">
            <div className="h-6 w-3/4 animate-pulse rounded-lg bg-white/8" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-white/5" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-white/5" />
          </div>
          <div className="mt-auto space-y-3 border-t border-white/6 pt-4">
            <div className="flex items-center justify-between">
              <div className="h-6 w-24 animate-pulse rounded bg-white/8" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-white/6" />
            </div>
            <div className="h-10 w-full animate-pulse rounded-xl bg-white/7" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function BookingListSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-white/8 bg-[#111318] p-5 sm:flex-row sm:items-center"
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="h-6 w-48 animate-pulse rounded-lg bg-white/8" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-white/6" />
            </div>
            <div className="h-4 w-44 animate-pulse rounded bg-white/5" />
            <div className="h-4 w-32 animate-pulse rounded bg-white/5" />
          </div>
          <div className="h-9 w-32 animate-pulse rounded-xl bg-white/7" />
        </div>
      ))}
    </div>
  )
}