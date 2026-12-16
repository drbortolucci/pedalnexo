import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readdirSync } from "node:fs";

const routes = readdirSync("app", { recursive: true, encoding: "utf8" })
  .filter(f => /(^|\/)page\.tsx$/.test(f) && !f.includes("["))
  .map(f => "/" + f.replace(/\/?page\.tsx$/, "")).sort();

for (const path of routes) test("estrutura " + path, async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  await expect(page.locator("main")).toBeVisible();
  await expect(page).toHaveTitle(/PedalNexo/i);
  if (!["/controle","/ai4nexo"].includes(path)) await expect(page.locator("h1")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test("menu e teclado", async ({page}) => {
  await page.goto("/");
  const menu = page.locator("header summary");
  if (await menu.isVisible()) {
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(page.locator("header details")).not.toHaveAttribute("open", "");
    await menu.click();
  }
  await page.getByRole("navigation",{name:"Principal"}).getByText("Oficinas").click();
  await expect(page).toHaveURL(/\/oficinas$/);
});

test("perfil extremo e retorno ao planejador", async ({page}) => {
  await page.goto("/calculadoras");
  const km = page.getByRole("slider",{name:/Distância/});
  await km.press("Home");
  await page.getByRole("slider",{name:/Subida/}).press("End");
  await expect(page.getByText("Confira a distância e a subida")).toBeVisible();
  await expect(page.getByText("Tempo pedalando")).toHaveCount(0);
  await km.press("End");
  await expect(page.getByText("Tempo pedalando")).toBeVisible();
});

test("conta exige e-mail válido e aceite, sem disparo", async ({page}) => {
  await page.goto("/entrar");
  await page.getByText("Criar uma conta",{exact:true}).click();
  const email = page.getByLabel("E-mail",{exact:true});
  await email.fill("invalido");
  expect(await email.evaluate(e => (e as HTMLInputElement).validity.typeMismatch)).toBe(true);
  await expect(page.getByRole("checkbox")).toHaveJSProperty("required",true);
  await page.getByText("Esqueci a senha",{exact:true}).click();
  await expect(page.getByText("Enviar link",{exact:true})).toBeVisible();
});

test("garagem local e revisão", async ({page}) => {
  await page.goto("/garagem");
  await page.getByText("Adicionar bicicleta",{exact:true}).click();
  await page.getByLabel("Como você chama a bike").fill("QA local");
  await page.getByLabel("Quilometragem hoje").fill("1200");
  await page.getByText("Salvar bicicleta",{exact:true}).click();
  await expect(page.getByRole("heading",{name:"QA local"})).toBeVisible();
  await page.reload();
  await page.getByLabel("Quilometragem",{exact:true}).fill("1450");
  await page.getByText("Atualizar",{exact:true}).click();
  await expect(page.getByText("Passou 50 km",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:/Marcar como feito: Limpar/}).click();
  await expect(page.getByText("Passou 50 km",{exact:true})).toHaveCount(0);
});

test("revista abre artigos vinculados",async ({page,request})=>{
  await page.goto("/revista");
  const urls = await page.locator('main a[href^="/revista/"]').evaluateAll(as=>[...new Set(as.map(a=>(a as HTMLAnchorElement).href))]);
  expect(urls.length).toBeGreaterThan(0);
  for(const url of urls) expect((await request.get(url)).status(),url).toBe(200);
});

for(const path of ["/","/entrar","/oficinas","/calculadoras"]) test("acessibilidade " + path,async ({page})=>{
  await page.goto(path);
  const {violations} = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});
