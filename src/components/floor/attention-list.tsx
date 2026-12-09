import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";
import Link from "next/link";

export type AttentionItem = {
  key: string;
  label: string;
  count: number;
  icon: IconName;
  href?: string;
  chip: string;
};

/** Need approval, food ready, bill asked. A count above zero turns the row orange and makes it a control. */
export function AttentionList({
  title,
  items,
  onPick,
}: {
  title: string;
  items: AttentionItem[];
  onPick?: (key: string) => void;
}) {
  return (
    <section aria-labelledby="attention-title" className="rounded-2xl border border-[#ececf0] bg-white p-4">
      <h2 id="attention-title" className="mb-3 text-[15px] font-extrabold tracking-tight text-zinc-900">
        {title}
      </h2>
      <ul className="grid grid-cols-3 gap-2 min-[1100px]:grid-cols-1">
        {items.map((item) => {
          const hot = item.count > 0;
          const className = cn(
            "flex min-h-11 items-center gap-2 rounded-xl border px-2.5 py-2 text-left",
            "focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none",
            hot ? "border-orange-200 bg-[#fff7f3]" : "border-[#ececf0] bg-white",
          );
          const body = (
            <>
              <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", item.chip)}>
                <Icon name={item.icon} className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-zinc-800 min-[1100px]:text-[13.5px]">
                {item.label}
              </span>
              <span className="text-[18px] font-extrabold text-zinc-950 tabular-nums">{item.count}</span>
            </>
          );
          return (
            <li key={item.key}>
              {hot && item.href ? (
                <Link href={item.href} className={className}>
                  {body}
                </Link>
              ) : hot && onPick ? (
                <button type="button" className={cn(className, "w-full")} onClick={() => onPick(item.key)}>
                  {body}
                </button>
              ) : (
                <div className={className}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
