-- LeadFlow: run this whole file once in Supabase > SQL Editor (fresh project).
create extension if not exists pgcrypto;

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  status text not null default 'active' check (status in ('active','suspended')),
  plan text not null default 'trial',
  subscription_status text not null default 'trialing' check (subscription_status in ('trialing','active','expired')),
  trial_ends_at timestamptz not null default (now() + interval '30 days'),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  business_id uuid references businesses on delete cascade,
  role text not null default 'owner' check (role in ('super_admin','owner','staff')),
  full_name text,
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name text not null, email text, phone text, company text, notes text,
  created_at timestamptz not null default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  customer_id uuid references customers on delete set null,
  name text not null, email text, phone text, message text,
  source text not null default 'manual',
  status text not null default 'new' check (status in ('new','contacted','qualified','won','lost')),
  value numeric not null default 0,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  reference text unique not null,
  amount_kobo bigint not null,
  plan text not null,
  paid_at timestamptz not null default now()
);

create index on customers (business_id);
create index on leads (business_id, status);
create index on payments (business_id);

-- Helpers (security definer so RLS policies can call them safely)
create or replace function public.current_business_id() returns uuid
language sql stable security definer set search_path = public as
$$ select business_id from profiles where id = auth.uid() $$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'super_admin') $$;

create or replace function public.business_can_write(bid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
  select 1 from businesses b where b.id = bid and b.status = 'active' and (
    (b.subscription_status = 'trialing' and b.trial_ends_at > now()) or
    (b.subscription_status = 'active' and b.current_period_end > now()))) $$;

-- On sign-up: create the business workspace + owner profile (30-day trial starts automatically)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare bid uuid; bname text; base text;
begin
  bname := coalesce(nullif(new.raw_user_meta_data->>'business_name',''), 'My Business');
  base := trim(both '-' from regexp_replace(lower(bname), '[^a-z0-9]+', '-', 'g'));
  if base = '' then base := 'business'; end if;
  insert into businesses (name, slug) values (bname, base || '-' || substr(gen_random_uuid()::text, 1, 6)) returning id into bid;
  insert into profiles (id, business_id, role, full_name) values (new.id, bid, 'owner', new.raw_user_meta_data->>'full_name');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security
alter table businesses enable row level security;
alter table profiles   enable row level security;
alter table customers  enable row level security;
alter table leads      enable row level security;
alter table payments   enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid() or is_super_admin());
create policy "own business" on businesses for select using (id = current_business_id() or is_super_admin());
create policy "own payments" on payments for select using (business_id = current_business_id() or is_super_admin());

create policy "customers read"   on customers for select using (business_id = current_business_id());
create policy "customers insert" on customers for insert with check (business_id = current_business_id() and business_can_write(business_id));
create policy "customers update" on customers for update using (business_id = current_business_id() and business_can_write(business_id));
create policy "customers delete" on customers for delete using (business_id = current_business_id() and business_can_write(business_id));

create policy "leads read"   on leads for select using (business_id = current_business_id());
create policy "leads insert" on leads for insert with check (business_id = current_business_id() and business_can_write(business_id));
create policy "leads update" on leads for update using (business_id = current_business_id() and business_can_write(business_id));
create policy "leads delete" on leads for delete using (business_id = current_business_id() and business_can_write(business_id));

-- No client-side writes to businesses, profiles or payments: those happen only on the server (service role).

-- AFTER you register your own account in the app, make it the super admin:
--   update profiles set role = 'super_admin', business_id = null where id = (select id from auth.users where email = 'YOUR-EMAIL');
-- (The workspace created for that account stays in the table; delete it if you like.)
