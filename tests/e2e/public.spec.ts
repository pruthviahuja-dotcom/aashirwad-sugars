import { test, expect } from "@playwright/test";

test("public website and rates route load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Sugar trade")).toBeVisible();
  await page.goto("/rates");
  await expect(page.getByRole("heading", { name: "Today's sugar rates" })).toBeVisible();
});

test("ERP and auth routes load", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "ERP Overview" })).toBeVisible();
  await page.goto("/auth");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("priority operational workspaces load", async ({ page }) => {
  for(const workspace of ["customers","mills","suppliers","inventory","procurement","bookings","dispatch","brokers","sales-report"]) {
    await page.goto(`/dashboard/${workspace}`);
    await expect(page.locator("main")).toBeVisible();
  }
});

test("demo banner and fictional rates are visible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/DEMONSTRATION ENVIRONMENT/)).toBeVisible();
  await page.goto("/rates");
  await expect(page.getByText("Fictional Greenfield Mill")).toBeVisible();
});

test("language selector persists across navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button",{name:"हिं"}).click();
  await expect(page.getByText("चीनी व्यापार, सरल बनाया।")).toBeVisible();
  await page.goto("/rates");
  await expect(page.getByRole("heading",{name:"आज के चीनी भाव"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading",{name:"आज के चीनी भाव"})).toBeVisible();
});

test("desktop, tablet and mobile layouts render", async ({ page }) => {
  for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}]){
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByText(/DEMONSTRATION ENVIRONMENT/)).toBeVisible();
    await expect(page.getByRole("heading",{name:"Sugar trade, simplified."}).or(page.getByRole("heading",{name:/Sugar trade/}))).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByRole("heading",{name:"ERP Overview"})).toBeVisible();
  }
});

test("all available demo workspaces and PDF endpoints respond", async ({ page,request })=>{
  const workspaces=["customers","mills","suppliers","grades","mill-products","godowns","inventory","stock-transfers","rates","procurement","purchase-quotations","enquiries","bookings","quotations","accounting","delivery-orders","dispatch","transporters","vehicles","brokers","expenses","sales-report","purchase-report","dispatch-report","gst-report","broker-report","trial-balance","profit-loss","balance-sheet","customer-ledger","supplier-ledger","mill-stock","godown-stock"];
  for(const workspace of workspaces){
    await page.goto(`/dashboard/${workspace}`);
    await expect(page.locator("main")).toBeVisible();
  }
  for(const endpoint of ["booking/demo-booking-001","purchase_order/demo-po-001","delivery_order/demo-do-001","gst_invoice/demo-gst-001","payment_receipt/demo-payment-001","customer_statement/demo-customer-001","broker_statement/demo-broker-001","dispatch/demo-dispatch-001"]){
    const response=await request.get(`/api/documents/${endpoint}`);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/pdf");
  }
});

test("demo mutations and browser console remain safe", async ({ page,request })=>{
  const consoleErrors:string[]=[];
  page.on("console",message=>{if(message.type()==="error")consoleErrors.push(message.text());});
  await page.goto("/");
  await page.goto("/rates");
  await page.goto("/dashboard/customers");
  await expect(page.getByText("Fictional Agro Traders")).toBeVisible();
  const create=await request.post("/api/erp/customers",{data:{name:"Should Not Persist"}});
  expect(create.status()).toBe(403);
  const workflow=await request.post("/api/workflows/approve_booking",{data:{id:"00000000-0000-0000-0000-000000000000"}});
  expect(workflow.status()).toBe(403);
  expect(consoleErrors.filter(message=>!message.includes("WebSocket"))).toEqual([]);
});
