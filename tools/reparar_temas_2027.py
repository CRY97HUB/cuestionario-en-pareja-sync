#!/usr/bin/env python3
"""Repara los lotes de 2027 con las plantillas corregidas (Fase 2, punto 9).

Regenera SOLO las preguntas de cada tema ya existente: mismo nombre
(salvo los 6 renombres de la auditoría), misma categoría, misma
semilla. Con las plantillas de tools/plantillas_pareja.py ya
corregidas, cada tema queda con las mismas plantillas elegidas
que antes, pero con la concordancia en plural arreglada, sin
preguntas repetidas y sin las respuestas genéricas ("Todo",
"Un detalle"). No toca diciembre de 2026 (escrito a mano).

También actualiza los nombres renombrados en tools/lotes.json.

Uso: python3 tools/reparar_temas_2027.py
Después, comprobar con:
    python3 tools/auditar_temas.py
    python3 tools/generar_lote_mensual.py --verify
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent

sys.path.insert(0, str(HERE))
from generar_lote_mensual import construir_tema, categorizar, cargar_lote_js

RENOMBRES = {
    "Las fiestas con la familia": "Nuestras fiestas con la familia",
    "Las reuniones familiares": "Nuestras reuniones familiares",
    "Amistad y familia": "Nuestra amistad y familia",
    "La familia de cada uno": "La familia de los dos",
    "Perdonarnos": "Perdonarnos en pareja",
    "Los amigos de cada uno de nosotros": "Los amigos de los dos",
}


def main():
    total_cambios = 0
    renombrados = []
    for f in sorted(ROOT.glob("themes-2027-*.js")):
        m = re.match(r"themes-(\d{4})-(\d{2})\.js$", f.name)
        anno, mes = int(m.group(1)), int(m.group(2))
        datos = cargar_lote_js(str(f.resolve()))
        temas = []
        cambios = 0
        for tema in datos["themes"]:
            viejo = tema["name"]
            nuevo = RENOMBRES.get(viejo, viejo)
            if nuevo != viejo:
                renombrados.append((viejo, nuevo))
            rebuilt = construir_tema(
                nuevo, categorizar(nuevo), f"{anno}-{mes:02d}:{nuevo}")
            if rebuilt != tema:
                cambios += 1
            temas.append(rebuilt)
        n = len(temas)
        cabecera = (
            '"use strict";\n'
            f"// Lote mensual: {mes:02d}/{anno} ({n} temas, uno por día).\n"
            "// Temas de pareja, sin repeticiones en ningún mes ni año.\n"
            "// Generado con tools/generar_lote_mensual.py; no editar a mano.\n"
        )
        cuerpo = json.dumps(
            {"year": anno, "month": mes, "startDay": 1, "themes": temas},
            ensure_ascii=False, indent=2,
        )
        f.write_text(cabecera + f"module.exports = {cuerpo};\n",
                     encoding="utf-8")
        total_cambios += cambios
        print(f"{f.name}: {n} temas, {cambios} con preguntas cambiadas")
    man = ROOT / "tools" / "lotes.json"
    datos_man = json.loads(man.read_text(encoding="utf-8"))
    for clave, info in datos_man.items():
        if isinstance(info, dict) and "themes" in info:
            info["themes"] = [RENOMBRES.get(t, t) for t in info["themes"]]
    man.write_text(json.dumps(datos_man, ensure_ascii=False, indent=2) + "\n",
                   encoding="utf-8")
    print("Renombres aplicados:", len(renombrados))
    for viejo, nuevo in renombrados:
        print(f"  {viejo!r} -> {nuevo!r}")
    print("Temas con preguntas cambiadas en total:", total_cambios)


if __name__ == "__main__":
    main()
