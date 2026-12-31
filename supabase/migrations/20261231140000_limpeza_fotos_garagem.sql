-- Arquivos da garagem sem uso: bike ou conta apagada, foto tirada ou versão antiga que ficou para trás.
-- Quem apaga é a função supabase/functions/fotos, pela API do Storage: apagar direto na tabela deixaria o arquivo no disco.
-- NÃO aplicada em produção.
create function public.fotos_garagem_sem_uso() returns setof text
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o where o.bucket_id = 'garagem' and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.bicicletas b where b.usuario_id::text = split_part(o.name, '/', 1) and b.id::text = split_part(o.name, '/', 2)
      and left(regexp_replace(coalesce(b.dados->>'fotoEm', ''), '\D', '', 'g'), 20) = split_part(o.name, '/', 3))
  order by o.created_at limit 500 $$;
revoke all on function public.fotos_garagem_sem_uso() from public, anon, authenticated;
grant execute on function public.fotos_garagem_sem_uso() to service_role;
