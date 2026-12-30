"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { ArrowLeft, MapPin, PackageCheck } from "lucide-react";
import { demoMode,demoRates } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/i18n/locale";
import { LanguageSwitcher } from "@/components/language-switcher";

type LiveRate={id:string;price_per_quintal:number;gst_percent:number;available_qty:number;mills?:{name?:string;location?:string}|{name?:string;location?:string}[];grades?:{code?:string;name?:string}|{code?:string;name?:string}[]};

export default function RatesPage(){
  const {t,formatCurrency,formatNumber}=useI18n();
  const [rates,setRates]=useState<LiveRate[]>(demoMode?(demoRates as unknown as LiveRate[]):[]);
  useEffect(()=>{
    if(demoMode)return;
    const supabase=createClient();
    if(!supabase)return;
    void supabase.from("rates").select("*, mills(name,location), grades(code,name)").eq("approved",true).order("rate_date",{ascending:false}).order("price_per_quintal").then(({data})=>setRates((data??[]) as LiveRate[]));
  },[]);
  return <main className="min-h-screen bg-[#f6f8f5]">
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#26734b]"><ArrowLeft size={16}/>{t("backToWebsite")}</Link><LanguageSwitcher /></div>
      <div className="mt-6 flex items-end justify-between"><div><p className="text-sm font-bold text-[#8a6b26]">{t("liveTradingDesk")}</p><h1 className="mt-1 text-4xl font-bold">{t("todayRates")}</h1></div><p className="text-sm text-[#718078]">{demoMode?t("demoDatabase"):t("approved")}</p></div>
      {rates.length===0?<div className="mt-8 rounded-2xl border border-dashed border-[#b8c6ba] bg-white p-10 text-center"><PackageCheck className="mx-auto text-[#26734b]" size={40}/><h2 className="mt-4 text-xl font-bold">{t("noRates")}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#718078]">{t("noApprovedRatesDescription")}</p><Link href="/dashboard" className="mt-5 inline-block rounded-lg bg-[#16462d] px-5 py-3 text-sm font-bold text-white">{t("openERP")}</Link></div>:
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{rates.map(rate=>{
        const mill=Array.isArray(rate.mills)?rate.mills[0]:rate.mills;
        const grade=Array.isArray(rate.grades)?rate.grades[0]:rate.grades;
        return <article key={rate.id} className="rounded-2xl border border-[#dfe7dd] bg-white p-6 shadow-sm"><div className="flex justify-between"><div><p className="text-xs font-bold text-[#26734b]">{grade?.code}</p><h2 className="mt-1 text-xl font-bold">{mill?.name}</h2></div><span className="h-fit rounded-full bg-[#edf5ef] px-3 py-1 text-xs font-bold text-[#26734b]">{t("approved")}</span></div><div className="mt-6 flex items-end justify-between"><div><p className="text-xs text-[#718078]">{t("pricePerQuintal")}</p><p className="mt-1 text-3xl font-bold">{formatCurrency(Number(rate.price_per_quintal))}</p></div><div className="text-right"><p className="text-xs text-[#718078]">{t("available")}</p><p className="mt-1 font-bold">{formatNumber(Number(rate.available_qty))} {t("quintal")}</p></div></div><p className="mt-5 flex items-center gap-1 text-sm text-[#718078]"><MapPin size={14}/>{mill?.location??t("locationNotSet")} · GST {formatNumber(Number(rate.gst_percent))}%</p><Link href="/auth?mode=register" className="mt-5 block rounded-lg bg-[#16462d] px-4 py-3 text-center text-sm font-bold text-white">{t("bookSugar")}</Link></article>;
      })}</div>}
    </div>
  </main>;
}
