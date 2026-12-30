"use client";

import { createContext,useContext,useEffect,useSyncExternalStore } from "react";
import { translations,type Locale } from "./translations";

type I18nContextValue={locale:Locale;setLocale:(locale:Locale)=>void;t:(key:string)=>string;formatNumber:(value:number)=>string;formatCurrency:(value:number)=>string;formatDate:(value:string|Date)=>string};
const I18nContext=createContext<I18nContextValue|null>(null);

export function I18nProvider({children}:{children:React.ReactNode}) {
  const locale=useSyncExternalStore<Locale>(
    (onStoreChange)=>{
      window.addEventListener("aashirwad-locale-change",onStoreChange);
      window.addEventListener("storage",onStoreChange);
      return ()=>{
        window.removeEventListener("aashirwad-locale-change",onStoreChange);
        window.removeEventListener("storage",onStoreChange);
      };
    },
    ()=>{
      const saved=localStorage.getItem("aashirwad-locale") as Locale|null;
      return saved==="hi"||saved==="mr"||saved==="en"?saved:"en";
    },
    ():Locale=>"en",
  );
  function setLocale(next:Locale){
    localStorage.setItem("aashirwad-locale",next);
    window.dispatchEvent(new Event("aashirwad-locale-change"));
    document.documentElement.lang=next;
  }
  const t=(key:string)=>translations[locale][key]??translations.en[key]??key;
  const formatNumber=(value:number)=>new Intl.NumberFormat(locale==="hi"?"hi-IN":locale==="mr"?"mr-IN":"en-IN",{maximumFractionDigits:3}).format(value);
  const formatCurrency=(value:number)=>new Intl.NumberFormat(locale==="hi"?"hi-IN":locale==="mr"?"mr-IN":"en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(value);
  const formatDate=(value:string|Date)=>new Intl.DateTimeFormat(locale==="hi"?"hi-IN":locale==="mr"?"mr-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"}).format(typeof value==="string"?new Date(value):value);
  useEffect(()=>{document.documentElement.lang=locale;},[locale]);
  return <I18nContext.Provider value={{locale,setLocale,t,formatNumber,formatCurrency,formatDate}}>{children}</I18nContext.Provider>;
}

export function useI18n(){const value=useContext(I18nContext);if(!value)throw new Error("useI18n must be used inside I18nProvider");return value;}
