-- Development/test data only. Do not execute against production.
insert into public.suppliers(code,name,phone,gstin,address,active)
values('TEST-SUP-001','Test Supplier','9000000001','TESTGSTIN001','Test Address',true)
on conflict(code) do update set name=excluded.name,active=true;

insert into public.mills(code,name,location,state,gstin,supplier_id,active)
select 'TEST-MILL-001','Test Sugar Mill','Test Location','Maharashtra','TESTGSTIN002',s.id,true
from public.suppliers s where s.code='TEST-SUP-001'
on conflict(code) do update set name=excluded.name,active=true;

insert into public.locations(code,name,location_type,mill_id,address,active)
select 'TEST-GODOWN-001','Test Godown','godown',null,'Test Godown Address',true
where not exists(select 1 from public.locations where code='TEST-GODOWN-001');

insert into public.locations(code,name,location_type,mill_id,address,active)
select 'TEST-MILL-STOCK-001','Test Mill Stock','mill',m.id,'Test Mill Location',true
from public.mills m where m.code='TEST-MILL-001'
on conflict(code) do nothing;

insert into public.rates(mill_id,grade_id,rate_date,price_per_quintal,gst_percent,min_booking_qty,available_qty,payment_deadline,lifting_deadline,approved)
select m.id,g.id,current_date,3500,5,100,1000,current_timestamp+interval '2 days',current_timestamp+interval '10 days',true
from public.mills m cross join public.grades g
where m.code='TEST-MILL-001' and g.code='S30'
on conflict(mill_id,grade_id,rate_date) do update
set price_per_quintal=excluded.price_per_quintal,gst_percent=excluded.gst_percent,
min_booking_qty=excluded.min_booking_qty,available_qty=excluded.available_qty,approved=true;
