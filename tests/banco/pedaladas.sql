\set ON_ERROR_STOP on
create function pg_temp.confere(nome text, obtido text, esperado text) returns void language plpgsql as $$
begin
  if obtido is distinct from esperado then raise exception 'FALHOU: % | esperado % | obtido %', nome, esperado, obtido; end if;
  raise notice 'ok: %', nome;
end $$;
create function pg_temp.item(p_id text, p_extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'bicicleta_id', 'a0000000-0000-4000-8000-00000000000a', 'inicio', '2026-12-30T08:00:00Z', 'fim', '2026-12-30T09:00:00Z',
    'duracao_s', 3500, 'distancia_m', 20000, 'vel_max_ms', 12.5, 'origem', 'android', 'atualizado_em', '2026-12-30T09:00:01Z', 'trajeto', '[[-23.3,-45.9,0],[-23.31,-45.9,120]]'::jsonb) || p_extra $$;
create function pg_temp.envia(i jsonb) returns text language sql as $$ select string_agg(situacao, ',') from public.sincronizar_pedaladas(case jsonb_typeof(i) when 'array' then i else jsonb_build_array(i) end) $$;
create function pg_temp.erro(q text) returns text language plpgsql as $$ begin execute q; return 'passou'; exception when others then return sqlstate; end $$;
\set A 'aaaaaaaa-0000-4000-8000-000000000001'
\set B 'bbbbbbbb-0000-4000-8000-000000000002'
\set P '10000000-0000-4000-8000-000000000001'

set role authenticated; set request.jwt.claim.sub = :'A';
select pg_temp.confere('primeiro envio grava', pg_temp.envia(pg_temp.item(:'P')), 'gravada');
select pg_temp.confere('reenvio não duplica', pg_temp.envia(pg_temp.item(:'P')), 'igual');
select pg_temp.confere('mesma pedalada repetida no lote', pg_temp.envia(jsonb_build_array(pg_temp.item('10000000-0000-4000-8000-000000000002'), pg_temp.item('10000000-0000-4000-8000-000000000002'))), 'gravada,igual');
select pg_temp.confere('distância somada uma vez só', (select sum(distancia_m)::text from public.pedaladas), '40000.0');
select pg_temp.confere('versão antiga não sobrescreve', pg_temp.envia(pg_temp.item(:'P', '{"distancia_m":1,"atualizado_em":"2026-12-30T08:59:00Z"}')), 'antiga');
select pg_temp.confere('versão nova atualiza', pg_temp.envia(pg_temp.item(:'P', '{"distancia_m":21000,"atualizado_em":"2026-12-30T10:00:00Z"}')), 'gravada');
select pg_temp.confere('valor novo ficou', (select distancia_m::text from public.pedaladas where id = :'P'), '21000.0');
select pg_temp.confere('bike de outra pessoa', pg_temp.envia(pg_temp.item('10000000-0000-4000-8000-000000000003', '{"bicicleta_id":"b0000000-0000-4000-8000-00000000000b"}')), 'bicicleta_ausente');
select pg_temp.confere('item ruim não trava o lote', pg_temp.envia(jsonb_build_array(pg_temp.item('não é uuid'), pg_temp.item('10000000-0000-4000-8000-000000000004', '{"distancia_m":-5}'), pg_temp.item('10000000-0000-4000-8000-000000000005', '{"bicicleta_id":null}'))), 'invalida,invalida,gravada');
select pg_temp.confere('velocidade impossível', pg_temp.envia(pg_temp.item('10000000-0000-4000-8000-000000000006', '{"distancia_m":200000}')), 'invalida');
select pg_temp.confere('relógio adiantado é limitado', pg_temp.envia(pg_temp.item('10000000-0000-4000-8000-000000000007', '{"atualizado_em":"2099-01-01T00:00:00Z"}')), 'gravada');
select pg_temp.confere('nenhuma versão no futuro', (select count(*)::text from public.pedaladas where atualizado_em > now()), '0');
select pg_temp.confere('lote acima do limite', pg_temp.erro($q$select public.sincronizar_pedaladas((select jsonb_agg('{}'::jsonb) from generate_series(1,101)))$q$), '22023');
select pg_temp.confere('não grava em nome de outro', pg_temp.erro($q$insert into public.pedaladas(id,usuario_id,inicio,fim,duracao_s,distancia_m,origem,atualizado_em) values (gen_random_uuid(),'bbbbbbbb-0000-4000-8000-000000000002',now(),now(),0,0,'web',now())$q$), '42501');
select pg_temp.confere('não liga à bike de outro por fora da função', pg_temp.erro($q$update public.pedaladas set bicicleta_id = 'b0000000-0000-4000-8000-00000000000b'$q$), '42501');
select pg_temp.confere('delete direto é negado', pg_temp.erro('delete from public.pedaladas'), '42501');

set request.jwt.claim.sub = :'B';
select pg_temp.confere('B não vê nada de A', (select count(*)::text from public.pedaladas), '0');
select pg_temp.confere('B não toma o id de A', pg_temp.envia(pg_temp.item(:'P', '{"bicicleta_id":null,"atualizado_em":"2026-12-30T12:00:00Z"}')), 'recusada');
select pg_temp.confere('B não apaga a de A', pg_temp.envia(pg_temp.item(:'P', '{"excluida":true}')), 'recusada');
update public.pedaladas set distancia_m = 0;

set request.jwt.claim.sub = :'A';
select pg_temp.confere('dados de A intactos', (select distancia_m::text from public.pedaladas where id = :'P'), '21000.0');
select pg_temp.confere('exclusão', pg_temp.envia(pg_temp.item(:'P', '{"excluida":true}')), 'gravada');
select pg_temp.confere('exclusão apaga o trajeto', (select (trajeto is null and distancia_m = 0 and bicicleta_id is null)::text from public.pedaladas where id = :'P'), 'true');
select pg_temp.confere('excluída não volta', pg_temp.envia(pg_temp.item(:'P', '{"atualizado_em":"2026-12-30T13:00:00Z"}')), 'excluida');
delete from public.bicicletas where id = 'a0000000-0000-4000-8000-00000000000a';
select pg_temp.confere('remover a bike preserva as pedaladas', (select count(*) filter (where bicicleta_id is null) || '/' || count(*) from public.pedaladas), '4/4');

set role anon; set request.jwt.claim.sub = '';
select pg_temp.confere('visitante não lê', pg_temp.erro('select * from public.pedaladas'), '42501');
select pg_temp.confere('visitante não sincroniza', pg_temp.erro($q$select public.sincronizar_pedaladas('[]')$q$), '42501');
set role authenticated;
select pg_temp.confere('sessão vencida não sincroniza', pg_temp.erro($q$select public.sincronizar_pedaladas('[]')$q$), '42501');
reset role;
delete from auth.users where id = :'A';
select pg_temp.confere('apagar a conta apaga as pedaladas', (select count(*)::text from public.pedaladas), '0');

-- Fotos da garagem
reset role; insert into auth.users values (:'A'); set role authenticated; set request.jwt.claim.sub = :'A';
create function pg_temp.foto(caminho text) returns text language sql as $$ select pg_temp.erro(format('insert into storage.objects (bucket_id, name) values (''garagem'', %L)', caminho)) $$;
insert into public.bicicletas (id, dados) values ('a0000000-0000-4000-8000-0000000000f0', '{}');
select pg_temp.confere('dona guarda foto da própria bike', pg_temp.foto(:'A' || '/a0000000-0000-4000-8000-0000000000f0/1'), 'passou');
select pg_temp.confere('não guarda na pasta de outra pessoa', pg_temp.foto(:'B' || '/a0000000-0000-4000-8000-0000000000f0/1'), '42501');
select pg_temp.confere('não guarda para bike de outra pessoa', pg_temp.foto(:'A' || '/b0000000-0000-4000-8000-00000000000b/1'), '42501');
select pg_temp.confere('não aceita caminho fora do padrão', pg_temp.foto(:'A' || '/a0000000-0000-4000-8000-0000000000f0/../1'), '42501');
select pg_temp.confere('limite de versões por bike', (select string_agg(pg_temp.foto(:'A' || '/a0000000-0000-4000-8000-0000000000f0/' || n), ',' order by n) from generate_series(2, 11) n), 'passou,passou,passou,passou,passou,passou,passou,passou,passou,42501');
set request.jwt.claim.sub = :'B';
select pg_temp.confere('outra conta não vê a foto', (select count(*)::text from storage.objects), '0');
delete from storage.objects;
reset role; set role anon;
select pg_temp.confere('visitante não vê a foto', (select count(*)::text from storage.objects), '0');
reset role;
select pg_temp.confere('outra conta não apagou as fotos', (select count(*)::text from storage.objects), '10');
select pg_temp.confere('armazenamento é privado', (select public::text from storage.buckets where id = 'garagem'), 'false');

-- Limpeza das fotos da garagem: a versão 5 é a atual
update public.bicicletas set dados = '{"fotoEm":"5"}' where id = 'a0000000-0000-4000-8000-0000000000f0';
select pg_temp.confere('foto recente não entra na limpeza', (select count(*)::text from public.fotos_garagem_sem_uso()), '0');
update storage.objects set created_at = now() - interval '2 days';
select pg_temp.confere('versões antigas entram, a atual não', (select count(*) || '/' || bool_or(f like '%/5') from public.fotos_garagem_sem_uso() f), '9/false');
delete from auth.users where id = :'A';
select pg_temp.confere('conta apagada: todas entram', (select count(*)::text from public.fotos_garagem_sem_uso()), '10');
set role authenticated;
select pg_temp.confere('pessoa comum não lista fotos sem uso', pg_temp.erro('select * from public.fotos_garagem_sem_uso()'), '42501');
reset role;

-- Excluir a própria conta e baixar os próprios dados
insert into auth.users values (:'A');
insert into public.bicicletas (id, usuario_id, dados) values ('a0000000-0000-4000-8000-0000000000e0', :'A', '{"nome":"Dela"}');
set role anon; set request.jwt.claim.sub = '';
select pg_temp.confere('visitante não exclui conta', pg_temp.erro('select public.excluir_minha_conta()'), '42501');
select pg_temp.confere('visitante não baixa dados', pg_temp.erro('select public.meus_dados()'), '42501');
reset role; set role authenticated; set request.jwt.claim.sub = :'A';
select pg_temp.confere('baixa só o que é seu', (select (public.meus_dados() -> 'bicicletas' -> 0 -> 'dados' ->> 'nome') || '/' || jsonb_array_length(public.meus_dados() -> 'bicicletas')), 'Dela/1');
set request.jwt.claims = '{}';
select pg_temp.confere('sem senha recente não exclui', pg_temp.erro('select public.excluir_minha_conta()'), 'P0001');
select set_config('request.jwt.claims', format('{"amr":[{"method":"password","timestamp":%s}]}', extract(epoch from now())::bigint - 3600), false) \g /dev/null
select pg_temp.confere('senha de uma hora atrás não vale', pg_temp.erro('select public.excluir_minha_conta()'), 'P0001');
select set_config('request.jwt.claims', format('{"amr":[{"method":"password","timestamp":%s}]}', extract(epoch from now())::bigint), false) \g /dev/null
reset role; create function public.sou_admin() returns boolean language sql as 'select true'; set role authenticated;
select pg_temp.confere('administrador não se exclui sem passar o painel', pg_temp.erro('select public.excluir_minha_conta()'), 'P0002');
reset role; drop function public.sou_admin(); set role authenticated;
select public.excluir_minha_conta() \g /dev/null
reset role;
select pg_temp.confere('a conta e a garagem dela somem', (select count(*) from auth.users where id = :'A') || '/' || (select count(*) from public.bicicletas where usuario_id = :'A'), '0/0');
select pg_temp.confere('a outra conta continua', (select count(*)::text from auth.users where id = :'B'), '1');
