import assert from "node:assert/strict";
import test from "node:test";
import { lerConvite } from "../lib/convite.ts";
const ok = "#v=1&id=10000000-0000-4000-8000-000000000001&t=km&m=100&i=2027-01-04&f=2027-01-31&n=F%C3%A9rias+%26+trilha&c=Ana";
test("lê o convite escrito pelo aplicativo", () => assert.deepEqual(lerConvite(ok, new Date("2027-01-31T23:00:00-03:00")), { nome: "Férias & trilha", por: "Ana", meta: "100 km", datas: "4 de jan a 31 de jan", terminou: false }));
test("avisa quando terminou", () => assert.equal(lerConvite(ok, new Date("2027-02-01T00:10:00-03:00"))?.terminou, true));
test("recusa convite adulterado", () => { for (const x of ["", "#v=2", ok.replace("m=100", "m=1e9"), ok.replace("t=km", "t=toString"), ok.replace("2027-01-31", "2027-02-31"), ok.replace("2027-01-31", "2026-01-31"), ok.replace("n=", "x=")]) assert.equal(lerConvite(x), null, x); });
