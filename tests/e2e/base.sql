-- Tabelas que a migração de pedaladas usa, sobre um Supabase local de verdade (auth e API reais).
create table public.empresas (id text primary key);
alter table public.empresas enable row level security;
insert into public.empresas values ('pedalnexo');
create table public.bicicletas (id uuid primary key default gen_random_uuid(), usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados jsonb not null check (pg_column_size(dados) < 60000), atualizado_em timestamptz not null default now(), empresa_id text not null default 'pedalnexo' references public.empresas(id));
alter table public.bicicletas enable row level security;
create policy dono on public.bicicletas to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
grant select, insert, update, delete on public.bicicletas to authenticated;
