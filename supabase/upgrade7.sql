-- Run AFTER upgrade6.sql. Saved message templates and the auto-reply email.
create table message_templates (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name text not null,
  channel text not null default 'whatsapp' check (channel in ('email', 'whatsapp')),
  subject text, body text not null,
  created_at timestamptz not null default now()
);
create index on message_templates (business_id);
alter table message_templates enable row level security;
create policy "tpl read" on message_templates for select using (business_id = current_business_id());
create policy "tpl insert" on message_templates for insert with check (business_id = current_business_id() and business_can_write(business_id));
create policy "tpl update" on message_templates for update using (business_id = current_business_id() and business_can_write(business_id));
create policy "tpl delete" on message_templates for delete using (business_id = current_business_id() and business_can_write(business_id));
alter table businesses add column autoreply_on boolean not null default false, add column autoreply_subject text, add column autoreply_body text;
