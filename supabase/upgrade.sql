-- Run AFTER schema.sql (safe for fresh projects and ones that already ran schema.sql).

-- 1. Platform settings (super admin edits these in /admin)
create table platform_settings (key text primary key, value text not null);
insert into platform_settings (key, value) values ('trial_lead_limit', '10');
alter table platform_settings enable row level security; -- no policies: server (service role) only

create or replace function public.trial_lead_limit() returns int
language sql stable security definer set search_path = public as
$$ select coalesce((select nullif(value, '')::int from platform_settings where key = 'trial_lead_limit'), 0) $$;
grant execute on function public.trial_lead_limit() to authenticated;

-- 2. Counters and renewal flags on businesses
alter table businesses add column leads_created int not null default 0;
alter table businesses add column auto_renew boolean not null default true;
alter table businesses add column reminder_key text;
update businesses set leads_created = (select count(*) from leads where leads.business_id = businesses.id);

-- 3. Card-on-file for auto-renewal (never readable from the browser)
create table billing_secrets (business_id uuid primary key references businesses on delete cascade, auth_code text not null, auth_email text not null);
alter table billing_secrets enable row level security;

-- 4. Trial lead limit: counts every lead ever created, so deleting leads does not reset it
create or replace function public.enforce_trial_lead_limit() returns trigger
language plpgsql security definer set search_path = public as
$$
declare b businesses; lim int;
begin
  select * into b from businesses where id = new.business_id for update;
  if b.subscription_status = 'trialing' then
    lim := trial_lead_limit();
    if lim > 0 and b.leads_created >= lim then raise exception 'TRIAL_LEAD_LIMIT'; end if;
  end if;
  update businesses set leads_created = leads_created + 1 where id = new.business_id;
  return new;
end $$;
create trigger leads_trial_limit before insert on leads for each row execute function public.enforce_trial_lead_limit();

-- 5. Staff invitations
create table invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  email text not null, created_at timestamptz not null default now()
);
alter table invitations enable row level security; -- server only
create policy "team read" on profiles for select using (business_id = current_business_id());

-- Invited users join the inviting business as staff; everyone else gets a new workspace + trial
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare bid uuid; bname text; base text;
begin
  if new.invited_at is not null then
    select business_id into bid from invitations where lower(email) = lower(new.email) order by created_at desc limit 1;
    if bid is not null then
      insert into profiles (id, business_id, role, full_name) values (new.id, bid, 'staff', new.raw_user_meta_data->>'full_name');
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
