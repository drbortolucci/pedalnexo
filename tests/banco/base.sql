-- Réplica mínima do que a migração usa do Supabase, copiada da estrutura de produção em 30/12/2026. Só contas sintéticas.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table public.empresas (id text primary key);
create table public.bicicletas (id uuid primary key default gen_random_uuid(), usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados jsonb not null check (pg_column_size(dados) < 60000), atualizado_em timestamptz not null default now(), empresa_id text not null default 'pedalnexo' references public.empresas(id));
alter table public.bicicletas enable row level security;
create policy dono on public.bicicletas to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
grant select, insert, update, delete on public.bicicletas to authenticated;
-- O Supabase concede tudo por padrão nas tabelas novas: a migração precisa fechar sozinha.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
insert into public.empresas values ('pedalnexo'), ('outra');
insert into auth.users values ('aaaaaaaa-0000-4000-8000-000000000001'), ('bbbbbbbb-0000-4000-8000-000000000002');
insert into public.bicicletas (id, usuario_id, dados) values
  ('a0000000-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', '{"nome":"Sintética A"}'),
  ('b0000000-0000-4000-8000-00000000000b', 'bbbbbbbb-0000-4000-8000-000000000002', '{"nome":"Sintética B"}');
-- Só o que as regras de fotos usam do Storage. O envio de arquivo real é testado em tests/e2e.
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, created_at timestamptz not null default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
