import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";

/** A big quick-action tile. `accent` is the tile's own colour; the primary tile is solid orange. */
export function ActionTile({
  icon,
  label,
  hint,
  accent = "#52525b",
  href,
  onClick,
  type = "button",
  disabled = false,
  primary = false,
}: {
  icon: IconName;
  label: string;
  hint: string;
  accent?: string;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  primary?: boolean;
}) {
  const className = cn(
    "group relative isolate flex h-full min-h-32 w-full flex-row items-center gap-3 overflow-hidden rounded-[22px] p-5 max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:p-4 text-left transition duration-150 ease-out",
    "hover:-translate-y-[3px] active:scale-[.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
    "focus-visible:ring-3 focus-visible:ring-orange-500/30 focus-visible:outline-none",
    "disabled:pointer-events-none disabled:opacity-50",
    primary
      ? "bg-gradient-to-br from-[#ff7a3d] to-[#e2531f] text-white shadow-[0_14px_28px_-16px_rgba(226,83,31,.7)]"
      : "border border-[#ececf0] bg-white text-zinc-900 shadow-xs hover:border-[color-mix(in_srgb,var(--c)_30%,#ececf0)] hover:shadow-[0_16px_30px_-18px_color-mix(in_srgb,var(--c)_55%,transparent)]",
  );
  const body = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 -z-10 size-[140px] rounded-full transition-transform duration-150 ease-out group-hover:scale-125 motion-reduce:transition-none"
        style={{ background: primary ? "radial-gradient(rgba(255,255,255,.22), transparent 70%)" : "radial-gradient(color-mix(in srgb, var(--c) 14%, transparent), transparent 70%)" }}
      />
      <span
        aria-hidden
        className={cn(
          "absolute top-3 right-3 flex size-7 translate-y-1 items-center justify-center rounded-[9px] opacity-0 transition duration-150 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none",
          primary ? "bg-white/20 text-white" : "bg-[color-mix(in_srgb,var(--c)_10%,white)] text-[var(--c)]",
        )}
      >
        <Icon name="arrowUpRight" className="size-[15px]" />
      </span>
      <span
        aria-hidden
        className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl", primary ? "bg-white/20 text-white" : "bg-[color-mix(in_srgb,var(--c)_10%,white)] text-[var(--c)]")}
      >
        <Icon name={icon} className="size-[26px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-[17px] leading-tight font-semibold [overflow-wrap:normal]">{label}</span>
        <span className={cn("mt-1 block text-[14.5px] leading-snug font-normal [overflow-wrap:normal]", primary ? "text-white/85" : "text-zinc-500")}>{hint}</span>
      </span>
    </>
  );
  const style = { "--c": accent } as CSSProperties;
  if (href) {
    return (
      <Link href={href} className={className} style={style}>
        {body}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={className} style={style}>
      {body}
    </button>
  );
}
