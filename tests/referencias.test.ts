import test from "node:test"
import assert from "node:assert/strict"
import { referencias, diaBrasil } from "../lib/referencias.ts"
import { agenda, clubes, revisao } from "../lib/agenda-publica.ts"

test("origem, integridade e identificadores únicos", () => {
  const ids = new Set<string>()
  for (const tipo of ["grupo", "trilha", "evento"]) {
    const itens = referencias(tipo, "", revisao)
    assert.ok(itens.length)
    for (const i of itens) {
      assert.ok(!ids.has(i.id))
      ids.add(i.id)
      assert.match(i.uf, /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/)
      assert.ok(i.cidades.length && i.cidades.every(c => c.trim()))
      assert.ok(i.fonte && i.nome && i.revisao)
      assert.equal(new URL(i.url).protocol, "https:")
    }
  }
})
test("agenda tem clube existente, data válida e modalidade identificada", () => {
  for (const [id, eventos] of Object.entries(agenda)) {
    assert.ok(clubes.some(c => c[0] === id))
    for (const [dia, km] of eventos) {
      assert.equal(new Date(dia).toISOString().slice(0, 10), dia)
      assert.ok(Number.isInteger(km) && km > 0)
    }
  }
})
test("pesquisa local, UF e acentos não confundem município com nome de clube", () => {
  assert.equal(referencias("trilha", "sao jose dos campos, sp").length, 3)
  assert.equal(referencias("trilha", "Jacarei/SP")[0].cidades[0], "Jacareí")
  assert.equal(referencias("trilha", "São Paulo - SP")[0].id, "rota-pinheiros")
  assert.equal(referencias("trilha", "São Paulo, RS").length, 0)
  assert.equal(referencias("trilha", "12345-678").length, 0)
  assert.equal(referencias("grupo", "São Paulo").length, 0)
  assert.ok(referencias("grupo", "SP").length > 0)
  assert.ok(referencias("grupo", "Campinas")[0].nome.includes("São Paulo"))
  assert.deepEqual(referencias("oficina"), [])
})
test("ordenação, expiração e meia-noite no horário de Brasília", () => {
  assert.equal(diaBrasil(new Date("2027-01-01T02:59:59Z")), "2026-12-31")
  const lista = referencias("evento", "", "2027-01-09")
  assert.equal(lista[0].data, "2027-01-09")
  assert.deepEqual(lista.map(i => i.data), lista.map(i => i.data).sort())
  assert.equal(referencias("evento", "", "2027-11-28").length, 0)
})
