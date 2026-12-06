-- Run AFTER upgrade3.sql. Invoices, staff assignment + activity log, file attachments, alerts.
alter table businesses add column bank_name text, add column account_number text, add column account_name text;
alter table leads add column assigned_to uuid references profiles(id) on delete set null,
  add column first_contacted_at timestamptz, add column last_contacted_at timestamptz, add column alert_sent boolean not null default false;

create table lead_activities (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  lead_id uuid not null references leads on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  kind text not null, note text, created_at timestamptz not null default now()
);
create index on lead_activities (lead_id, created_at desc);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  public_id uuid not null unique default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  lead_id uuid references leads on delete set null,
  number int not null, client_name text not null, client_phone text, client_email text,
  items jsonb not null default '[]'::jsonb, total numeric not null default 0, notes text, due_date date,
  status text not null default 'sent' check (status in ('sent','paid','void')),
  created_at timestamptz not null default now(), paid_at timestamptz,
  unique (business_id, number)
);

alter table lead_activities enable row level security;
alter table invoices enable row level security;
create policy "acts read" on lead_activities for select using (business_id = current_business_id());
create policy "acts insert" on lead_activities for insert with check (business_id = current_business_id() and business_can_write(business_id));
create policy "inv read" on invoices for select using (business_id = current_business_id());
create policy "inv insert" on invoices for insert with check (business_id = current_business_id() and business_can_write(business_id));
create policy "inv update" on invoices for update using (business_id = current_business_id() and business_can_write(business_id));

-- Private bucket for uploaded CVs, passports and other attachments (never public)
insert into storage.buckets (id, name, public) values ('attachments', 'attachments', false) on conflict (id) do nothing;

-- Staff get a readable name (email prefix) so they can be picked in the "Assign to" list
update profiles p set full_name = split_part(u.email, '@', 1) from auth.users u where u.id = p.id and (p.full_name is null or p.full_name = '');
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare bid uuid; bname text; base text;
begin
  if new.invited_at is not null then
    select business_id into bid from invitations where lower(email) = lower(new.email) order by created_at desc limit 1;
    if bid is not null then
      insert into profiles (id, business_id, role, full_name) values (new.id, bid, 'staff', coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)));
      delete from invitations where lower(email) = lower(new.email);
      return new;
    end if;
  end if;
  bname := coalesce(nullif(new.raw_user_meta_data->>'business_name', ''), 'My Business');
  base := trim(both '-' from regexp_replace(lower(bname), '[^a-z0-9]+', '-', 'g'));
  if base = '' then base := 'business'; end if;
  insert into businesses (name, slug) values (bname, base || '-' || substr(gen_random_uuid()::text, 1, 6)) returning id into bid;
  insert into profiles (id, business_id, role, full_name) values (new.id, bid, 'owner', new.raw_user_meta_data->>'full_name');
  return new;
end $$;
