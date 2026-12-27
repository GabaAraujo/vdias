# Frontend V.DIAS

Cópia local extraída do Index `R4.8.45-RC2` e da Central de Contratos.

- `html/index.html` — painel
- `html/contrato.html` — Central de Contratos
- `css/painel.css` — estilos do painel, na ordem original
- `css/contrato.css` — estilos da Central
- `js/` — runtime, boot de referência e scripts finais

Para abrir só a interface:

```bash
python3 -m http.server 8765
```

Depois: `http://127.0.0.1:8765/frontend/html/index.html`

Login e dados dependem de `google.script.run` no Apps Script. Esta pasta ainda não é um aplicativo independente.
