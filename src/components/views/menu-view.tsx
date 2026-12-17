import { useTranslations } from "next-intl";
import { setAvailability } from "@/actions/menu";
import { Notice } from "@/components/app/field";
import { MenuBoard, type MenuErrors } from "@/components/menu/menu-board";
import type { MenuCategory } from "@/lib/api/types";
import type { ErrorReader } from "@/lib/error-reader";
import { toSentenceCase } from "@/lib/sentence-case";

/** Managers mark dishes sold out (and back) in one tap. Guests' QR menus and waiters' pickers update live. */
export function MenuView({
  menu,
  error,
}: {
  menu: MenuCategory[];
  error: ErrorReader;
}) {
  const t = useTranslations("menu");
  const items = menu.flatMap((c) => c.items);
  const soldOut = items.filter((item) => !item.isAvailable);

  // The board is a client component, so the messages for each dish go across as plain text.
  const errors: MenuErrors = {};
  for (const item of items) {
    const itemError = error.forForm(`item-${item.id}`);
    const stock = error.forForm(`stock-${item.id}`);
    if (itemError || stock) errors[item.id] = { item: itemError, stock };
  }

  return (
    <div className="-mx-4 -mt-6 -mb-28 bg-[#f4f5f7] px-4 pt-6 pb-28 sm:-mx-6 sm:px-6 md:-mb-10 md:pb-10 lg:-mx-8 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-5">
        <header>
          <h1 className="text-2xl font-medium tracking-tight text-[#111827]">
            {t("title")}
          </h1>
          <p className="mt-1 text-[14px] text-gray-500">{t("lead")}</p>
        </header>

        {error.general && <Notice>{error.general}</Notice>}
        {menu.length === 0 && <Notice tone="info">{t("empty")}</Notice>}

        {/* What's off the menu right now, with one tap to bring it back. */}
        {soldOut.length > 0 && (
          <section
            aria-labelledby="sold-out"
            className="rounded-lg border border-red-200 bg-red-50/50 p-4"
          >
            <h2
              id="sold-out"
              className="flex items-center gap-2 text-[14px] font-medium text-red-800"
            >
              <span aria-hidden className="size-2 rounded-full bg-red-600" />
              {t("soldOutNow", { n: soldOut.length })}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {soldOut.map((item) => (
                <li key={item.id}>
                  <form action={setAvailability}>
                    <input type="hidden" name="itemId" value={item.id} />
                    <input type="hidden" name="isAvailable" value="true" />
                    <button
                      type="submit"
                      className="flex h-10 items-center gap-3 rounded-lg border border-[#e5e7eb] bg-white pr-1.5 pl-3.5 text-[14px] font-medium focus-visible:ring-3 focus-visible:ring-select/30 focus-visible:outline-none"
                    >
                      <span className="text-zinc-600">{toSentenceCase(item.name)}</span>
                      <span className="flex h-7 items-center rounded-md bg-select px-2.5 text-[12.5px] font-medium text-select-foreground">
                        {t("bringBack")}
                      </span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}

        {menu.length > 0 && <MenuBoard menu={menu} errors={errors} />}
      </div>
    </div>
  );
}
