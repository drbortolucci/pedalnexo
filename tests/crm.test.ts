import { test } from "node:test";
import assert from "node:assert/strict";
import { filtrarCRM, resumoCRM } from "../lib/crm.ts";

const a = {empresa:"A",cidade:"São José dos Campos",etapa:"ativa",segmento:"Oficina",crm_uf:"SP",crm_permissao:"oposicao",crm_origem:"formulario"};
const b = {empresa:"B",cidade:"Belém",etapa:"identificada",segmento:"Clube",crm_uf:"PA"};
const c = {empresa:"C",cidade:null,etapa:"onboarding",segmento:"Marca"};
test("CRM combina local, acentos e etapa sem excluir registros legados", () => {
  assert.deepEqual(filtrarCRM([a,b,c]," SAO jose ","SP","ativa"),[a]);
  assert.deepEqual(filtrarCRM([a,b,c],"belem","SP",""),[]);
  assert.deepEqual(filtrarCRM([a,b,c],"","",""),[a,b,c]);
  assert.deepEqual(filtrarCRM([a,b,c],"formulário","",""),[a]);
});
test("CRM calcula participação atual e conta oposições por oportunidade", () => {
  assert.deepEqual(resumoCRM([a,b,c]),{convertidas:2,oposicoes:1,taxa:66.7});
  assert.deepEqual(resumoCRM([]),{convertidas:0,oposicoes:0,taxa:0});
});
