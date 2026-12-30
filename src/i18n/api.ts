export type ApiLocale="en"|"hi"|"mr";

export function apiLocale(request:Request):ApiLocale{
  const language=request.headers.get("accept-language")?.toLowerCase();
  if(language?.startsWith("hi")) return "hi";
  if(language?.startsWith("mr")) return "mr";
  return "en";
}

export function apiMessage(locale:ApiLocale,key:"demoReadOnly"|"staffRequired"|"invalidPayload"|"notFound"| "unknownResource") {
  const messages={
    en:{
      demoReadOnly:"Demonstration mode is read-only.",
      staffRequired:"Staff authentication required.",
      invalidPayload:"Invalid payload.",
      notFound:"Record not found.",
      unknownResource:"Unknown ERP resource.",
    },
    hi:{
      demoReadOnly:"डेमो मोड केवल पढ़ने के लिए है।",
      staffRequired:"स्टाफ प्रमाणीकरण आवश्यक है।",
      invalidPayload:"अमान्य जानकारी।",
      notFound:"रिकॉर्ड नहीं मिला।",
      unknownResource:"अज्ञात ईआरपी संसाधन।",
    },
    mr:{
      demoReadOnly:"डेमो मोड फक्त वाचनासाठी आहे.",
      staffRequired:"स्टाफ प्रमाणीकरण आवश्यक आहे.",
      invalidPayload:"अवैध माहिती.",
      notFound:"नोंद सापडली नाही.",
      unknownResource:"अज्ञात ईआरपी संसाधन.",
    },
  } as const;
  return messages[locale][key];
}
