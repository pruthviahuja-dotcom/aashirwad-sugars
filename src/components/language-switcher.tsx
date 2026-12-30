"use client";

import { useI18n } from "@/i18n/locale";
import type { Locale } from "@/i18n/translations";

export function LanguageSwitcher() {
  const {locale,setLocale,t}=useI18n();
  return <div className="flex rounded-lg border border-[#cfd9cf] p-1" role="group" aria-label={t("language")}>
    {(["en","hi","mr"] as Locale[]).map(value=>
      <button type="button" key={value} onClick={()=>setLocale(value)}
        className={`rounded-md px-2 py-1 text-xs font-bold ${locale===value?"bg-[#16462d] text-white":"text-[#718078]"}`}>
        {value==="en"?"EN":value==="hi"?"हिं":"मरा"}
      </button>
    )}
  </div>;
}
