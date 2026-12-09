import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";

const chip = {
  orange: "bg-white/20 text-white",
  zinc: "bg-zinc-100 text-zinc-700",
  emerald: "bg-emerald-50 text-emerald-700",
  blue: "bg-blue-50 text-blue-700",
  violet: "bg-violet-50 text-violet-700",
  amber: "bg-amber-50 text-amber-800",
} as const;

/** A large touch target: icon chip, bold label, muted line. */
export function ActionTile({
  icon,
  label,
  hint,
  tone = "zinc",
  href,
  onClick,
  type = "button",
  disabled = false,
  primary = false,
}: {
  icon: IconName;
  label: string;
  hint: string;
  tone?: keyof typeof chip;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  primary?: boolean;
}) {
  const className = cn(
    "group flex h-full min-h-24 w-full flex-col items-start justify-center gap-2 rounded-2xl border px-3.5 py-3 text-left transition duration-150",
    "focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:ring-offset-2 focus-visible:outline-none",
    "disabled:pointer-events-none disabled:opacity-50",
    primary
      ? "border-transparent bg-gradient-to-br from-[#e2531f] to-[#ff7a3d] text-white shadow-[0_8px_18px_-12px_rgb(226_83_31/0.9)] hover:-translate-y-0.5 hover:shadow-md"
      : "border-[#ececf0] bg-white text-zinc-900 hover:-translate-y-0.5 hover:shadow-md",
  );
  const body = (
    <>
      <span aria-hidden className={cn("flex size-9 items-center justify-center rounded-xl", primary ? chip.orange : chip[tone])}>
        <Icon name={icon} className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-[14.5px] leading-tight font-extrabold tracking-tight">{label}</span>
        <span className={cn("mt-0.5 block truncate text-[12.5px]", primary ? "text-white/80" : "text-zinc-500")}>{hint}</span>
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
