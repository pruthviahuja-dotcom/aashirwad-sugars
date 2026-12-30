import Link from "next/link";
import { BarChart3, Boxes, IndianRupee, PackageCheck, Settings, ShoppingCart, Truck, Users, Warehouse, ArrowLeftRight, BadgePercent, FileChartColumn } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LanguageSwitcher } from "@/components/language-switcher";

export const instant=false;

export default async function DashboardPage() {
  const supabase=await createClient();
  const isDemo=!supabase;
  let bookingCount=0;
  let outstanding=0;
  let stockQty=0;
  let todaySales=0;
  if(supabase) {
    const [{count:bc},{data:out},{data:stock},{data:sales}]=await Promise.all([
      supabase.from("bookings").select("id",{count:"exact",head:true}).neq("status","cancelled"),
      supabase.from("customer_outstanding").select("outstanding").gt("outstanding",0),
      supabase.from("available_stock").select("available_qty"),
      supabase.from("daily_sales_report").select("taxable_sales,gst_amount").limit(31),
    ]);
    bookingCount=bc??0;
    outstanding=(out??[]).reduce((sum,row)=>sum+Number(row.outstanding??0),0);
    stockQty=(stock??[]).reduce((sum,row)=>sum+Number(row.available_qty??0),0);
    todaySales=(sales??[]).reduce((sum,row)=>sum+Number(row.taxable_sales??0)+Number(row.gst_amount??0),0);
  }
  if(isDemo){bookingCount=4;outstanding=185000;stockQty=2050;todaySales=2730000;}
  const cards = [
    ["Today's sales",todaySales.toLocaleString("en-IN"),"₹"],
    ["Available stock",stockQty.toLocaleString("en-IN"),"Qtl"],
    ["Active bookings",bookingCount.toLocaleString("en-IN"),"Orders"],
    ["Outstanding",outstanding.toLocaleString("en-IN"),"₹"],
  ] as const;
  const modules = [
    [ShoppingCart,"Bookings","Create and approve customer orders","/dashboard/bookings"],
    [Boxes,"Inventory","Stock, reserves and reconciliation","/dashboard/inventory"],
    [Users,"Customers","Profiles, ledger and credit limits","/dashboard/customers"],
    [IndianRupee,"Accounting","Journal, reports and bank reconciliation","/dashboard/accounting"],
    [Truck,"Dispatch","DO, loading and weighbridge","/dashboard/dispatch"],
    [PackageCheck,"Procurement","PO, suppliers and purchase invoices","/dashboard/procurement"],
    [Warehouse,"Godowns","Godown and mill locations","/dashboard/godowns"],
    [ArrowLeftRight,"Stock Transfers","Inter-location stock movements","/dashboard/stock-transfers"],
    [BadgePercent,"Daily Rates","Mill-wise grade rates","/dashboard/rates"],
    [Users,"Brokers","Broker accounts and commissions","/dashboard/brokers"],
    [Truck,"Transporters","Vehicle and transporter management","/dashboard/transporters"],
    [FileChartColumn,"Reports","Sales, purchases, GST and dispatch","/dashboard/sales-report"],
  ] as const;

  return (
    <main className="min-h-screen bg-[#f4f7f3]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 flex-col bg-[#163e2b] p-5 text-white md:flex">
          <Link href="/" className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-[#e4bd65] font-bold text-[#173424]">AS</div><div><p className="font-bold">Aashirwad</p><p className="-mt-1 text-xs text-[#b9cbbf]">Sugars ERP</p></div></Link>
          <nav className="mt-8 space-y-1 text-sm">
            <Link href="/dashboard" className="flex items-center gap-3 rounded-lg bg-white/10 px-3 py-3"><BarChart3 size={18}/> Overview</Link>
            {modules.slice(0,5).map(([Icon,title,,href]) => <Link key={title} href={href} className="flex items-center gap-3 rounded-lg px-3 py-3 text-[#dce8df] hover:bg-white/10"><Icon size={18}/> {title}</Link>)}
          </nav>
          <Link href="/dashboard/accounting" className="mt-auto flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#dce8df]"><Settings size={18}/> Accounting settings</Link>
        </aside>
        <section className="min-w-0 flex-1">
          <header className="flex h-16 items-center justify-between border-b border-[#dde6dc] bg-white px-5 md:px-8">
            <h1 className="font-bold">ERP Overview</h1><div className="flex items-center gap-3"><LanguageSwitcher/><span className={`h-2 w-2 rounded-full ${isDemo?"bg-amber-500":"bg-[#6aa77e]"}`}/><span className="text-xs text-[#718078]">{isDemo?"Demonstration data — read only":"Database connected"}</span></div>
          </header>
          <div className="p-5 md:p-8">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(([title,value,unit]) => <div key={title} className="rounded-xl border border-[#dde6dc] bg-white p-5"><p className="text-sm text-[#718078]">{title}</p><div className="mt-3 flex items-end justify-between"><p className="text-2xl font-bold">{value}</p><span className="rounded-md bg-[#edf5ef] px-2 py-1 text-xs font-bold text-[#26734b]">{unit}</span></div></div>)}
            </div>
            <div className="mt-6 rounded-xl border border-[#dde6dc] bg-white p-5">
              <div className="flex items-center justify-between"><div><h2 className="font-bold">Business modules</h2><p className="mt-1 text-sm text-[#718078]">Operational workspaces</p></div><Link href="/rates" className="text-sm font-bold text-[#26734b]">Public rates</Link></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map(([Icon,title,desc,href]) => <Link href={href} key={title} className="rounded-xl border border-[#e2e8e1] p-4 transition hover:border-[#98b79f] hover:shadow-sm"><Icon className="text-[#26734b]" size={22}/><h3 className="mt-3 font-bold">{title}</h3><p className="mt-1 text-sm text-[#718078]">{desc}</p></Link>)}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
