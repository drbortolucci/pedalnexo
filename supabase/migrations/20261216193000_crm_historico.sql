-- Aplicar após multiempresa_estrutura, em banco com oportunidades protegido por RLS.
begin;
set local lock_timeout = '3s';
do $$
begin
  if not exists (select from pg_catalog.pg_class where oid='public.oportunidades'::regclass and relrowsecurity)
     or pg_catalog.has_table_privilege('anon', 'public.oportunidades', 'select') and exists (
       select from pg_catalog.pg_policies where schemaname='public' and tablename='oportunidades'
         and cmd in ('ALL','SELECT') and roles && array['public','anon']::name[]
     )
  then raise exception 'Verifique as políticas de oportunidades antes de migrar'; end if;
end $$;

alter table public.oportunidades
  add column crm_uf text check (crm_uf in ('AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO')),
  add column crm_origem text not null default 'indefinida' check (crm_origem in ('indefinida','manual','formulario','indicacao','evento')),
  add column crm_permissao text not null default 'sem_autorizacao' check (crm_permissao in ('sem_autorizacao','oposicao','autorizada')),
  add column crm_protocolo text check (crm_protocolo ~ '^[A-Za-z0-9_-]{3,64}$'),
  add constraint crm_exige_protocolo check (crm_permissao <> 'autorizada' or crm_protocolo is not null);
create index oportunidades_segmentacao_idx on public.oportunidades(empresa_id,crm_uf,etapa);

create table public.crm_historico (
  id bigint generated always as identity primary key,
  oportunidade_id bigint not null references public.oportunidades(id) on delete cascade,
  empresa_id text not null,
  registrado_em timestamptz not null default now(),
  etapa text not null,
  permissao text not null,
  origem text not null,
  protocolo text,
  acao_alterada boolean not null
);
create index crm_historico_ordem_idx on public.crm_historico(oportunidade_id,id desc);
alter table public.crm_historico enable row level security;
revoke all on public.crm_historico from public, anon, authenticated;
grant select on public.crm_historico to authenticated;
create policy crm_leitura on public.crm_historico for select to authenticated
  using (exists (select from public.oportunidades o where o.id=crm_historico.oportunidade_id
                  and o.empresa_id::text=crm_historico.empresa_id));

create function interno.crm_registrar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare mudou boolean := false;
begin
  if tg_op='UPDATE' then
    if old.crm_permissao='oposicao' and new.crm_permissao <> 'oposicao' then
      raise exception 'Oposição registrada. Reconsentimento exige análise individual.';
    end if;
    if new.crm_permissao='autorizada' and old.contato is distinct from new.contato then
      raise exception 'Remova a autorização antes de alterar o contato.';
    end if;
    mudou := old.proxima_acao is distinct from new.proxima_acao;
    if not mudou and (old.etapa,old.crm_permissao,old.crm_origem,old.crm_protocolo)
       is not distinct from (new.etapa,new.crm_permissao,new.crm_origem,new.crm_protocolo)
    then return new; end if;
  end if;
  insert into public.crm_historico(oportunidade_id,empresa_id,etapa,permissao,origem,protocolo,acao_alterada)
    values (new.id,new.empresa_id,new.etapa,new.crm_permissao,new.crm_origem,new.crm_protocolo,mudou);
  return new;
end $$;
revoke all on function interno.crm_registrar() from public, anon, authenticated;
create trigger crm_registrar after insert or update on public.oportunidades
  for each row execute function interno.crm_registrar();
commit;
