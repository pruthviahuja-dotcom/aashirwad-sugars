import { describe, expect, it } from "vitest";
import { AdapterNotificationService } from "../../src/lib/integrations";
import { gstAmount,weighbridgeNet,availableStock,creditExposure,allocationRemaining,journalBalanced,dispatchReconciliation,cancellationRelease } from "../../src/lib/business";

describe("notification adapter", () => {
  it("does not send WhatsApp without credentials", async () => {
    delete process.env.WHATSAPP_API_URL;
    delete process.env.WHATSAPP_API_TOKEN;
    const service = new AdapterNotificationService();
    const result = await service.send("whatsapp", "+910000000000", "Test", "Test body");
    expect(result.sent).toBe(false);
    expect(result.reason).toContain("credentials");
  });

  describe("ERP calculations",()=>{
    it("calculates GST accurately",()=>{
      expect(gstAmount(1000,5)).toBe(50);
    });
    it("calculates net weighbridge quantity",()=>{
      expect(weighbridgeNet(100,28)).toBe(72);
    });
    it("never exposes negative available stock",()=>{
      expect(availableStock(100,30,20,10,50)).toBe(0);
    });
    it("checks credit exposure",()=>{
      expect(creditExposure(800,300,1000)).toEqual({exposure:1100,withinLimit:false});
    });
    it("returns remaining payment allocation",()=>{
      expect(allocationRemaining(1000,650)).toBe(350);
    });
    it("accepts balanced journals only",()=>{
      expect(journalBalanced([{debit:100,credit:0},{debit:0,credit:100}]).balanced).toBe(true);
    });
    it("detects unbalanced journals",()=>{
      expect(journalBalanced([{debit:100,credit:0},{debit:0,credit:90}]).balanced).toBe(false);
    });
    it("reconciles shortage and excess lifting",()=>{
      expect(dispatchReconciliation(100,92)).toEqual({shortage:8,excess:0});
      expect(dispatchReconciliation(100,105)).toEqual({shortage:0,excess:5});
    });
    it("does not release reservation below zero",()=>{
      expect(cancellationRelease(20,30)).toBe(0);
    });
  });

  it("does not send email without SMTP credentials", async () => {
    delete process.env.SMTP_HOST;
    const service = new AdapterNotificationService();
    const result = await service.send("email", "test@example.com", "Test", "Test body");
    expect(result.sent).toBe(false);
  });
});
