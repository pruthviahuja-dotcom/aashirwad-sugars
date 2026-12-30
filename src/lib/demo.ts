export const demoMode =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  (!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const demoCustomers = [
  { id:"demo-customer-001",code:"DEM-CUS-001",name:"Fictional Agro Traders",phone:"9000000001",email:"demo.customer@example.test",gstin:"TESTGSTIN001",credit_limit:"500000",credit_days:"30",active:true },
  { id:"demo-customer-002",code:"DEM-CUS-002",name:"Sample Grain Markets",phone:"9000000002",email:"demo.market@example.test",gstin:"TESTGSTIN002",credit_limit:"350000",credit_days:"15",active:true },
];

export const demoMills = [
  { id:"demo-mill-001",code:"DEM-MILL-001",name:"Fictional Greenfield Mill",location:"Demo District, Maharashtra",state:"Maharashtra",gstin:"TESTMILLGST001",active:true },
  { id:"demo-mill-002",code:"DEM-MILL-002",name:"Sample Sunrise Mill",location:"Example Nagar, Karnataka",state:"Karnataka",gstin:"TESTMILLGST002",active:true },
];

export const demoSuppliers = [
  { id:"demo-supplier-001",code:"DEM-SUP-001",name:"Fictional Cane Supply Co.",phone:"9000000011",gstin:"TESTSUPGST001",address:"Demo Supply Road",active:true },
];

export const demoGrades = [
  { id:"demo-grade-001",code:"S30",name:"S30 Sample Grade",active:true },
  { id:"demo-grade-002",code:"S1",name:"S1 Sample Grade",active:true },
  { id:"demo-grade-003",code:"M30",name:"M30 Sample Grade",active:true },
];

export const demoRates = [
  { id:"demo-rate-001",mill_id:"demo-mill-001",grade_id:"demo-grade-001",mills:{name:"Fictional Greenfield Mill",location:"Demo District"},grades:{code:"S30",name:"S30"},rate_date:"2026-12-30",price_per_quintal:"3480",gst_percent:"5",min_booking_qty:"100",available_qty:"1200",approved:true },
  { id:"demo-rate-002",mill_id:"demo-mill-002",grade_id:"demo-grade-002",mills:{name:"Sample Sunrise Mill",location:"Example Nagar"},grades:{code:"S1",name:"S1"},rate_date:"2026-12-30",price_per_quintal:"3515",gst_percent:"5",min_booking_qty:"50",available_qty:"850",approved:true },
];

export const demoStock = [
  { id:"demo-stock-001",location_id:"demo-godown-001",grade_id:"demo-grade-001",physical_qty:"2400",reserved_qty:"150",allocated_qty:"100",do_qty:"75",dispatched_qty:"25",available_qty:"2050" },
];

export const demoBookings = [
  { id:"demo-booking-001",booking_no:"DEM-BKG-001",customer_id:"demo-customer-001",mill_id:"demo-mill-001",grade_id:"demo-grade-001",quantity:"250",price_per_quintal:"3480",amount:"870000",gst_amount:"43500",status:"approved",payment_status:"partial" },
];

export const demoRecordSets:Record<string,unknown[]> = {
  customers:demoCustomers,mills:demoMills,suppliers:demoSuppliers,grades:demoGrades,
  mill_products:[{id:"demo-product-001",mill_id:"demo-mill-001",grade_id:"demo-grade-001",product_code:"DEM-S30",purchase_rate:"3400",selling_rate:"3480",active:true}],
  locations:[{id:"demo-godown-001",name:"Fictional Central Godown",code:"DEM-GDW-001",location_type:"godown",address:"Example Warehouse Road",active:true}],
  stock:demoStock,rates:demoRates,bookings:demoBookings,
  gst_invoices:[{id:"demo-gst-001",invoice_no:"DEM-GST-001",customer_id:"demo-customer-001",taxable_amount:"870000",cgst_amount:"21750",sgst_amount:"21750",igst_amount:"0",total_amount:"913500",status:"issued"}],
  payments:[{id:"demo-payment-001",receipt_no:"DEM-RCP-001",customer_id:"demo-customer-001",amount:"435000",payment_mode:"bank",status:"issued"}],
  purchase_orders:[{id:"demo-po-001",po_no:"DEM-PO-001",supplier_id:"demo-supplier-001",mill_id:"demo-mill-001",status:"approved",approval_status:"approved",total_amount:"680000"}],
  purchase_quotations:[{id:"demo-pq-001",quotation_no:"DEM-PQ-001",supplier_id:"demo-supplier-001",grade_id:"demo-grade-001",quantity:"200",rate:"3400",status:"accepted"}],
  customer_enquiries:[{id:"demo-enquiry-001",enquiry_no:"DEM-ENQ-001",customer_id:"demo-customer-001",grade_id:"demo-grade-001",quantity:"250",contact_name:"Demo Customer",contact_phone:"9000000001",status:"quoted"}],
  quotations:[{id:"demo-quotation-001",quotation_no:"DEM-QT-001",customer_id:"demo-customer-001",mill_id:"demo-mill-001",grade_id:"demo-grade-001",quantity:"250",price_per_quintal:"3480",status:"confirmed"}],
  delivery_orders:[{id:"demo-do-001",do_no:"DEM-DO-001",booking_id:"demo-booking-001",mill_id:"demo-mill-001",quantity:"250",status:"issued"}],
  dispatches:[{id:"demo-dispatch-001",dispatch_no:"DEM-DSP-001",booking_id:"demo-booking-001",arranged_by:"company",gross_weight:"32500",tare_weight:"12100",net_weight:"20400",actual_quantity:"250",status:"dispatched"}],
  transporters:[{id:"demo-transporter-001",name:"Fictional Reliable Transport",phone:"9000000021",gstin:"TESTTRGST001",active:true}],
  vehicles:[{id:"demo-vehicle-001",vehicle_no:"DEM-12-AA-0001",transporter_id:"demo-transporter-001",driver_name:"Demo Driver",driver_phone:"9000000022",active:true}],
  brokers:[{id:"demo-broker-001",name:"Sample Trade Agent",code:"DEM-BRK-001",phone:"9000000031",commission_percent:"1.0",active:true}],
  expenses:[{id:"demo-expense-001",expense_no:"DEM-EXP-001",expense_date:"2026-12-30",category:"Example freight",amount:"12500",description:"Fictional transport expense",status:"issued"}],
  stock_transfers:[{id:"demo-transfer-001",transfer_no:"DEM-TRF-001",from_location_id:"demo-mill-001",to_location_id:"demo-godown-001",grade_id:"demo-grade-001",quantity:"500",status:"completed"}],
  daily_sales_report:[{sale_date:"2026-12-30",booking_count:4,taxable_sales:"2600000",gst_amount:"130000"}],
  purchase_report:[{invoice_date:"2026-12-30",supplier_name:"Fictional Cane Supply Co.",purchase_amount:"680000",gst_amount:"34000"}],
  dispatch_report:[{dispatch_no:"DEM-DSP-001",customer_name:"Fictional Agro Traders",grade_code:"S30",mill_name:"Fictional Greenfield Mill",status:"dispatched",actual_quantity:"250"}],
  gst_report:[{invoice_date:"2026-12-30",taxable_amount:"2600000",cgst:"65000",sgst:"65000",igst:"0",total:"2730000"}],
  broker_commission_report:[{broker_id:"demo-broker-001",broker_name:"Sample Trade Agent",booking_count:2,total_commission:"26000",paid_commission:"10000",unpaid_commission:"16000"}],
  customer_outstanding:[{id:"demo-customer-001",code:"DEM-CUS-001",name:"Fictional Agro Traders",credit_limit:"500000",outstanding:"185000"}],
  trial_balance:[{code:"1300",name:"Accounts Receivable",account_type:"asset",debit:"185000",credit:"0",balance:"185000"}],
  profit_and_loss:[{income:"2600000",expense:"1740000",net_profit:"860000"}],
  balance_sheet:[{account_type:"asset",code:"1300",name:"Accounts Receivable",balance:"185000"}],
  customer_ledger:[{customer_id:"demo-customer-001",name:"Fictional Agro Traders",entry_date:"2026-12-30",entry_type:"Sample Booking",reference:"DEM-BKG-001",debit:"913500",credit:"0"}],
  supplier_ledger:[{supplier_id:"demo-supplier-001",name:"Fictional Cane Supply Co.",entry_date:"2026-12-30",entry_type:"Sample Purchase",reference:"DEM-PO-001",debit:"0",credit:"714000"}],
  mill_stock_report:[{mill_id:"demo-mill-001",mill_name:"Fictional Greenfield Mill",grade_code:"S30",physical_qty:"2200",available_qty:"2050"}],
  godown_stock_report:[{location_id:"demo-godown-001",godown_name:"Fictional Central Godown",grade_code:"S30",physical_qty:"2400",available_qty:"2050"}],
};
