-- Excluir a própria conta e baixar os próprios dados (LGPD e exigência do Google Play).
-- Tudo que é da pessoa sai em cascata de auth.users. Os arquivos de foto saem na limpeza diária (supabase/functions/fotos).
-- NÃO aplicada em produção.
create function public.excluir_minha_conta() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid := auth.uid(); v_recente boolean; v_admin boolean := false;
begin
  if v_id is null then raise exception 'entre na conta' using errcode = '42501'; end if;
  -- Celular desbloqueado na mão de outra pessoa não basta: a senha precisa ter sido digitada há menos de 10 minutos.
  select exists (select 1 from jsonb_array_elements(case when jsonb_typeof(c -> 'amr') = 'array' then c -> 'amr' else '[]' end) a
    where a ->> 'method' = 'password' and (a ->> 'timestamp')::bigint > extract(epoch from now()) - 600)
    into v_recente from (select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb c) x;
  if not v_recente then raise exception 'confirme a senha' using errcode = 'P0001'; end if;
  -- Quem administra perderia o painel sem volta: precisa passar a administração antes.
  if to_regprocedure('public.sou_admin()') is not null then execute 'select public.sou_admin()' into v_admin; end if;
  if v_admin then raise exception 'conta administradora' using errcode = 'P0002'; end if;
  delete from auth.users where id = v_id;
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- Percorre toda tabela com usuario_id: tabela nova entra sozinha.
create function public.meus_dados() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid := auth.uid(); v_tabela text; v_linhas jsonb; v_tudo jsonb := '{}';
begin
  if v_id is null then raise exception 'entre na conta' using errcode = '42501'; end if;
  for v_tabela in select c.relname from pg_catalog.pg_class c join pg_catalog.pg_attribute a on a.attrelid = c.oid
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attname = 'usuario_id' and a.atttypid = 'uuid'::regtype and not a.attisdropped order by 1
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from public.%I t where t.usuario_id = $1', v_tabela) into v_linhas using v_id;
    v_tudo := v_tudo || jsonb_build_object(v_tabela, v_linhas);
  end loop;
  return v_tudo;
end $$;
revoke all on function public.meus_dados() from public, anon;
grant execute on function public.meus_dados() to authenticated;
