"use client";

import { ArrowRight, BadgeIndianRupee, Boxes, CheckCircle2, Clock3, Phone, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/locale";

export default function Home() {
  const {t}=useI18n();
  const features = [
    [BadgeIndianRupee, t("liveMillRates"), t("liveMillRatesDesc")],
    [ShieldCheck, t("secureBooking"), t("secureBookingDesc")],
    [Truck, t("endToEndDispatch"), t("endToEndDispatchDesc")],
    [Boxes, t("stockVisibility"), t("stockVisibilityDesc")],
  ] as const;

  return (
    <div className="min-h-screen bg-[#f6f8f5] text-[#17221a]">
      <header className="border-b border-[#dfe7dd] bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#16462d] text-lg font-bold text-white">AS</div>
            <div><p className="font-bold leading-tight">Aashirwad Sugars</p><p className="text-xs text-[#718078]">{t("tradeConfidence")}</p></div>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold md:flex">
            <Link href="/rates">{t("dailyRates")}</Link><Link href="/dashboard">{t("portal")}</Link>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link href="/auth" className="rounded-lg border border-[#cfd9cf] px-4 py-2 text-sm font-semibold">{t("signIn")}</Link>
            <Link href="/auth?mode=register" className="rounded-lg bg-[#16462d] px-4 py-2 text-sm font-semibold text-white">{t("register")}</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-[#163e2b] text-white">
          <div className="absolute right-[-8%] top-[-35%] h-[480px] w-[480px] rounded-full bg-[#d8a93d]/10" />
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1.15fr_.85fr] md:py-28">
            <div className="relative">
              <p className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">{t("professionalPlatform")}</p>
              <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] md:text-7xl">{t("sugarTradeSimplified")}</h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-[#dce8df]">{t("heroDescription")}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/rates" className="flex items-center gap-2 rounded-lg bg-[#e4bd65] px-5 py-3.5 font-bold text-[#173424]">{t("viewRates")} <ArrowRight size={18}/></Link>
                <a href="https://wa.me/" className="flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3.5 font-bold"><Phone size={17}/> WhatsApp</a>
              </div>
            </div>
            <div className="relative rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur">
              <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-widest text-[#b9cbbf]">{t("tradingDesk")}</p><p className="mt-1 text-2xl font-bold">{t("dailyOverview")}</p></div><BadgeIndianRupee className="text-[#e4bd65]" size={36}/></div>
              <div className="grid grid-cols-2 gap-3">
                {[ [t("activeMills"),t("connected")],[t("availableGrades"),"S30 · S1 · S2 · M30"],[t("payment"),t("advanceAndCredit")],[t("delivery"),t("doToDispatch")] ].map(([a,b]) => <div key={a} className="rounded-xl bg-white p-4 text-[#173424]"><p className="text-xs text-[#718078]">{a}</p><p className="mt-2 font-bold">{b}</p></div>)}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16">
          <p className="text-sm font-bold uppercase tracking-wider text-[#8a6b26]">{t("whyChooseUs")}</p>
          <h2 className="mt-2 text-3xl font-bold">{t("completeControl")}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {features.map(([Icon, title, text]) => <div key={title} className="rounded-2xl border border-[#dfe7dd] bg-white p-6"><Icon className="text-[#26734b]" size={28}/><h3 className="mt-5 font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#718078]">{text}</p></div>)}
          </div>
        </section>

        <section className="border-y border-[#dfe7dd] bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-7 text-sm">
            <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-[#26734b]"/> {t("gstDocumentation")}</span>
            <span className="flex items-center gap-2"><Clock3 size={17} className="text-[#26734b]"/> {t("realTimeDeadlines")}</span>
            <span className="flex items-center gap-2"><ShieldCheck size={17} className="text-[#26734b]"/> {t("doubleEntryAccounting")}</span>
          </div>
        </section>
      </main>
    </div>
  );
}

