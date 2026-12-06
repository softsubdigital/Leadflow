-- Run AFTER upgrade7.sql. Fixes the Business & look page: it saves two WhatsApp message columns that were never created.
alter table businesses add column if not exists wa_new text, add column if not exists wa_followup text;
