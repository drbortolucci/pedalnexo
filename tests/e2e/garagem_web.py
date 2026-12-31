"""Garagem do site com conta real, contra um Supabase local. Contas fictícias criadas na hora."""
import io, json, os, secrets, subprocess, urllib.error, urllib.request, uuid
from datetime import datetime, timedelta, timezone
from PIL import Image
from playwright.sync_api import expect, sync_playwright

API, SITE, ANON, SERVICE = "http://127.0.0.1:54321", "http://127.0.0.1:3000", os.environ["ANON_KEY"], os.environ["SERVICE_ROLE_KEY"]
SAIDA = "evidencias-web"; os.makedirs(SAIDA, exist_ok=True)
senha = secrets.token_hex(12); print(f"::add-mask::{senha}")
total = 0

def sql(q): return subprocess.run(["psql", os.environ["DB_URL"], "-qtAc", q], check=True, capture_output=True, text=True).stdout.strip()
def confere(nome, obtido, esperado):
    global total
    assert obtido == esperado, f"FALHA {nome}: esperado {esperado!r}, veio {obtido!r}"
    total += 1; print(f"OK {nome}: {obtido}")
def http(metodo, caminho, corpo=None, chave=SERVICE, token=None):
    r = urllib.request.Request(API + caminho, method=metodo, data=None if corpo is None else json.dumps(corpo).encode(), headers={"apikey": chave, "Authorization": f"Bearer {token or chave}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(r) as x: return x.status, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
def criar(email): return json.loads(http("POST", "/auth/v1/admin/users", {"email": email, "password": senha, "email_confirm": True})[1])["id"]
def foto(cor, nome):
    im = Image.new("RGB", (2400, 1600), cor); ex = im.getexif(); ex[0x010F] = "CameraTeste"; im.save(nome, exif=ex); return nome

ana, bia, bike, ped = criar("ana@exemplo.test"), criar("bia@exemplo.test"), str(uuid.uuid4()), str(uuid.uuid4())
agora = datetime.now(timezone.utc); inicio = agora - timedelta(minutes=30); iso = lambda d: d.strftime("%Y-%m-%dT%H:%M:%S.000Z")
dados = {"id": bike, "nome": "Bike de Teste", "tipo": "MTB", "km": 50, "kmEm": iso(agora - timedelta(days=1)), "serie": "", "feitas": {}, "historico": [], "em": iso(agora - timedelta(days=1))}
sql(f"insert into public.bicicletas (id, usuario_id, dados) values ('{bike}', '{ana}', '{json.dumps(dados)}')")
trajeto = [[-23.5845 - i * .001, -46.659 + (i % 5) * .0008, i * 30 + (300 if i > 10 else 0)] for i in range(21)]
sql(f"insert into public.pedaladas (id, usuario_id, bicicleta_id, inicio, fim, duracao_s, distancia_m, vel_max_ms, trajeto, origem, atualizado_em) values ('{ped}', '{ana}', '{bike}', '{iso(inicio)}', '{iso(agora)}', 1500, 12300, 9, '{json.dumps(trajeto)}', 'android', '{iso(agora)}')")
objetos = lambda: sql("select count(*) from storage.objects where bucket_id = 'garagem'")
versao = lambda: "".join(c for c in sql(f"select dados->>'fotoEm' from public.bicicletas where id = '{bike}'") if c.isdigit())

def entrar(pg, email):
    pg.goto(SITE + "/entrar"); pg.get_by_label("E-mail").fill(email); pg.get_by_label("Senha").fill(senha); pg.get_by_role("button", name="Entrar", exact=True).click()
    expect(pg.get_by_text(f"Você entrou como {email}")).to_be_visible(timeout=20000)

with sync_playwright() as p:
    nav = p.chromium.launch(); erros = []
    pg = nav.new_context(viewport={"width": 1280, "height": 900}).new_page(); pg.set_default_timeout(20000)
    pg.on("pageerror", lambda e: erros.append(str(e))); pg.on("console", lambda m: erros.append(m.text) if m.type == "error" and "Content Security" in m.text else None)
    try:
        entrar(pg, "ana@exemplo.test"); pg.goto(SITE + "/garagem"); cartao = pg.get_by_role("region", name="Bike de Teste"); expect(cartao).to_be_visible()
        expect(pg.get_by_label("Quilometragem")).to_have_value("62"); confere("quilometragem soma a pedalada do app", pg.get_by_label("Quilometragem").input_value(), "62")
        desafio = pg.get_by_role("region", name="Desafios de"); expect(desafio).to_contain_text("12,3 de 50 km"); expect(desafio).to_contain_text("1 de 4 dias"); confere("desafios do mês", True, True)
        cartao.get_by_text("Pedaladas (1)").click(); cartao.get_by_text("Ver percurso").click(); desenho = cartao.get_by_role("img", name="Desenho do percurso"); expect(desenho).to_be_visible()
        confere("percurso com um vão na pausa", desenho.locator("path").first.get_attribute("d").count("M"), 2)
        campo = cartao.locator("input[type=file]"); imagem = cartao.get_by_role("img", name="Foto de Bike de Teste")
        campo.set_input_files(foto((181, 48, 43), "/tmp/a.jpg")); expect(imagem).to_be_visible(); primeira = versao(); confere("foto enviada", objetos(), "1")
        cod, corpo = http("GET", f"/storage/v1/object/authenticated/garagem/{ana}/{bike}/{primeira}"); im = Image.open(io.BytesIO(corpo))
        confere("foto reduzida e sem metadados", (cod, max(im.size), len(im.getexif())), (200, 1600, 0))
        pg.reload(); expect(imagem).to_be_visible(); confere("foto volta ao recarregar", imagem.evaluate("e => e.naturalWidth"), 1600)
        pg.screenshot(path=f"{SAIDA}/garagem-desktop.png", full_page=True); pg.set_viewport_size({"width": 390, "height": 844})
        cartao.get_by_text("Pedaladas (1)").click(); cartao.get_by_text("Ver percurso").click(); expect(desenho).to_be_visible(); pg.screenshot(path=f"{SAIDA}/garagem-celular.png", full_page=True)
        confere("sem rolagem lateral no celular", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), True)
        campo.set_input_files(foto((11, 107, 70), "/tmp/b.jpg")); pg.wait_for_function("() => !document.body.innerText.includes('Guardando')"); expect(imagem).to_be_visible()
        confere("troca apaga a versão antiga", (objetos(), versao() != primeira), ("1", True))
        outra = nav.new_context().new_page(); entrar(outra, "bia@exemplo.test"); outra.goto(SITE + "/garagem"); expect(outra.get_by_text("Guardada na conta bia@exemplo.test")).to_be_visible()
        confere("outra conta não vê a bike", outra.get_by_text("Bike de Teste").count(), 0)
        tb = json.loads(http("POST", "/auth/v1/token?grant_type=password", {"email": "bia@exemplo.test", "password": senha}, ANON)[1])["access_token"]
        confere("outra conta não abre a foto", http("GET", f"/storage/v1/object/authenticated/garagem/{ana}/{bike}/{versao()}", None, ANON, tb)[0], 400)
        confere("foto não é pública", http("GET", f"/storage/v1/object/public/garagem/{ana}/{bike}/{versao()}", None, ANON)[0], 400)
        cartao.get_by_role("button", name="Tirar foto").click(); expect(imagem).to_have_count(0); expect(cartao.get_by_role("button", name="Adicionar foto")).to_be_enabled(); confere("tirar foto apaga o arquivo", objetos(), "0")
        # Limpeza: a conta some e o arquivo fica. A rotina encontra e a API do Storage apaga.
        campo.set_input_files(foto((246, 197, 22), "/tmp/c.jpg")); expect(imagem).to_be_visible(); expect(cartao.get_by_role("button", name="Trocar foto")).to_be_enabled()
        sem_uso = lambda: json.loads(http("POST", "/rest/v1/rpc/fotos_garagem_sem_uso", {})[1])
        sql("update storage.objects set created_at = now() - interval '2 days' where bucket_id = 'garagem'"); confere("foto em uso não entra na limpeza", sem_uso(), [])
        confere("conta comum não chama a limpeza", http("POST", "/rest/v1/rpc/fotos_garagem_sem_uso", {}, ANON, tb)[0], 403)
        confere("apagar a conta", http("DELETE", f"/auth/v1/admin/users/{ana}")[0], 200); lista = sem_uso(); confere("foto da conta apagada entra na limpeza", len(lista), 1)
        http("DELETE", "/storage/v1/object/garagem", {"prefixes": lista}); confere("limpeza apaga o arquivo", objetos(), "0")
        confere("bikes e pedaladas da conta apagadas", sql("select (select count(*) from public.bicicletas) + (select count(*) from public.pedaladas)"), "0")
        confere("sem erro de JavaScript nem bloqueio de segurança", erros, [])
    except BaseException:
        pg.screenshot(path=f"{SAIDA}/falha.png", full_page=True); print("FALHA tela:", pg.locator("main").inner_text()[:1500]); print("FALHA erros:", erros); raise
print(f"{total} verificações aprovadas")
