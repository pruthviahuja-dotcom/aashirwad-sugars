"use client";

import { useCallback, useEffect, useState } from "react";
import { Archive, ChevronLeft, ChevronRight, Download, Edit3, LoaderCircle, Plus, RefreshCw, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/locale";

export type WorkspaceField = {
  name:string;
  label:string;
  type?: "text"|"number"|"date"|"datetime-local"|"email";
  required?:boolean;
};

type Row = Record<string,unknown>;

export function ERPDataWorkspace({title,resource,fields,description}:{title:string;resource:string;fields:WorkspaceField[];description:string}) {
  const {t,formatNumber,formatDate}=useI18n();
  const readOnly =
    process.env.NEXT_PUBLIC_DEMO_MODE==="true" ||
    (!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const [rows,setRows]=useState<Row[]>([]);
  const [page,setPage]=useState(1);
  const [total,setTotal]=useState(0);
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [editing,setEditing]=useState<Row|null>(null);
  const [form,setForm]=useState<Row>({});
  const pageSize=20;

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try {
      const params=new URLSearchParams({page:String(page),pageSize:String(pageSize)});
      if(search) params.set("search",search);
      const response=await fetch(`/api/erp/${resource}?${params}`);
      const body=await response.json();
      if(!response.ok) throw new Error(body.error||"Unable to load records");
      setRows(body.data??[]);setTotal(body.total??0);
    } catch(caught) {setError(caught instanceof Error?caught.message:"Unable to load records");}
    finally {setLoading(false);}
  },[page,resource,search]);

  useEffect(()=>{
    void (async()=>{
      setLoading(true);
      setError("");
      try {
        const params=new URLSearchParams({page:String(page),pageSize:String(pageSize)});
        if(search) params.set("search",search);
        const response=await fetch(`/api/erp/${resource}?${params}`);
        const body=await response.json();
        if(!response.ok) throw new Error(body.error||"Unable to load records");
        setRows(body.data??[]);
        setTotal(body.total??0);
      } catch(caught) {
        setError(caught instanceof Error?caught.message:"Unable to load records");
      } finally {
        setLoading(false);
      }
    })();
  },[page,resource,search]);

  function openCreate() {setEditing(null);setForm(Object.fromEntries(fields.map(field=>[field.name,""])));}
  function openEdit(row:Row) {setEditing(row);setForm({...row});}
  async function saveRecord(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const payload:Record<string,unknown> = {...form};
    fields.forEach(field=>{
      if(field.type==="number" && payload[field.name]!=="" && payload[field.name]!=null) payload[field.name]=Number(payload[field.name]);
    });
    const id=editing?.id;
    try {
      const response=await fetch(id?`/api/erp/${resource}/${String(id)}`:`/api/erp/${resource}`,{
        method:id?"PATCH":"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(payload),
      });
      const body=await response.json();
      if(!response.ok) throw new Error(body.error||"Unable to save");
      setEditing(null);
      setForm({});
      await load();
    } catch(caught){setError(caught instanceof Error?caught.message:"Unable to save");}
  }
  async function archive(row:Row) {
    if(!window.confirm("Archive this record?")) return;
    const response=await fetch(`/api/erp/${resource}/${String(row.id)}`,{method:"DELETE"});
    const body=await response.json();
    if(!response.ok) setError(body.error||"Unable to archive");
    else await load();
  }

  function exportCsv() {
    const keys=visibleFields.map(field=>field.name);
    const escape=(value:unknown)=>`"${String(value??"").replaceAll('"','""')}"`;
    const csv=[keys.join(","),...rows.map(row=>keys.map(key=>escape(row[key])).join(","))].join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download=`${resource}.csv`;anchor.click();URL.revokeObjectURL(url);
  }
  const visibleFields=(fields.length?fields.slice(0,4):Object.keys(rows[0]??{}).slice(0,6).map(name=>({name,label:name.replaceAll("_"," "),type:"text" as const})) );
  function displayValue(field:WorkspaceField,row:Row){
    const value=row[field.name];
    if(value===null||value===undefined||value==="") return "—";
    if(field.type==="number"&&typeof value==="string"&&!Number.isNaN(Number(value))) return formatNumber(Number(value));
    if(field.type==="date"&&typeof value==="string") return formatDate(value);
    if(field.type==="datetime-local"&&typeof value==="string") return formatDate(value);
    return String(value);
  }
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-bold">{["customers","mills","suppliers","grades","inventory","procurement","bookings","accounting","dispatch","brokers","transporters","vehicles","rates","quotations","expenses","godowns","stock_transfers","mill_products","customer_enquiries","delivery_orders"].includes(resource)?t(resource==="mill_products"?"mills":resource==="customer_enquiries"?"customers":resource==="stock_transfers"?"stockTransfers":resource==="delivery_orders"?"delivery":resource==="godowns"?"godowns":resource==="rates"?"dailyRates":resource):title}</h1><p className="mt-2 text-sm text-[#718078]">{description}</p></div>
      <div className="flex gap-2">
        {rows.length>0&&<button onClick={exportCsv} className="flex items-center gap-2 rounded-lg border border-[#d5ded5] bg-white px-4 py-3 text-sm font-bold"><Download size={17}/> {t("exportCsv")}</button>}
        {!readOnly&&fields.length>0&&<button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-[#16462d] px-4 py-3 text-sm font-bold text-white"><Plus size={17}/> {t("addNew")}</button>}
      </div>
    </div>
    <div className="mt-6 flex gap-2">
      <label className="relative flex-1"><Search className="absolute left-3 top-3 text-[#718078]" size={17}/><input value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}} placeholder={t("searchPlaceholder")} className="w-full rounded-lg border border-[#d5ded5] bg-white py-2.5 pl-10 pr-3 text-sm"/></label>
      <button onClick={load} className="grid w-10 place-items-center rounded-lg border border-[#d5ded5] bg-white" aria-label={t("refresh")}><RefreshCw size={17}/></button>
    </div>
    {!readOnly&&(editing!==null || Object.keys(form).length>0) && <form onSubmit={saveRecord} className="mt-4 rounded-xl border border-[#dfe7dd] bg-white p-5">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{editing?t("editRecord"):t("createRecord")}</h2><button type="button" onClick={()=>{setEditing(null);setForm({});}} aria-label={t("close")}><X size={18}/></button></div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {fields.map(field=><label key={field.name} className="text-sm font-semibold">{field.label}<input type={field.type??"text"} required={field.required} value={String(form[field.name]??"")} onChange={event=>setForm({...form,[field.name]:event.target.value})} className="mt-2 w-full rounded-lg border border-[#d5ded5] px-3 py-2.5 font-normal"/></label>)}
      </div>
      <button className="mt-5 rounded-lg bg-[#26734b] px-5 py-2.5 text-sm font-bold text-white">{t("saveRecord")}</button>
    </form>}
    {error && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <div className="mt-4 overflow-x-auto rounded-xl border border-[#dde6dc] bg-white">
      {loading?<div className="flex items-center justify-center gap-2 p-12 text-sm text-[#718078]"><LoaderCircle className="animate-spin" size={18}/> {t("loading")}</div>:rows.length===0?<div className="p-12 text-center text-sm text-[#718078]">{t("noRecords")}</div>:<table className="w-full text-left text-sm">
        <thead className="border-b border-[#e4ebe3] bg-[#f8faf7] text-xs uppercase text-[#718078]">
          <tr>{visibleFields.map(field=><th key={field.name} className="px-4 py-3">{field.label}</th>)}{!readOnly&&fields.length>0&&<th className="px-4 py-3">Actions</th>}</tr>
        </thead>
        <tbody>{rows.map(row=><tr key={String(row.id)} className="border-b border-[#eef2ed] last:border-0">
          {visibleFields.map(field=><td key={field.name} className="px-4 py-3">{displayValue(field,row)}</td>)}
          {!readOnly&&fields.length>0&&<td className="px-4 py-3"><div className="flex gap-2"><button onClick={()=>openEdit(row)} aria-label="Edit" className="rounded-md border p-2"><Edit3 size={15}/></button>{Object.prototype.hasOwnProperty.call(row,"active")&&<button onClick={()=>archive(row)} aria-label="Archive" className="rounded-md border p-2"><Archive size={15}/></button>}</div></td>}
        </tr>)}</tbody>
      </table>}
    </div>
    <div className="mt-4 flex items-center justify-between text-sm"><span className="text-[#718078]">{total} records</span><div className="flex gap-2"><button disabled={page===1} onClick={()=>setPage(page-1)} className="grid h-9 w-9 place-items-center rounded-lg border disabled:opacity-40"><ChevronLeft size={16}/></button><span className="grid h-9 min-w-9 place-items-center rounded-lg border">Page {page}</span><button disabled={page*pageSize>=total} onClick={()=>setPage(page+1)} className="grid h-9 w-9 place-items-center rounded-lg border disabled:opacity-40"><ChevronRight size={16}/></button></div></div>
  </div>;
}
