# Android web parity
Inventory from main repository tree. Route existence does not establish working functionality or public availability. Audit each route, auth, data source and feature flag before release. Preserve disabled features (especially community) until explicitly approved for launch.

| Web route | Android destination |
|---|---|
| / | Home |
| /entrar | Shared login |
| /garagem | Shared garage and maintenance |
| /oficinas, /local/[id] | Nearby workshops, detail, service and price comparison where available |
| /achar-bike | Bike finder |
| /loja, /ir/[slug] | Store and affiliate links |
| /usadas, /usadas/[id], /usadas/anunciar | Used bikes, detail, listing |
| /aluguel | Rental |
| /trilhas | Trails |
| /grupos, /eventos | Groups and events |
| /comunidade, /comunidade/[id] | Community, respect launch flags |
| /furtos, /furtos/[id], /furtos/registrar | Theft reports, privacy and moderation |
| /protecao | Protection and insurance |
| /radar | Radar |
| /calculadoras | Calculators |
| /revista, /revista/[slug] | Magazine |
| /ai4nexo | AI assistant, respect availability |
| /parceiros, /founders | Partner onboarding |
| /controle | Inspect role requirements; never expose admin data to regular users |
| /privacidade, /termos | Legal and privacy |

Native workshop search: opt-in foreground location or manual city/CEP, distance sort, list/map, verified data and freshness, service filters, directions and contact. No fabricated prices or bookings. Garage: same authenticated bike IDs and history across devices, idempotent GPS ride sync, per-component maintenance intervals and service logs. Acceptance: cross-device login, garage updates without duplicates, location denial fallback, access control, feature flag parity, offline handling. No production database or main branch changes in this commit.