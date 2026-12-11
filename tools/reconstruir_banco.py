#!/usr/bin/env python3
"""Reconstruye los dos bancos con temas de pareja únicamente.

Regla de CRY973R: todos los temas tienen que hacer alusión a temas
de pareja. Este script toma la lista de tools/temas_pareja.py, la
baraja con semilla fija (2026), y reparte:
  - primeros 369 -> banco base (themes.js), para 2026;
  - siguientes 365 -> lote de 2027 (themes-2027.js), en orden de día.
Actualiza también tools/lotes.json con el lote nuevo de 2027.

Uso:  python3 reconstruir_banco.py

Comprueba antes de escribir nada:
  - que no haya duplicados;
  - que cada tema lleve una marca de pareja explícita
    (pareja, juntos, nuestro/a, nos, amor, boda, cita, aniversario,
    beso, abrazo, familia, hogar, matrimonio, novio/a, esposo/a,
    casar, relación, romántic, intimidad, cariño, compañero/a...);
  - que cada tema tenga 10 preguntas y 4 opciones por pregunta.
"""
import json
import random
import re
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE / "tools"))

from generar_lote import build_theme  # noqa: E402  (semilla por año y tema)
from temas_pareja import TEMAS_PAREJA  # noqa: E402

MARCA_PAREJA = re.compile(
    r"(pareja|juntos|juntas|nuestr|nos\b|nosotros|nosotras|amor|boda|cita"
    r"|aniversario|beso|abrazo|familia|hogar|matrimonio|novi[oa]|espos"
    r"|casar|relaci.n|rom.ntic|intimidad|cari.o|compa.er|de la mano"
    r"|los dos|ambos|arnos\b|ernos\b|irnos\b)",
    re.IGNORECASE,
)


def write_themes(path, themes, header):
    body = ('"use strict";\n' + header +
            "module.exports = " +
            json.dumps(themes, ensure_ascii=False, indent=2) + ";\n")
    path.write_text(body, encoding="utf-8")


def main():
    seen, temas = set(), []
    for t in TEMAS_PAREJA:
        if t in seen:
            continue
        seen.add(t)
        temas.append(t)
    print(f"Temas de pareja en la lista: {len(temas)} "
          f"({len(TEMAS_PAREJA) - len(temas)} duplicados descartados)")

    sin_marca = [t for t in temas if not MARCA_PAREJA.search(t)]
    if sin_marca:
        print("TEMAS SIN MARCA DE PAREJA (hay que reformularlos):")
        for t in sin_marca:
            print("  - " + t)
        sys.exit(1)

    need_base, need_2027 = 369, 365
    if len(temas) < need_base + need_2027:
        print(f"FALTAN TEMAS: hay {len(temas)} y hacen falta "
              f"{need_base + need_2027}.")
        sys.exit(1)

    rng = random.Random(2026)  # reparto determinista
    rng.shuffle(temas)
    base_names = temas[:need_base]
    batch_names = temas[need_base:need_base + need_2027]
    assert not set(base_names) & set(batch_names)

    base = [build_theme(t, 2026) for t in base_names]
    batch = [build_theme(t, 2027) for t in batch_names]
    for th in base + batch:
        assert len(th["questions"]) == 10
        for q in th["questions"]:
            assert q["q"] and len(q["o"]) == 4

    write_themes(
        BASE / "themes.js", base,
        "// Banco de temas de pareja (369 temas, uno por día sin repetir\n"
        "// dentro del año: cada año tiene su propio orden barajado).\n"
        "// Generado con tools/reconstruir_banco.py; no editar a mano.\n")
    write_themes(
        BASE / "themes-2027.js", batch,
        "// Lote nuevo de temas de pareja del año 2027 (365 temas, uno por día).\n"
        "// Generado con tools/reconstruir_banco.py; no editar a mano.\n"
        "// La posición N es el tema del día N del año (0 = 1 de enero).\n")

    manifest_path = BASE / "tools" / "lotes.json"
    manifest = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["2027"] = {"themes": batch_names, "count": need_2027}
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")

    print(f"Banco base: {len(base)} temas de pareja en themes.js")
    print(f"Lote 2027: {len(batch)} temas de pareja en themes-2027.js")
    print(f"Sobrantes para años futuros: {len(temas) - need_base - need_2027}")
    print("Muestras del banco base:", ", ".join(base_names[:5]))
    print("Muestras del lote 2027:", ", ".join(batch_names[:5]))


if __name__ == "__main__":
    main()
