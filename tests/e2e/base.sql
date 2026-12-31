-- Tabelas que a migração de pedaladas usa, sobre um Supabase local de verdade (auth e API reais).
create table public.empresas (id text primary key);
alter table public.empresas enable row level security;
insert into public.empresas values ('pedalnexo');
create table public.bicicletas (id uuid primary key default gen_random_uuid(), usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados jsonb not null check (pg_column_size(dados) < 60000), atualizado_em timestamptz not null default now(), empresa_id text not null default 'pedalnexo' references public.empresas(id));
alter table public.bicicletas enable row level security;
create policy dono on public.bicicletas to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
grant select, insert, update, delete on public.bicicletas to authenticated;
-- Mesma estrutura de produção, com um registro fictício.
create table public.locais (id bigint generated always as identity primary key, tipo text not null check (tipo in ('oficina', 'grupo', 'evento', 'trilha')), nome text not null, cidade text not null, uf char(2) not null,
  descricao text, site text check (site is null or site ~ '^https?://'), detalhes jsonb not null default '{}', data_evento date, nota numeric, avaliacoes integer not null default 0, verificado_em date not null default current_date,
  ativo boolean not null default true, criado_em timestamptz not null default now(), empresa_id text not null default 'pedalnexo' references public.empresas(id));
alter table public.locais enable row level security;
create policy ver_ativos on public.locais for select to anon, authenticated using (ativo);
grant select on public.locais to anon, authenticated;
insert into public.locais (tipo, nome, cidade, uf, detalhes) values ('trilha', 'Trilha Sintética', 'Cidade Teste', 'SP', '{"km": 12}');
