-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
-- Visitors can only call the public functions. They can never read, change or delete a table. Writing is for the owner account only.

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

-- ---------------------------------------------------------------------------
-- Blog and the private writing page (/write/).
-- First create your own account: Supabase > Authentication > Users > Add user, with "Auto Confirm User" ticked.
-- Only that one account can write. Anyone else who signs in is refused by every function below.
create table if not exists private.owner (
  only_one boolean primary key default true check (only_one),
  user_id uuid not null references auth.users (id) on delete cascade
);
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  title text not null check (char_length(title) between 3 and 160),
  summary text not null default '' check (char_length(summary) <= 320),
  body text not null default '' check (char_length(body) <= 60000),
  tags text[] not null default '{}' check (cardinality(tags) <= 8),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.owner enable row level security;
alter table public.posts enable row level security;
revoke all on private.owner from public, anon, authenticated;
revoke all on public.posts from anon, authenticated;

-- The account becomes the owner only when it is the only account there is.
insert into private.owner (user_id) select (array_agg(id))[1] from auth.users having count(*) = 1 on conflict do nothing;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.owner o where o.user_id = auth.uid())
$$;
create or replace function private.owner_only() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'This account cannot do that.' using errcode = 'P0001'; end if;
end $$;

-- For visitors: published posts only.
create or replace function public.list_posts() returns table (slug text, title text, summary text, tags text[], published_at timestamptz, minutes int)
language sql stable security definer set search_path = '' as $$
  select p.slug, p.title, p.summary, p.tags, p.published_at, greatest(1, round(array_length(regexp_split_to_array(p.body, '\s+'), 1) / 200.0))::int
  from public.posts p where p.published order by p.published_at desc limit 500
$$;
create or replace function public.get_post(p_slug text) returns table (slug text, title text, summary text, tags text[], published_at timestamptz, updated_at timestamptz, body text)
language sql stable security definer set search_path = '' as $$
  select p.slug, p.title, p.summary, p.tags, p.published_at, p.updated_at, p.body from public.posts p where p.published and p.slug = p_slug
$$;

-- For the owner only.
create or replace function public.admin_posts() returns setof public.posts
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.owner_only();
  return query select * from public.posts order by published, updated_at desc;
end $$;
create or replace function public.admin_save_post(p_id bigint, p_slug text, p_title text, p_summary text, p_body text, p_tags text[], p_published boolean) returns public.posts
language plpgsql security definer set search_path = '' as $$
declare v public.posts; v_tags text[];
begin
  perform private.owner_only();
  select coalesce(array_agg(t order by n), '{}') into v_tags from (
    select t, min(n) n from (select left(trim(both '-' from regexp_replace(lower(x), '[^a-z0-9]+', '-', 'g')), 40) t, n from unnest(coalesce(p_tags, '{}')) with ordinality u(x, n)) a where t <> '' group by t) b;
  if p_id is null then
    insert into public.posts (slug, title, summary, body, tags, published, published_at)
    values (trim(p_slug), trim(p_title), trim(coalesce(p_summary, '')), coalesce(p_body, ''), v_tags, p_published, case when p_published then now() end) returning * into v;
  else
    update public.posts set slug = trim(p_slug), title = trim(p_title), summary = trim(coalesce(p_summary, '')), body = coalesce(p_body, ''), tags = v_tags,
      published = p_published, published_at = case when p_published then coalesce(published_at, now()) else published_at end, updated_at = now()
    where id = p_id returning * into v;
    if v.id is null then raise exception 'That post no longer exists.' using errcode = 'P0001'; end if;
  end if;
  return v;
exception
  when unique_violation then raise exception 'Another post already uses this web address. Change it a little.' using errcode = 'P0001';
  when check_violation then raise exception 'The title needs 3 to 160 characters, the summary up to 320, and a post up to 8 tags.' using errcode = 'P0001';
end $$;
create or replace function public.admin_delete_post(p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  delete from public.posts where id = p_id;
  return found;
end $$;
create or replace function public.admin_comments() returns setof public.comments
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.owner_only();
  return query select * from public.comments order by approved, created_at desc limit 300;
end $$;
create or replace function public.admin_comment(p_id bigint, p_action text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  if p_action = 'approve' then update public.comments set approved = true where id = p_id;
  elsif p_action = 'hide' then update public.comments set approved = false where id = p_id;
  elsif p_action = 'delete' then delete from public.comments where id = p_id;
  else raise exception 'Unknown action.' using errcode = 'P0001'; end if;
  return found;
end $$;
create or replace function public.admin_inbox() returns table (kind text, id bigint, created_at timestamptz, name text, email text, organisation text, phone text, topic text, message text, done boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.owner_only();
  return query
    select * from (
      select 'request'::text, r.id, r.created_at, r.name, r.email, r.organisation, r.phone, r.topic, r.message, r.done from public.requests r
      union all
      select 'cv'::text, c.id, c.created_at, c.name, c.email, c.organisation, c.phone, c.purpose, ''::text, true from public.cv_requests c
    ) x order by 3 desc limit 300;
end $$;
create or replace function public.admin_done(p_id bigint, p_done boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  update public.requests set done = p_done where id = p_id;
  return found;
end $$;

revoke all on function private.owner_only() from public, anon, authenticated;
revoke all on function public.is_owner(), public.list_posts(), public.get_post(text), public.admin_posts(), public.admin_save_post(bigint, text, text, text, text, text[], boolean), public.admin_delete_post(bigint),
  public.admin_comments(), public.admin_comment(bigint, text), public.admin_inbox(), public.admin_done(bigint, boolean) from public, anon, authenticated;
grant usage on schema public to authenticated;
grant execute on function public.list_posts(), public.get_post(text) to anon, authenticated;
grant execute on function public.is_owner(), public.admin_posts(), public.admin_save_post(bigint, text, text, text, text, text[], boolean), public.admin_delete_post(bigint),
  public.admin_comments(), public.admin_comment(bigint, text), public.admin_inbox(), public.admin_done(bigint, boolean) to authenticated;

-- Pictures for posts: everyone can see them, only the owner can add or remove them.
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('blog', 'blog', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  drop policy if exists "Owner adds blog pictures" on storage.objects;
  drop policy if exists "Owner sees blog pictures" on storage.objects;
  drop policy if exists "Owner removes blog pictures" on storage.objects;
  create policy "Owner adds blog pictures" on storage.objects for insert to authenticated with check (bucket_id = 'blog' and (select public.is_owner()));
  create policy "Owner sees blog pictures" on storage.objects for select to authenticated using (bucket_id = 'blog' and (select public.is_owner()));
  create policy "Owner removes blog pictures" on storage.objects for delete to authenticated using (bucket_id = 'blog' and (select public.is_owner()));
exception when others then raise warning 'Picture storage was not set up: %', sqlerrm;
end $$;
