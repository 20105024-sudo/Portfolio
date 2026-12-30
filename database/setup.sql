-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
-- Visitors can only call the four functions at the end. They can never read, change or delete a table.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create table if not exists public.cv_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 200),
  organisation text check (char_length(organisation) <= 150),
  phone text check (char_length(phone) <= 40),
  purpose text not null check (char_length(purpose) between 1 and 60)
);
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 200),
  organisation text check (char_length(organisation) <= 150),
  phone text check (char_length(phone) <= 40),
  topic text not null check (char_length(topic) between 1 and 60),
  message text not null check (char_length(message) between 5 and 4000),
  done boolean not null default false
);
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  approved boolean not null default false,
  name text not null check (char_length(name) between 2 and 100),
  role text check (char_length(role) <= 120),
  body text not null check (char_length(body) between 3 and 1500),
  email text not null check (char_length(email) <= 200)
);
create table if not exists private.cv_file (
  only_one boolean primary key default true check (only_one),
  filename text not null, content text not null
);
create table if not exists private.hits (at timestamptz not null default now(), who text not null, kind text not null);
create index if not exists hits_at on private.hits (at);
create table if not exists private.salt (only_one boolean primary key default true check (only_one), value text not null);
insert into private.salt (value) values (encode(extensions.gen_random_bytes(32), 'hex')) on conflict do nothing;

-- Row level security with no policies: nobody gets in through the public API.
alter table public.cv_requests enable row level security;
alter table public.requests enable row level security;
alter table public.comments enable row level security;
alter table private.cv_file enable row level security;
alter table private.hits enable row level security;
alter table private.salt enable row level security;
revoke all on public.cv_requests, public.requests, public.comments from anon, authenticated;
revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

-- Shared checks: a hidden field that only bots fill in, a plausible email, and limits per visitor and in total.
create or replace function private.guard(p_kind text, p_email text, p_trap text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ip text; v_who text;
begin
  if coalesce(p_trap, '') <> '' then raise exception 'This could not be sent.' using errcode = 'P0001'; end if;
  if p_email is null or char_length(p_email) > 200 or p_email !~ '^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]{2,}$' then
    raise exception 'Please check your email address.' using errcode = 'P0001';
  end if;
  -- cf-connecting-ip is set by Supabase's own front door, so a visitor cannot fake it.
  v_ip := split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', 'unknown'), ',', 1);
  select encode(extensions.digest(value || trim(v_ip), 'sha256'), 'hex') into v_who from private.salt;
  perform pg_advisory_xact_lock(hashtext('site_guard'));
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits where who = v_who and at > now() - interval '1 hour') >= 8
     or (select count(*) from private.hits where at > now() - interval '1 day') >= 400 then
    raise exception 'Too many messages just now. Please try again later.' using errcode = 'P0001';
  end if;
  insert into private.hits (who, kind) values (v_who, p_kind);
end $$;
revoke all on function private.guard(text, text, text) from public, anon, authenticated;

create or replace function public.request_cv(p_name text, p_email text, p_organisation text default null, p_phone text default null, p_purpose text default null, p_website text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare v_file json;
begin
  perform private.guard('cv', p_email, p_website);
  select json_build_object('filename', filename, 'content', content) into v_file from private.cv_file;
  if v_file is null then raise exception 'The CV is not available right now.' using errcode = 'P0001'; end if;
  insert into public.cv_requests (name, email, organisation, phone, purpose)
  values (trim(p_name), trim(p_email), nullif(trim(p_organisation), ''), nullif(trim(p_phone), ''), trim(p_purpose));
  return v_file;
end $$;

create or replace function public.send_request(p_name text, p_email text, p_organisation text default null, p_phone text default null, p_topic text default null, p_message text default null, p_website text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform private.guard('request', p_email, p_website);
  insert into public.requests (name, email, organisation, phone, topic, message)
  values (trim(p_name), trim(p_email), nullif(trim(p_organisation), ''), nullif(trim(p_phone), ''), trim(p_topic), trim(p_message));
  return true;
end $$;

create or replace function public.add_comment(p_name text, p_email text, p_role text default null, p_body text default null, p_website text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform private.guard('comment', p_email, p_website);
  insert into public.comments (name, email, role, body) values (trim(p_name), trim(p_email), nullif(trim(p_role), ''), trim(p_body));
  return true;
end $$;

create or replace function public.list_comments() returns table (name text, role text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.name, c.role, c.body, c.created_at from public.comments c where c.approved order by c.created_at desc limit 100
$$;

revoke all on function public.request_cv(text, text, text, text, text, text), public.send_request(text, text, text, text, text, text, text), public.add_comment(text, text, text, text, text), public.list_comments() from public;
grant usage on schema public to anon;
grant execute on function public.request_cv(text, text, text, text, text, text), public.send_request(text, text, text, text, text, text, text), public.add_comment(text, text, text, text, text), public.list_comments() to anon, authenticated;
