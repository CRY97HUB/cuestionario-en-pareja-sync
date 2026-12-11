#!/usr/bin/env python3
"""Auditoría de los temas del cuestionario en pareja (Fase 2, punto 9).

Revisa todos los lotes mensuales (2026-12 escrito a mano y 2027
generado) y detecta:
  - errores de estructura: preguntas sin 10, respuestas sin 4,
    vacías, repetidas dentro de una pregunta, preguntas repetidas
    dentro de un tema, temas repetidos entre lotes;
  - preguntas que no mencionan su tema (solo lotes generados;
    diciembre 2026 está escrito a mano y trata del tema sin
    repetir su nombre literal);
  - temas sin marca de pareja en el nombre;
  - errores de concordancia: el tema en plural como sujeto de un
    verbo en singular ("¿Qué tiene Nuestros veranos juntos...?",
    "¿Qué hacen si Nuestros ahijados necesita ayuda?");
  - respuestas genéricas: cuenta cuántas veces aparece cada
    respuesta en todos los temas y avisa de las que se repiten
    demasiado ("Todo", "Un detalle"...).

Uso: python3 tools/auditar_temas.py
Sale con 1 si hay errores; las respuestas genéricas son avisos.
"""

import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent

MARCAS_PAREJA = [
    "pareja", "juntos", "nuestro", "nuestra", "nuestros", "nuestras",
    "nos ", "nosotros", "amor", "novio", "esposo", "esposa", "boda",
    "aniversario", "matrimonio", "romántic", "en pareja", "los dos",
]

# (patrón con el verbo en singular, forma en plural) para temas en
# plural ("Nuestros/Nuestras ..."), donde el tema es el sujeto.
CONCORDANCIA = [
    (r"¿Qué tiene (.+) de especial\?", "tienen"),
    (r"¿Qué les hace sonreír de (.+)\?", "hacen"),
    (r"¿Qué les da risa de (.+)\?", "dan"),
    (r"¿Qué les da más ilusión de (.+)\?", "dan"),
    (r"¿Qué les da miedo de (.+)\?", "dan"),
    (r"¿Qué les hace sentir (.+)\?", "hacen"),
    (r"¿Qué hacen si (.+) necesita ayuda\?", "necesitan"),
    (r"¿Qué hacen si (.+) no sale como esperaban\?", "salen"),
    (r"¿Qué les recuerda (.+)\?", "recuerdan"),
]

GENERicas = {"todo", "un detalle", "todo lo posible", "lo que surja",
             "siempre", "todos", "todo, de principio a fin"}


def cargar_lote_js(ruta):
    r = subprocess.run(
        ["node", "-e",
         "console.log(JSON.stringify(require(process.argv[1])))",
         str(ruta)],
        capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"No se pudo cargar {ruta}: {r.stderr.strip()}")
    return json.loads(r.stdout)


def es_plural(tema):
    return tema.startswith(("Nuestros ", "Nuestras "))


def main():
    errores = []
    avisos = []
    freq_opciones = Counter()
    total_temas = 0
    total_preguntas = 0
    vistos = {}

    for f in sorted(ROOT.glob("themes-*.js")):
        m = re.match(r"themes-(\d{4})-(\d{2})\.js$", f.name)
        if not m:
            continue
        datos = cargar_lote_js(f)
        generado = f.name != "themes-2026-12.js"
        for tema in datos["themes"]:
            total_temas += 1
            nombre = tema["name"]
            if nombre in vistos:
                errores.append(f"Tema repetido: {nombre} "
                               f"({vistos[nombre]} y {f.name})")
            vistos[nombre] = f.name
            if not any(marca in nombre.lower() for marca in MARCAS_PAREJA):
                errores.append(f"{nombre}: sin marca de pareja en el nombre")
            preguntas = tema["questions"]
            if len(preguntas) != 10:
                errores.append(f"{nombre}: {len(preguntas)} preguntas")
            vistas_q = set()
            for preg in preguntas:
                total_preguntas += 1
                q = preg["q"]
                ops = preg["o"]
                if q in vistas_q:
                    errores.append(f"{nombre}: pregunta repetida «{q[:50]}…»")
                vistas_q.add(q)
                if len(ops) != 4:
                    errores.append(f"{nombre}: «{q[:40]}…» tiene "
                                   f"{len(ops)} respuestas")
                if len(set(o.lower() for o in ops)) != len(ops):
                    errores.append(f"{nombre}: respuestas repetidas en "
                                   f"«{q[:40]}…»")
                for o in ops:
                    if not o or not o.strip():
                        errores.append(f"{nombre}: respuesta vacía en "
                                       f"«{q[:40]}…»")
                    freq_opciones[o] += 1
                if "  " in q or q != q.strip():
                    errores.append(f"{nombre}: espacios raros en «{q[:50]}…»")
                # La plantilla universal "Si pasaran un día entero de
                # {t}, ¿qué harían primero?" empieza por "Si", no por
                # "¿": vale si contiene "¿" y termina en "?".
                if not ("¿" in q and q.endswith("?")):
                    errores.append(f"{nombre}: pregunta sin ¿? «{q[:50]}…»")
                if generado and nombre not in q:
                    errores.append(f"{nombre}: la pregunta «{q[:50]}…» "
                                   f"no menciona el tema")
                if es_plural(nombre):
                    for patron, plural in CONCORDANCIA:
                        # El sujeto tiene que ser el tema mismo: la
                        # plantilla con el nombre literal. Así no se
                        # marca "si la cena no sale" (sujeto "la cena").
                        patron_tema = patron.replace(
                            "(.+)", re.escape(nombre))
                        if re.search(patron_tema, q):
                            errores.append(
                                f"{nombre}: concordancia, «{q}» "
                                f"debería llevar «{plural}»")
                n_gen = sum(1 for o in ops if o.lower() in GENERicas)
                if n_gen >= 2:
                    avisos.append(f"{nombre}: «{q[:45]}…» tiene "
                                  f"{n_gen} respuestas genéricas")

    print(f"Temas: {total_temas} (únicos: {len(vistos)}), "
          f"preguntas: {total_preguntas}")
    print(f"Errores: {len(errores)}")
    for e in errores:
        print("  ERROR:", e)
    print(f"Avisos de respuestas genéricas: {len(avisos)}")
    for a in avisos[:15]:
        print("  aviso:", a)
    if len(avisos) > 15:
        print(f"  ... y {len(avisos) - 15} más")
    print("Respuestas más repetidas en todos los temas:")
    for opcion, n in freq_opciones.most_common(15):
        print(f"  {n:5d}  {opcion!r}")
    sys.exit(1 if errores else 0)


if __name__ == "__main__":
    main()
