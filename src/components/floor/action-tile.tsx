import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";

/** A quick-action card; the primary one is solid orange. */
export function ActionTile({
  icon,
  label,
  hint,
  href,
  onClick,
  type = "button",
  disabled = false,
  primary = false,
}: {
  icon: IconName;
  label: string;
  hint: string;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  primary?: boolean;
}) {
  const className = cn(
    "flex h-full min-h-20 w-full flex-row items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(17,24,39,.05)] transition-colors duration-150 max-lg:flex-col max-lg:items-start max-lg:justify-center",
    "focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none",
    "disabled:pointer-events-none disabled:opacity-50",
    primary ? "border-[#e2531f] bg-[#e2531f] text-white hover:bg-[#c94617]" : "border-[#e5e7eb] bg-white text-[#111827] hover:border-slate-300 hover:bg-neutral-50",
  );
  const body = (
    <>
      <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", primary ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600")}>
        <Icon name={icon} className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] leading-tight font-medium [overflow-wrap:normal]">{label}</span>
        <span className={cn("mt-0.5 block text-[13px] leading-snug font-normal [overflow-wrap:normal]", primary ? "text-white/85" : "text-gray-500")}>{hint}</span>
      </span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={className}>
      {body}
    </button>
  );
}
