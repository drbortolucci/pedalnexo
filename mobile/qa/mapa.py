"""Desenha assets/mapa.json no Chromium e falha se a cartografia tiver erro."""
import json, sys
from playwright.sync_api import sync_playwright
style = open('mobile/app/src/main/assets/mapa.json').read()
page_html = """<link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet"><script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<body style="margin:0"><div id="m" style="width:412px;height:700px"></div><script>window.erros=[];window.m=new maplibregl.Map({container:'m',style:%s,center:%s,zoom:%s,pitch:%s,bearing:20,attributionControl:false});m.on('error',e=>erros.push(String(e.error)));m.once('idle',()=>window.pronto=true)</script>"""
views = {'mapa-rua': ([-46.6570, -23.5870], 15.5, 50), 'mapa-bairro': ([-46.6570, -23.5870], 13, 0), 'mapa-regiao': ([-46.0, -23.3], 9, 0)}
with sync_playwright() as p:
    page = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']).new_page(viewport={'width': 412, 'height': 700}, device_scale_factor=2)
    for name, (center, zoom, pitch) in views.items():
        page.goto('about:blank')
        page.set_content(page_html % (style, json.dumps(center), zoom, pitch))
        page.wait_for_function('window.pronto', timeout=60000)
        page.screenshot(path=f'{sys.argv[1]}/{name}.png')
        errors = page.evaluate('erros'); print(name, errors or 'sem erros')
        if errors: sys.exit(1)
