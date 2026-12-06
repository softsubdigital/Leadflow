-- Run AFTER upgrade8.sql. Festive seasons you control from /admin/seasons, plus a per-business choice.
create table seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null, greeting text not null,
  effect text not null default 'snow' check (effect in ('snow', 'confetti', 'emoji', 'lights', 'sparkle', 'none')),
  emoji text default '🎄', color text default '#c0392b',
  start_date date not null, end_date date not null,
  show_login boolean not null default true, show_dashboard boolean not null default true,
  active boolean not null default true, created_at timestamptz not null default now()
);
alter table seasons enable row level security; -- no policies: only the server can read or write
alter table businesses add column if not exists festive jsonb;
insert into seasons (name, greeting, effect, emoji, color, start_date, end_date) values
 ('Christmas 2026', 'Merry Christmas from all of us at LeadFlow!', 'snow', '🎄', '#c0392b', '2026-12-01', '2026-12-27'),
 ('New Year 2027', 'Happy New Year! Wishing you more enquiries and more sales.', 'confetti', '🎉', '#b8860b', '2026-12-28', '2027-01-05');
