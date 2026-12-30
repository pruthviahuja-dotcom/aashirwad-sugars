export function gstAmount(taxableAmount:number,gstPercent:number) {
  if(taxableAmount<0||gstPercent<0) throw new Error("Amounts and GST percent must be non-negative");
  return Math.round((taxableAmount*gstPercent/100+Number.EPSILON)*100)/100;
}

export function weighbridgeNet(grossWeight:number,tareWeight:number) {
  if(grossWeight<0||tareWeight<0) throw new Error("Weights must be non-negative");
  if(grossWeight<tareWeight) throw new Error("Gross weight cannot be lower than tare weight");
  return grossWeight-tareWeight;
}

export function availableStock(physical:number,reserved:number,allocated:number,doIssued:number,dispatched:number) {
  if([physical,reserved,allocated,doIssued,dispatched].some(value=>value<0)) throw new Error("Stock quantities must be non-negative");
  const allocatedTotal=reserved+allocated+doIssued+dispatched;
  return Math.max(physical-allocatedTotal,0);
}

export function creditExposure(outstanding:number,newAmount:number,creditLimit:number) {
  if(outstanding<0||newAmount<0||creditLimit<0) throw new Error("Financial values must be non-negative");
  const exposure=outstanding+newAmount;
  return {exposure,withinLimit:creditLimit===0?false:exposure<=creditLimit};
}

export function allocationRemaining(paymentAmount:number,allocatedAmount:number) {
  if(paymentAmount<0||allocatedAmount<0) throw new Error("Amounts must be non-negative");
  return Math.max(paymentAmount-allocatedAmount,0);
}

export function journalBalanced(lines:Array<{debit:number;credit:number}>) {
  const debit=lines.reduce((sum,line)=>sum+line.debit,0);
  const credit=lines.reduce((sum,line)=>sum+line.credit,0);
  return {debit,credit,balanced:debit===credit};
}

export function dispatchReconciliation(bookedQuantity:number,actualQuantity:number) {
  if(bookedQuantity<0||actualQuantity<0) throw new Error("Quantities must be non-negative");
  return {
    shortage:Math.max(bookedQuantity-actualQuantity,0),
    excess:Math.max(actualQuantity-bookedQuantity,0),
  };
}

export function cancellationRelease(reserved:number,releasing:number) {
  if(reserved<0||releasing<0) throw new Error("Reserved quantities must be non-negative");
  return Math.max(reserved-releasing,0);
}
