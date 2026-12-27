#!/usr/bin/env python3
"""Monta a pasta public/ do Firebase Hosting a partir de frontend/."""
from pathlib import Path
import shutil

ROOT = Path("/home/gabriel/Documentos/Dias Projeto")
FRONTEND = ROOT / "frontend"
PUBLIC = ROOT / "hosting" / "public"


def rewrite(html: str) -> str:
    return (
        html.replace('href="../css/', 'href="/css/')
        .replace('src="../js/', 'src="/js/')
    )


def main() -> None:
    if PUBLIC.exists():
        shutil.rmtree(PUBLIC)
    (PUBLIC / "css").mkdir(parents=True)
    (PUBLIC / "js").mkdir(parents=True)

    shutil.copy2(FRONTEND / "css" / "painel.css", PUBLIC / "css" / "painel.css")
    shutil.copy2(FRONTEND / "css" / "vdias-ds.css", PUBLIC / "css" / "vdias-ds.css")
    shutil.copy2(FRONTEND / "css" / "contrato.css", PUBLIC / "css" / "contrato.css")
    shutil.copy2(FRONTEND / "sw-api-teste.js", PUBLIC / "sw-api-teste.js")
    for src in (FRONTEND / "js").glob("*.js"):
        shutil.copy2(src, PUBLIC / "js" / src.name)

    index = rewrite((FRONTEND / "html" / "index.html").read_text(encoding="utf-8"))
    contrato = rewrite((FRONTEND / "html" / "contrato.html").read_text(encoding="utf-8"))
    (PUBLIC / "index.html").write_text(index, encoding="utf-8")
    (PUBLIC / "contrato.html").write_text(contrato, encoding="utf-8")
    print("hosting public ready", PUBLIC)


if __name__ == "__main__":
    main()
