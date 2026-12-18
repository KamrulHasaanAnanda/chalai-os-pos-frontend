import { useTranslations } from "next-intl";
import { inputClass } from "@/components/app/field";
import type { Role } from "@/lib/api/types";
import { needsOverride } from "@/lib/roles";
import { cn } from "@/lib/utils";

/**
 * "Manager approval" inside a discount / cancel form, for cashiers and waiters only.
 * Managers and owners approve their own actions, so they never see it.
 */
export function OverrideFields({ role, idPrefix }: { role: Role; idPrefix: string }) {
  const t = useTranslations("override");
  if (!needsOverride(role)) return null;
  return (
    <fieldset className="mt-4 rounded-lg border border-[#e5e7eb] bg-gray-50 p-3">
      <legend className="px-1 text-[13px] font-medium text-[#111827]">{t("title")}</legend>
      <p className="text-[12px] text-gray-500">{t("body")}</p>
      <div className="mt-1 grid gap-2 sm:grid-cols-2">
        <label className="block text-[13px] font-medium text-[#111827]" htmlFor={`${idPrefix}-ou`}>
          {t("username")}
          <input
            id={`${idPrefix}-ou`}
            name="overrideUsername"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={cn(inputClass, "mt-1.5")}
          />
        </label>
        <label className="block text-[13px] font-medium text-[#111827]" htmlFor={`${idPrefix}-op`}>
          {t("password")}
          <input id={`${idPrefix}-op`} name="overridePassword" type="password" autoComplete="off" className={cn(inputClass, "mt-1.5")} />
        </label>
      </div>
    </fieldset>
  );
}
