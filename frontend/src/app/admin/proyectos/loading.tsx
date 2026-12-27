export default function ProjectsLoading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-surface-elevated rounded-sm animate-pulse" />
          <div className="h-4 w-64 bg-surface-elevated/70 rounded-sm animate-pulse" />
        </div>
        <div className="h-10 w-36 bg-surface-elevated rounded-sm animate-pulse" />
      </div>

      {/* Filters Skeleton */}
      <div className="bg-surface p-4 rounded-md shadow-card border border-border-subtle flex flex-col sm:flex-row gap-6 mb-6">
        <div className="flex-1 h-10 bg-surface-elevated rounded-sm animate-pulse" />
        <div className="w-full sm:w-36 h-10 bg-surface-elevated rounded-sm animate-pulse" />
        <div className="w-full sm:w-36 h-10 bg-surface-elevated rounded-sm animate-pulse" />
        <div className="w-full sm:w-36 h-10 bg-surface-elevated rounded-sm animate-pulse" />
      </div>

      {/* Table Skeleton */}
      <div className="w-full overflow-hidden rounded-md border border-border-subtle bg-surface shadow-card">
        <div className="animate-pulse">
          <div className="h-12 bg-surface-elevated border-b border-border-subtle" />
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-16 px-6 py-4 border-b border-border-subtle/50 flex items-center gap-4"
            >
              <div className="w-12 h-12 bg-surface-hover rounded-sm shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 bg-surface-hover rounded-sm" />
                <div className="h-3 w-32 bg-surface-hover/70 rounded-sm" />
              </div>
              <div className="w-24 h-4 bg-surface-hover/70 rounded-sm" />
              <div className="w-20 h-6 bg-surface-hover rounded-sm" />
              <div className="w-20 h-8 bg-surface-hover rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
