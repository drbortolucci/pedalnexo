-- Foto da bike na conta. Armazenamento PRIVADO: só o dono lê. Detalhe em docs/SINCRONIZACAO.md.
-- NÃO aplicada em produção. Depende de homologação e autorização do fundador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garagem', 'garagem', false, 1048576, array['image/jpeg', 'image/webp']);

-- Caminho: <usuário>/<bike>/<versão>. A bike precisa ser da pessoa, com até 10 versões guardadas por bike.
create function public.pode_guardar_foto(p_caminho text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_caminho ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{1,20}$'
    and split_part(p_caminho, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.bicicletas b where b.id::text = split_part(p_caminho, '/', 2) and b.usuario_id = (select auth.uid()))
    and (select count(*) from storage.objects o where o.bucket_id = 'garagem'
         and o.name like split_part(p_caminho, '/', 1) || '/' || split_part(p_caminho, '/', 2) || '/%' and o.name <> p_caminho) < 10
$$;
revoke all on function public.pode_guardar_foto(text) from public, anon;
grant execute on function public.pode_guardar_foto(text) to authenticated;

create policy garagem_ver on storage.objects for select to authenticated
  using (bucket_id = 'garagem' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy garagem_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'garagem' and public.pode_guardar_foto(name));
create policy garagem_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'garagem' and split_part(name, '/', 1) = (select auth.uid())::text);
-- Sem update: cada versão tem nome próprio, então nada precisa ser sobrescrito.
