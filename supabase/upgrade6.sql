-- Run AFTER upgrade5.sql. Partner banners that you manage in /admin.
create table ads (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, link_url text not null,
  label text not null default 'Sponsored',
  active boolean not null default true,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);
alter table ads enable row level security; -- no policies: only the server (service role) can read or write
