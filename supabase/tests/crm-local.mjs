// Banco efêmero, sem credenciais ou conexão com serviços externos.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = await readFile(new URL("../migrations/20261216193000_crm_historico.sql", import.meta.url), "utf8");
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema interno;
    create table public.oportunidades (
      id bigint primary key, empresa_id text not null, etapa text default 'identificada',
      contato text, proxima_acao text
    );
    alter table public.oportunidades enable row level security;
    create policy autorizado on public.oportunidades for all to authenticated
      using (empresa_id = current_setting('test.empresa'));
    grant select, insert, update, delete on public.oportunidades to authenticated;
  `);
  await db.exec(sql);
  await db.exec(`
    insert into public.oportunidades(id,empresa_id) values (1,'A'), (2,'B');
    set role authenticated;
    set test.empresa='A';
  `);
  const historico = async () => (await db.query("select empresa_id, permissao from public.crm_historico order by id")).rows;
  assert.deepEqual(await historico(),[{empresa_id:"A",permissao:"sem_autorizacao"}]);
  await assert.rejects(db.exec("delete from public.crm_historico"), /permission denied/);
  await assert.rejects(db.exec("update public.oportunidades set crm_permissao='autorizada' where id=1"),/crm_exige_protocolo/);
  await db.exec("update public.oportunidades set crm_permissao='autorizada',crm_protocolo='TEST-123' where id=1");
  await assert.rejects(db.exec("update public.oportunidades set contato='outro' where id=1"),/Remova a autorização/);
  await db.exec("update public.oportunidades set crm_permissao='oposicao' where id=1");
  await assert.rejects(db.exec("update public.oportunidades set crm_permissao='sem_autorizacao' where id=1"),/Oposição/);
  assert.equal((await historico()).length,3);
  await db.exec("set test.empresa='B'");
  assert.deepEqual(await historico(),[{empresa_id:"B",permissao:"sem_autorizacao"}]);
  await db.exec("delete from public.oportunidades where id=2");
  assert.deepEqual(await historico(),[]);
  await db.exec("reset role; set role anon");
  await assert.rejects(historico(),/permission denied/);
  console.log("CRM local: 9 verificações aprovadas");
} finally {
  await db.close();
}
