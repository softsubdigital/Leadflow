-- Run AFTER upgrade2.sql. Per-business branding, dashboard layout and custom forms.
alter table businesses add column brand_color text, add column logo_url text, add column lead_label text, add column customer_label text,
  add column dashboard_layout jsonb, add column std_fields jsonb, add column form_fields jsonb;
alter table leads add column custom jsonb not null default '{}'::jsonb;
insert into storage.buckets (id, name, public) values ('logos', 'logos', true) on conflict (id) do nothing;
