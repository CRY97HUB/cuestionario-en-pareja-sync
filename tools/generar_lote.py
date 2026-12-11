#!/usr/bin/env python3
"""Genera el lote nuevo de temas de un año: themes-<año>.js.

Cada año lleva un lote nuevo de temas (365 en año común, 366 en
bisiesto), generado a partir de temas que no se usaron en años
anteriores. El lote queda en orden de día: la posición N del array
es el tema del día N del año (0 = 1 de enero).

Uso:
    python3 generar_lote.py 2027
    python3 generar_lote.py 2027 tools/temas_2027.py NUEVOS_TEMAS_2027

- Lee los temas nuevos del módulo indicado (por defecto, el del año).
- Descarta los que ya estén en el banco base (themes.js) o en lotes
  de años anteriores (manifest tools/lotes.json).
- Los baraja con la semilla del año (determinista) y toma los
  primeros 365 o 366, según el año sea bisiesto o no.
- Escribe themes-<año>.js y actualiza tools/lotes.json.
- Si no hay temas nuevos suficientes, falla sin escribir nada.
"""
import hashlib
import json
import random
import re
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE / "tools"))

from generar_temas import TEMPLATES  # noqa: E402


def is_leap(year):
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)


def seed_for(text):
    return int(hashlib.sha256(text.encode("utf-8")).hexdigest()[:8], 16)


def build_theme(topic, year):
    rng = random.Random(seed_for(f"{year}:{topic}"))
    chosen = rng.sample(TEMPLATES, 10)
    questions = []
    for q, opts in chosen:
        text = q.format(t=topic.lower())
        text = text.replace("de el ", "del ").replace("a el ", "al ")
        o = opts[:]
        rng.shuffle(o)
        questions.append({"q": text, "o": o})
    return {"name": topic, "questions": questions}


def main():
    year = int(sys.argv[1])
    module_name = sys.argv[2] if len(sys.argv) > 2 else f"temas_{year}"
    var_name = sys.argv[3] if len(sys.argv) > 3 else f"NUEVOS_TEMAS_{year}"
    module = __import__(module_name)
    new_topics = list(getattr(module, var_name))

    # Temas ya usados: banco base + lotes de años anteriores.
    used = set()
    base_text = (BASE / "themes.js").read_text(encoding="utf-8")
    used.update(re.findall(r'"name":\s*"([^"]+)"', base_text))
    manifest_path = BASE / "tools" / "lotes.json"
    manifest = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for info in manifest.values():
        used.update(info.get("themes", []))

    fresh, seen = [], set()
    for t in new_topics:
        if t in used or t in seen:
            continue
        seen.add(t)
        fresh.append(t)

    need = 366 if is_leap(year) else 365
    if len(fresh) < need:
        print(f"FALTAN TEMAS NUEVOS: hay {len(fresh)} y hacen falta {need}. "
              f"Añade más temas a {module_name}.py y vuelve a intentarlo.")
        sys.exit(1)

    rng = random.Random(year)  # barajado del lote con la semilla del año
    rng.shuffle(fresh)
    chosen = fresh[:need]
    themes = [build_theme(t, year) for t in chosen]

    # Validación
    names = [th["name"] for th in themes]
    assert len(names) == len(set(names)) == need
    for th in themes:
        assert len(th["questions"]) == 10
        for q in th["questions"]:
            assert q["q"] and len(q["o"]) == 4

    out = BASE / f"themes-{year}.js"
    body = ('"use strict";\n'
            f"// Lote nuevo de temas del año {year} ({need} temas, uno por día).\n"
            f"// Generado con tools/generar_lote.py; no editar a mano.\n"
            "// La posición N es el tema del día N del año (0 = 1 de enero).\n"
            "module.exports = "
            + json.dumps(themes, ensure_ascii=False, indent=2) + ";\n")
    out.write_text(body, encoding="utf-8")

    manifest[str(year)] = {"themes": names, "count": need}
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")
    print(f"Lote {year}: {need} temas nuevos en {out.name} "
          f"(bisiesto: {is_leap(year)}; temas nuevos sobrantes: {len(fresh) - need})")


if __name__ == "__main__":
    main()
