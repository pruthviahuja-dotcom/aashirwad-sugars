"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/locale";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function AuthPage() {
  const [register, setRegister] = useState(typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode")==="register");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const {t}=useI18n();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(process.env.NEXT_PUBLIC_DEMO_MODE==="true" || (!process.env.NEXT_PUBLIC_SUPABASE_URL&&!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)){
      setError(t("demoReadOnly"));
      setLoading(false);
      return;
    }
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const supabase = createClient();
    if (!supabase) { setError(t("supabaseMissing")); setLoading(false); return; }
    const result = register
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: String(form.get("name") ?? ""), phone: String(form.get("phone") ?? "") } } })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setError(result.error.message);
    else router.push("/dashboard");
    setLoading(false);
  }

  return (
    <main className="grid min-h-screen bg-[#f6f8f5] lg:grid-cols-[1fr_520px]">
      <section className="hidden flex-col justify-between bg-[#163e2b] p-12 text-white lg:flex">
        <div className="flex items-center justify-between"><Link href="/" className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#e4bd65] font-bold text-[#173424]">AS</div><b>Aashirwad Sugars</b></Link><LanguageSwitcher /></div>
        <div><p className="text-sm text-[#d6e2da]">{t("securePortal")}</p><h1 className="mt-3 max-w-lg text-5xl font-bold leading-tight">{t("authTitle")}</h1></div>
        <p className="text-sm text-[#b9cbbf]">{t("bookings")} · {t("payment")} · {t("delivery")} · {t("accounting")}</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between"><div className="grid h-12 w-12 place-items-center rounded-xl bg-[#edf5ef]"><LockKeyhole className="text-[#26734b]"/></div><div className="lg:hidden"><LanguageSwitcher /></div></div>
          <h2 className="mt-5 text-3xl font-bold">{register ? t("createAccountTitle") : t("welcomeBack")}</h2><p className="mt-2 text-sm text-[#718078]">{register ? t("registerDescription") : t("signInDescription")}</p>
          {register && <div className="mb-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">{t("fullName")}<input name="name" required className="mt-2 w-full rounded-lg border border-[#d5ded5] bg-white px-4 py-3"/></label><label className="text-sm font-semibold">{t("phone")}<input name="phone" required className="mt-2 w-full rounded-lg border border-[#d5ded5] bg-white px-4 py-3"/></label></div>}
          <label className="text-sm font-semibold">{t("email")}<input type="email" name="email" required className="mt-2 w-full rounded-lg border border-[#d5ded5] bg-white px-4 py-3"/></label>
          <label className="mt-4 block text-sm font-semibold">{t("password")}<div className="relative mt-2"><input type={show ? "text":"password"} name="password" required minLength={8} className="w-full rounded-lg border border-[#d5ded5] bg-white px-4 py-3 pr-12"/><button type="button" aria-label={t("password")} onClick={()=>setShow(!show)} className="absolute right-3 top-3"><EyeOff size={18}/></button></div></label>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={loading} className="mt-6 w-full rounded-lg bg-[#16462d] py-3.5 font-bold text-white">{loading ? t("pleaseWait") : register ? t("createAccountTitle"):t("signIn")}</button>
          <button type="button" onClick={()=>setRegister(!register)} className="mt-5 w-full text-sm font-semibold text-[#26734b]">{register ? t("alreadyHaveAccount"):t("newCustomer")}</button>
        </form>
      </section>
    </main>
  );
}
