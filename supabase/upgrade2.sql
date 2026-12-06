-- Run AFTER schema.sql and upgrade.sql. Adds fuller business, lead and customer details.
alter table businesses add column phone text, add column whatsapp text, add column email text, add column address text,
  add column industry text, add column services text, add column description text;
alter table leads add column whatsapp text, add column company text, add column location text, add column service text,
  add column contact_method text, add column follow_up_date date,
  add column priority text not null default 'medium' check (priority in ('low','medium','high'));
alter table customers add column whatsapp text, add column address text, add column city text, add column tags text, add column birthday date;
