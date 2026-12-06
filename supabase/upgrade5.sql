-- Run AFTER upgrade4.sql. Lets each business style its public enquiry form.
alter table businesses add column form_style jsonb;
