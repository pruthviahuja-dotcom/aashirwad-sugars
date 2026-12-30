import { describe,expect,it } from "vitest";
import { translations } from "../../src/i18n/translations";

describe("multilingual dictionaries",()=>{
  it("English, Hindi and Marathi contain identical keys",()=>{
    const en=Object.keys(translations.en).sort();
    const hi=Object.keys(translations.hi).sort();
    const mr=Object.keys(translations.mr).sort();
    expect(hi).toEqual(en);
    expect(mr).toEqual(en);
  });
  it("core navigation and errors are translated",()=>{
    for(const key of ["dailyRates","signIn","register","bookings","accounting","networkError","validationRequired","noRecords"]){
      expect(translations.hi[key]).toBeTruthy();
      expect(translations.mr[key]).toBeTruthy();
    }
  });
  it("Hindi and Marathi values do not fall back to English",()=>{
    for(const locale of ["hi","mr"] as const){
      for(const [key,value] of Object.entries(translations[locale])){
        expect(value).not.toBe(translations.en[key]);
      }
    }
  });
});
