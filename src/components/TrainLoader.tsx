import { cn } from "@/lib/utils";

function Train({ scale = 1 }: { scale?: number }) {
  const h = 10 * scale;
  return (
    <span className="train-run inline-flex items-end gap-1" style={{ height: h * 1.8 }}>
      <span
        className="chrome relative rounded-sm after:absolute after:right-1 after:top-1 after:h-1 after:w-1 after:rounded-full after:bg-permit after:content-[''] after:signal-live"
        style={{ width: h * 2, height: h * 1.4, display: "inline-block" }}
      />
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="rounded-sm border border-primary/50 bg-primary/30"
          style={{ width: h * 1.6, height: h, display: "inline-block" }}
        />
      ))}
    </span>
  );
}

export function TrainLoader({ label, className }: { label?: string | undefined; className?: string | undefined }) {
  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className="relative w-56 overflow-hidden">
        <Train scale={1} />
        <div className="rail mt-1 h-1 w-full rounded-full" />
      </div>
      <span className="semaphore" aria-hidden>
        <span />
        <span />
        <span />
      </span>
      {label ? (
        <p className="font-mono text-xs tracking-wider text-baby-blue/80">{label}</p>
      ) : null}
    </div>
  );
}

export function TrainLoaderMini({ label }: { label?: string | undefined }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative w-24 overflow-hidden">
        <Train scale={0.6} />
        <div className="rail mt-0.5 h-0.5 w-full rounded-full" />
      </div>
      <span className="semaphore" aria-hidden>
        <span />
        <span />
        <span />
      </span>
      {label ? <span className="font-mono text-xs text-muted-foreground">{label}</span> : null}
    </div>
  );
}

export function FullscreenTrainLoader({ label }: { label?: string | undefined }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md">
      <TrainLoader label={label} />
    </div>
  );
}

export function RouteRailProgress({ active }: { active: boolean }) {
  if (!active) return null;
  return <div className="rail-route-progress" role="progressbar" aria-label="Переход на следующую страницу" />;
}
