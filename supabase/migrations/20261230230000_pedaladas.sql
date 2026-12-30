-- Pedaladas: contrato v1 de sincronização entre Android e Web. Detalhe em docs/SINCRONIZACAO.md.
-- NÃO aplicada em produção. Depende de homologação e autorização do fundador.
create table public.pedaladas (
  id uuid primary key,                                   -- gerado no aparelho: reenviar não duplica
  empresa_id text not null default 'pedalnexo' references public.empresas(id),
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bicicleta_id uuid references public.bicicletas(id) on delete set null,
  inicio timestamptz not null,
  fim timestamptz not null,
  duracao_s integer not null,
  distancia_m numeric(10,1) not null,
  vel_max_ms numeric(5,2),
  trajeto jsonb,                                         -- [[lat, lon, segundos desde o início], ...]
  origem text not null check (origem in ('android', 'web')),
  versao smallint not null default 1 check (versao = 1),
  excluida boolean not null default false,
  atualizado_em timestamptz not null,                    -- relógio do aparelho, limitado ao do servidor
  recebido_em timestamptz not null default now(),
  constraint periodo check (fim >= inicio and fim - inicio <= interval '7 days'),
  constraint duracao check (duracao_s >= 0 and duracao_s <= extract(epoch from fim - inicio) + 60),
  constraint distancia check (distancia_m >= 0 and distancia_m <= 35.0 * greatest(duracao_s, 1)),
  constraint velocidade check (vel_max_ms is null or vel_max_ms between 0 and 35),
  constraint trajeto_valido check (trajeto is null or (jsonb_typeof(trajeto) = 'array' and pg_column_size(trajeto) < 400000)),
  constraint exclusao_limpa check (not excluida or (trajeto is null and distancia_m = 0 and bicicleta_id is null))
);
create index pedaladas_do_usuario on public.pedaladas (usuario_id, empresa_id, inicio desc);
create index pedaladas_da_bicicleta on public.pedaladas (bicicleta_id) where bicicleta_id is not null;

alter table public.pedaladas enable row level security;
revoke all on public.pedaladas from public, anon, authenticated;
-- Sem delete: excluir é marcar, senão um aparelho desatualizado traria a pedalada de volta.
grant select, insert, update on public.pedaladas to authenticated;
grant all on public.pedaladas to service_role;

create policy ver on public.pedaladas for select to authenticated using (usuario_id = (select auth.uid()));
create policy criar on public.pedaladas for insert to authenticated with check (
  usuario_id = (select auth.uid())
  and (bicicleta_id is null or exists (select 1 from public.bicicletas b
       where b.id = pedaladas.bicicleta_id and b.usuario_id = (select auth.uid()) and b.empresa_id = pedaladas.empresa_id)));
create policy mudar on public.pedaladas for update to authenticated using (usuario_id = (select auth.uid())) with check (
  usuario_id = (select auth.uid())
  and (bicicleta_id is null or exists (select 1 from public.bicicletas b
       where b.id = pedaladas.bicicleta_id and b.usuario_id = (select auth.uid()) and b.empresa_id = pedaladas.empresa_id)));

-- Recebe um lote e responde item a item, para um registro ruim não travar os outros.
-- gravada | igual (já estava aqui) | antiga (o servidor tem versão mais nova) | excluida (não volta)
-- | bicicleta_ausente (enviar a bike e repetir) | invalida | recusada
create function public.sincronizar_pedaladas(p_itens jsonb, p_empresa text default 'pedalnexo')
returns table (id uuid, situacao text)
language plpgsql security invoker set search_path = '' as $$
declare
  i jsonb; v_id uuid; v_bike uuid; v_apagar boolean; v_em timestamptz; atual public.pedaladas;
begin
  if (select auth.uid()) is null then raise exception 'entre na conta' using errcode = '42501'; end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) > 100 then
    raise exception 'envie uma lista de até 100 pedaladas' using errcode = '22023';
  end if;
  for i in select value from jsonb_array_elements(p_itens) loop
    v_id := null;
    begin
      v_id := (i->>'id')::uuid;
      v_bike := (i->>'bicicleta_id')::uuid;
      v_apagar := coalesce((i->>'excluida')::boolean, false);
      v_em := least((i->>'atualizado_em')::timestamptz, now());
      if v_apagar then v_bike := null; end if;
      select * into atual from public.pedaladas p where p.id = v_id for update;
      if found and atual.excluida then situacao := 'excluida';
      elsif found and not v_apagar and atual.atualizado_em = v_em then situacao := 'igual';
      elsif found and not v_apagar and atual.atualizado_em > v_em then situacao := 'antiga';
      elsif v_bike is not null and not exists (select 1 from public.bicicletas b where b.id = v_bike and b.usuario_id = (select auth.uid()) and b.empresa_id = p_empresa) then
        situacao := 'bicicleta_ausente';
      else
        insert into public.pedaladas as p (id, empresa_id, bicicleta_id, inicio, fim, duracao_s, distancia_m, vel_max_ms, trajeto, origem, versao, excluida, atualizado_em)
        values (v_id, p_empresa, v_bike, (i->>'inicio')::timestamptz, (i->>'fim')::timestamptz, (i->>'duracao_s')::integer,
          case when v_apagar then 0 else (i->>'distancia_m')::numeric end, case when v_apagar then null else (i->>'vel_max_ms')::numeric end,
          case when v_apagar then null else nullif(i->'trajeto', 'null'::jsonb) end, i->>'origem', coalesce((i->>'versao')::smallint, 1), v_apagar, v_em)
        on conflict on constraint pedaladas_pkey do update set
          bicicleta_id = excluded.bicicleta_id, inicio = excluded.inicio, fim = excluded.fim, duracao_s = excluded.duracao_s,
          distancia_m = excluded.distancia_m, vel_max_ms = excluded.vel_max_ms, trajeto = excluded.trajeto,
          excluida = excluded.excluida, atualizado_em = excluded.atualizado_em, recebido_em = now()
        where not p.excluida and (excluded.excluida or excluded.atualizado_em > p.atualizado_em);
        situacao := case when found then 'gravada' else 'antiga' end;
      end if;
    exception
      when insufficient_privilege then situacao := 'recusada';
      when data_exception or integrity_constraint_violation then situacao := 'invalida';
    end;
    id := v_id;
    return next;
  end loop;
end $$;
revoke all on function public.sincronizar_pedaladas(jsonb, text) from public, anon;
grant execute on function public.sincronizar_pedaladas(jsonb, text) to authenticated;
