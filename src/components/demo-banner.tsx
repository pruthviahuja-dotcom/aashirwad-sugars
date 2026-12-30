"use client";
import { useI18n } from "@/i18n/locale";

export function DemoBanner() {
  const {t}=useI18n();
  return (
    <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-bold text-amber-950">
      {t("demoBanner")}
    </div>
  );
}
