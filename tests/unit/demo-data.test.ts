import { describe,expect,it } from "vitest";
import { demoCustomers,demoMills,demoRates,demoRecordSets } from "../../src/lib/demo";

describe("fictional demo data",()=>{
  it("uses visibly fictional customer records",()=>{
    expect(demoCustomers.every(customer=>customer.name.includes("Fictional")||customer.name.includes("Sample"))).toBe(true);
  });
  it("uses fictional mill records",()=>{
    expect(demoMills.every(mill=>mill.name.includes("Fictional")||mill.name.includes("Sample"))).toBe(true);
  });
  it("provides approved demonstration rates",()=>{
    expect(demoRates.length).toBeGreaterThan(0);
    expect(demoRates.every(rate=>rate.approved)).toBe(true);
  });
  it("contains core ERP demonstration datasets",()=>{
    for(const resource of ["customers","mills","suppliers","grades","stock","bookings","purchase_orders","delivery_orders","dispatches"]){
      expect(demoRecordSets[resource]?.length).toBeGreaterThan(0);
    }
  });
});
