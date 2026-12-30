import { test, expect } from "@playwright/test";

test("municipalidades, Enter, CEP, limpeza e indisponibilidade", async ({page}) => {
  const sp = { cidade: "São Paulo", uf: "SP", lat: -23.5, lon: -46.6, lojas: 10 };
  const cidades = [sp, {...sp,cidade:"São Paulo/SP",lojas:1}, {...sp,cidade:"Jacareí",lat:-23.3}];
  await page.route("**/rpc/cidades_com_lojas", r => r.fulfill({json:cidades}));
  await page.route("**/rpc/perto", r => r.fulfill({json: r.request().postDataJSON().p_lat === sp.lat ?
    [{osm_id:"node/1",nome:"Ponto controle QA",lat:sp.lat,lon:sp.lon,km:1}] : []}));
  await page.route("https://overpass.private.coffee/**", r => r.abort());
  await page.route("https://viacep.com.br/**",r => r.fulfill({json:{localidade:"São Paulo",uf:"SP"}}));
  await page.goto("/oficinas");
  const campo = page.getByRole("textbox",{name:"Cidade e estado"});
  const seletor = page.getByRole("combobox",{name:"Ou escolha a cidade"});
  await expect(seletor.locator("option")).toHaveCount(3);
  await campo.fill("Sao Paulo");
  await campo.press("Enter");
  const ponto = page.getByText("Ponto controle QA");
  await expect(ponto).toBeVisible();
  await expect(seletor).toHaveValue("São Paulo, SP");
  await campo.fill("Jacareí, SP");
  await page.getByRole("button",{name:"Buscar",exact:true}).click();
  await expect(page.getByText(/mapa complementar está indisponível/)).toBeVisible();
  await expect(ponto).toHaveCount(0);
  await expect(page.getByText("Buscar no Google Maps")).toHaveAttribute("href",/Jacare%C3%AD/);
  await campo.fill("01001-000");
  await campo.press("Enter");
  await expect(ponto).toBeVisible();
  await page.getByRole("button",{name:"Limpar",exact:true}).click();
  await expect(seletor).toHaveValue("");
  await expect(ponto).toHaveCount(0);
  await campo.fill("1234");
  await campo.press("Enter");
  await expect(page.getByText(/Informe o município/)).toBeVisible();
});

test("resposta antiga não pode reocupar a lista", async ({page}) => {
  const cidades = ["São Paulo","Jacareí"].map((cidade,i)=>({cidade,uf:"SP",lat:-23-i,lon:-46,lojas:1}));
  await page.route("**/rpc/cidades_com_lojas", r=>r.fulfill({json:cidades}));
  let liberar;
  const espera = new Promise(resolve => {liberar = resolve});
  await page.route("**/rpc/perto", async r=>{
    const lat = r.request().postDataJSON().p_lat;
    if (lat === -23) await espera;
    await r.fulfill({json:[{osm_id:"node/1",nome:lat === -23 ? "QA anterior":"QA atual",lat,lon:-46,km:1}]});
  });
  await page.goto("/oficinas");
  const seletor = page.getByRole("combobox",{name:"Ou escolha a cidade"});
  const primeira = page.waitForRequest("**/rpc/perto");
  await seletor.selectOption("São Paulo, SP");
  await primeira;
  await seletor.selectOption("Jacareí, SP");
  await expect(page.getByText("QA atual")).toBeVisible();
  liberar();
  await expect(page.getByText("QA anterior")).toHaveCount(0);
  await expect(seletor).toHaveValue("Jacareí, SP");
});

for(const path of ["eventos","grupos","trilhas"]) test("Enter filtra diretório e referências em " + path,async ({page})=>{
  await page.route("**/rpc/cidades_com_lojas", r=>r.fulfill({json:[]}));
  await page.route("https://overpass.private.coffee/**", r=>r.abort());
  await page.goto("/"+path);
  const campo = page.getByRole("textbox",{name:"Cidade e estado"});
  await expect(page.getByText(/Referências públicas em todo o Brasil/)).toBeVisible();
  await campo.fill("São Paulo");
  await campo.press("Enter");
  await expect(page.getByRole("heading",{name:/Diretório de .*São Paulo/})).toBeVisible();
  await expect(page.getByText(/Referências públicas em São Paulo|Sem referências para esta busca/)).toBeVisible();
});
