import { Link } from "@tanstack/react-router";

import logoAsset from "@/assets/qtzapret-logo.png.asset.json";
import { cn } from "@/lib/utils";

export const LOGO_URL = logoAsset.url;

export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} aria-label="Главная" className="beacon inline-flex shrink-0 items-center rounded-sm">
      <img src={LOGO_URL} alt="QTZapret.kz" className={cn("h-8 w-auto object-contain", className)} />
    </Link>
  );
}
