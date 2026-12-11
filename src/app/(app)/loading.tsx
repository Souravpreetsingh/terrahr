export default function AppLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="space-y-2">
        <div className="h-3 w-32 rounded-full bg-surface-container-high" />
        <div className="h-8 w-72 max-w-full rounded-lg bg-surface-container-high" />
        <div className="h-3 w-96 max-w-full rounded-full bg-surface-container" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-5 soft-shadow"
          >
            <div className="h-3 w-24 rounded-full bg-surface-container" />
            <div className="mt-4 h-8 w-16 rounded-lg bg-surface-container-high" />
            <div className="mt-6 h-3 w-32 rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="h-80 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-6 soft-shadow"
          >
            <div className="h-4 w-40 rounded-full bg-surface-container-high" />
            <div className="mt-3 h-3 w-56 rounded-full bg-surface-container" />
            <div className="mt-8 space-y-3">
              {Array.from({ length: 4 }).map((__, row) => (
                <div key={row} className="h-12 rounded-[12px] bg-surface-container-low" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
