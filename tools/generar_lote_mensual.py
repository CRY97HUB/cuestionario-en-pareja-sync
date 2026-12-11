#!/usr/bin/env python3
"""Genera los lotes MENSUALES de temas del cuestionario en pareja.

Reglas de CRY973R (2026-12-10):
- Todos los temas aluden a temas de pareja.
- Cada mes lleva tantos temas como días tenga ese mes
  (31, 28/29, 30...). Se generan por lotes, un archivo por mes:
  themes-YYYY-MM.js con {year, month, startDay, themes}.
- Ningún tema se repite en ningún caso: ni dentro de un mes, ni
  entre meses, ni entre años. Ni siquiera casi-duplicados dentro del
  mismo año (misma firma de palabras clave).
- Preguntas y respuestas coherentes con el tema: cada tema pertenece
  a una categoría y solo recibe plantillas de su categoría
  (tools/plantillas_pareja.py) más 3 universales.

Uso:
    python3 tools/generar_lote_mensual.py 2027        # todo el año
    python3 tools/generar_lote_mensual.py 2027 3      # solo marzo
    python3 tools/generar_lote_mensual.py --verify    # solo verifica

El manifiesto tools/lotes.json guarda, por mes, los temas usados.
"""

import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent

sys.path.insert(0, str(HERE))
from temas_pareja import TEMAS_PAREJA
from plantillas_pareja import UNIVERSALES, CATEGORIAS, concordar

# Temas que no se generan con plantillas, porque las plantillas
# sonarían mal con ellos (hipótesis imposibles, dinero, salud,
# sentimientos abstractos). Se pueden recuperar a mano si se quiere.
EXCLUIR_SUB = [
    "celos", "estrés", "deudas", "impuestos", "peso", "sueldo",
    "cuentas", "banco", "tarjeta", "médico", "dentista", "farmacia",
    "vitaminas", "límites", "respeto", "honestidad", "lealtad",
    "empatía", "paciencia", "gratitud", "confianza",
]
EXCLUIR_EXACTO = {
    "Lo que más nos gusta del otro",
    "Lo que nos enamoró",
    "Nuestro apoyo",
    "Ganar la lotería juntos",
    "Ser famosos juntos",
    "Vivir en París juntos",
    "Tener un restaurante juntos",
    "Ser superhéroes en pareja",
    "Viajar en el tiempo juntos",
    "Tener una banda juntos",
    "Vivir en una isla juntos",
    "Ser millonarios juntos",
    "Poder volar juntos",
    "Vivir en el campo juntos",
    "Vivir en la ciudad juntos",
    "Tener una casa en la playa juntos",
    "Tener un yate juntos",
    "Ser invisibles juntos",
    "Leernos la mente",
    "Cambiar de cuerpo entre nosotros",
    "Ser de otra época juntos",
    "Vivir en el futuro juntos",
    "Tener poderes juntos",
    "Ser reyes juntos",
    "Tener una granja juntos",
    "Ser espías juntos",
    "Explorar el espacio juntos",
    "Vivir bajo el mar juntos",
    "Ser influencers juntos",
    "Ser cantantes famosos juntos",
}

# Palabras clave por categoría, en el orden en que se comprueban.
# La primera coincidencia gana.
CLAVES = [
    ("celebracion", [
        "navidad", "año nuevo", "san valentín", "cumpleaños", "halloween",
        "aniversario", "fiesta", "boda", "brindis", "reyes", "semana santa",
        "carnaval", "oktoberfest", "despedida", "nochebuena", "uvas",
        "fuegos artificiales", "árbol de navidad", "pesebre", "rosca",
        "muertos", "acción de gracias",
    ]),
    ("futuro", [
        "planes", "futuro", "luna de miel", "jubil", "envejecer", "metas",
        "proyectos", "compromiso", "pedida", "anillo de compromiso",
        "negocio", "emprend", "vivir en otro", "comprar una casa",
        "sueños", "bodas de plata", "bodas de oro", "primer apartamento",
        "plan a cinco", "plan a diez",
    ]),
    ("recuerdo", [
        "primera", "recuerdos", "fotos", "álbum", "anécdotas", "historia",
        "conocimos", "reconcili", "primeras veces", "logros", "mejor día",
        "peor día", "momentos favoritos", "día favorito", "mes favorito",
        "año favorito", "mejor viaje", "mejor fin de semana",
        "mejores vacaciones", "mejor regalo", "mejor aniversario",
        "recuerdos favoritos", "álbum de fotos", "fotos favoritas",
        "historia de amor", "superado", "te quiero",
    ]),
    ("familia", [
        "familia", "padres", "hermanos", "hijos", "sobrinos", "abuelos",
        "amigos", "padrinos", "ahijados", "primos", "suegros", "cuñados",
        "mascota", "perro", "gato", "conejo", "loro", "tortuga", "peces",
        "hámster", "bebé", "gemelos", "pandilla", "veterinario",
    ]),
    ("sentimiento", [
        "amor", "cariño", "abrazos", "besos", "pasión", "ternura", "íntim",
        "cartas", "mensajes", "llamadas", "videollamadas", "disculpas",
        "perdon", "consol", "animarnos", "cuidarnos", "reconciliaciones",
        "perdones", "miradas", "complicidad", "química", "defectos",
        "secretos", "promesas", "apodos", "rituales", "tradiciones",
        "manías", "bromas", "sorpresas", "regalos", "notas", "detalles",
        "gestos", "silencio", "charlas", "conversaciones", "chistes",
        "risas", "tiempo a solas", "relaj", "brind", "celebr",
        "escribirnos", "tomarnos",
    ]),
    ("rutina", [
        "mañanas", "rutinas", "horarios", "dormir", "despertar",
        "presupuesto", "finanzas", "ahorrar", "ahorr", "gastos", "compras",
        "limpiar", "decorar", "mudanza", "mudar", "noches", "ducha",
        "baño", "siesta", "meditación", "yoga", "ejercicio", "dieta",
        "descanso", "sueño", "forma física", "gimnasio", "caminata",
        "respiración", "salud", "dinero", "trabajos", "profesiones",
        "trabajar",
    ]),
    ("actividad", None),  # verbos en infinitivo al inicio del tema
    ("comida", [
        "cocinar", "comida", "desayuno", "cena", "almuerzo", "merienda",
        "tacos", "paella", "asado", "sushi", "ramen", "pizza", "pasta",
        "postre", "helado", "vino", "cócteles", "chocolate", "té", "zumo",
        "brunch", "picnic", "recetas", "plato", "empanadas", "arepas",
        "tamales", "ceviche", "mole", "curry", "pho", "kimchi", "hummus",
        "falafel", "kebab", "hamburguesas", "frutas", "antojos",
        "parrillada", "café", "pastel",
    ]),
    ("lugar", [
        "casa", "hogar", "dormitorio", "sala", "balcón", "jardín",
        "terraza", "patio", "piscina", "jacuzzi", "despensa", "taller",
        "estudio", "oficina", "garaje", "ático", "sótano", "barrio",
        "vecinos", "sofá", "vacaciones", "viaje", "escapada", "crucero",
        "isla", "lago", "bosque", "desierto", "río", "pueblo", "ciudad",
        "país", "continente", "hotel", "camping", "spa", "viñedo",
        "castillo", "faro", "playa", "montaña",
        "estrellas", "luna", "maleta", "pasaporte", "billetes", "rincón",
        "lugar", "ruta", "parque", "bar", "mercado", "naturaleza", "cine",
        "museo", "teatro", "cocina", "restaurante",
    ]),
    ("gusto", [
        "favorito", "favorita", "soñado", "soñada", "superpoder",
        "personaje", "superhéroe", "princesa", "villano", "disfraz",
        "perfume", "ropa", "estilo", "peinado", "joya", "anillo", "reloj",
        "marca", "idioma", "acento", "meme", "emoji", "app", "color",
        "estación", "clima", "olor", "sabor", "plan", "equipo", "animal",
        "flor", "árbol", "coche", "destino", "trabajo", "profesión",
        "género", "banda", "discoteca", "autor", "novela", "documental",
        "reality", "comedia", "drama", "romántica", "terror", "acción",
        "misterio", "programa", "concurso", "cómic", "manga", "anime",
        "exposición", "festival", "obra", "ópera", "ballet", "galería",
        "cuento", "poema", "diario", "blog", "canal", "streamer",
        "videojuego", "juego", "cartas", "dominó", "ajedrez", "parchís",
        "karaoke", "concierto", "canción", "cantante", "actor", "actriz",
        "libro", "serie", "película", "música", "playlist", "baile",
        "salsa", "bachata", "merengue", "cumbia", "vals", "flamenco",
        "reguetón", "rock", "pop", "jazz", "rap", "trap", "indie", "disco",
        "himno", "club", "biblioteca", "arte", "tecnología", "gadgets",
    ]),
]

VERBOS_ACTIVIDAD = [
    "ver", "bailar", "cantar", "jugar", "hacer", "cocinar", "ir",
    "correr", "caminar", "nadar", "montar", "pescar", "acampar",
    "esquiar", "patinar", "aprender", "tomar", "leer", "escribir",
    "pintar", "meditar", "escuchar", "viajar", "vivir", "mudarnos",
    "casarnos", "pedir", "probar", "preparar", "salir", "emprender",
    "ganar", "abrir", "explorar", "disfrutar", "pasear", "mirar",
    "comprar", "escaparnos",
]

STOP = {
    "nuestro", "nuestra", "nuestros", "nuestras", "en", "de", "la",
    "el", "los", "las", "un", "una", "a", "con", "y", "juntos",
    "pareja", "favorito", "favorita", "favoritos", "favoritas",
}


def categorizar(tema):
    t = tema.lower()
    for cat, claves in CLAVES:
        if claves is None:
            primera = t.split()[0]
            if primera in VERBOS_ACTIVIDAD:
                return "actividad"
            continue
        if any(c in t for c in claves):
            return cat
    return "gusto"


def firma(tema):
    """Firma de palabras clave: dos temas con la misma firma son
    casi-duplicados y no pueden ir en el mismo año."""
    palabras = re.split(r"[^a-záéíóúñ]+", tema.lower())
    claves = sorted({p for p in palabras if len(p) > 3 and p not in STOP})
    return "|".join(claves)


def excluido(tema):
    if tema in EXCLUIR_EXACTO:
        return True
    t = tema.lower()
    return any(s in t for s in EXCLUIR_SUB)


def construir_tema(tema, categoria, semilla):
    """10 preguntas: 7 de la categoría + 3 universales, con las
    respuestas mezcladas. Todo con semilla, para que sea reproducible.
    Sin repetir la misma pregunta: "¿Qué les gustaría cambiar de {t}?"
    está en varias listas y salía dos veces en el mismo tema; al
    repetirse se toma la siguiente plantilla de la lista."""
    rng = random.Random(semilla)
    plantillas_cat = list(CATEGORIAS[categoria])
    rng.shuffle(plantillas_cat)
    plantillas_uni = list(UNIVERSALES)
    rng.shuffle(plantillas_uni)
    vistas = set()

    def tomar(lista, n):
        tomadas = []
        for pregunta, opciones in lista:
            q = concordar(pregunta.format(t=tema), tema)
            if q in vistas:
                continue
            vistas.add(q)
            tomadas.append((q, opciones))
            if len(tomadas) == n:
                break
        return tomadas

    elegidas = tomar(plantillas_cat, 7) + tomar(plantillas_uni, 3)
    rng.shuffle(elegidas)
    preguntas = []
    for i, (q, opciones) in enumerate(elegidas):
        ops = list(opciones)
        random.Random(f"{semilla}:{i}").shuffle(ops)
        preguntas.append({"q": q, "o": ops})
    return {"name": tema, "questions": preguntas}


def cargar_lote_js(ruta):
    """Carga un themes-YYYY-MM.js con Node y devuelve su objeto."""
    import subprocess
    r = subprocess.run(
        ["node", "-e",
         "console.log(JSON.stringify(require(process.argv[1])))",
         str(ruta)],
        capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"No se pudo cargar {ruta}: {r.stderr.strip()}")
    return json.loads(r.stdout)


def temas_usados():
    """Nombres de temas ya usados en archivos mensuales y en el
    manifiesto, y firmas usadas por año."""
    usados = set()
    firmas_por_anno = {}
    for f in sorted(ROOT.glob("themes-*.js")):
        m = re.match(r"themes-(\d{4})-(\d{2})\.js$", f.name)
        if not m:
            continue
        anno = int(m.group(1))
        datos = cargar_lote_js(f)
        for tema in datos["themes"]:
            n = tema["name"]
            usados.add(n)
            f_ = firma(n)
            if f_:
                firmas_por_anno.setdefault(anno, set()).add(f_)
    man = ROOT / "tools" / "lotes.json"
    if man.exists():
        try:
            datos = json.loads(man.read_text(encoding="utf-8"))
            for clave, info in datos.items():
                if isinstance(info, dict) and "themes" in info:
                    usados.update(info["themes"])
        except json.JSONDecodeError:
            pass
    return usados, firmas_por_anno


def dias_del_mes(anno, mes):
    if mes == 12:
        siguiente = (anno + 1, 1)
    else:
        siguiente = (anno, mes + 1)
    from datetime import date
    return (date(*siguiente, 1) - date(anno, mes, 1)).days


def generar_mes(anno, mes, usados, firmas_por_anno):
    n = dias_del_mes(anno, mes)
    rng = random.Random(anno * 100 + mes)
    candidatos = [t for t in TEMAS_PAREJA if not excluido(t)]
    rng.shuffle(candidatos)
    firmas = set(firmas_por_anno.get(anno, set()))
    elegidos = []
    categorias = {}
    for tema in candidatos:
        if len(elegidos) >= n:
            break
        if tema in usados:
            continue
        f_ = firma(tema)
        if f_ and f_ in firmas:
            continue
        elegidos.append(tema)
        if f_:
            firmas.add(f_)
        categorias[tema] = categorizar(tema)
    if len(elegidos) < n:
        raise SystemExit(
            f"No hay temas suficientes para {anno}-{mes:02d}: "
            f"faltan {n - len(elegidos)} (pool agotado o demasiados filtros)")
    temas = [
        construir_tema(tema, categorias[tema], f"{anno}-{mes:02d}:{tema}")
        for tema in elegidos
    ]
    ruta = ROOT / f"themes-{anno}-{mes:02d}.js"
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
    ruta.write_text(cabecera + f"module.exports = {cuerpo};\n",
                    encoding="utf-8")
    usados.update(elegidos)
    firmas_por_anno[anno] = firmas
    return elegidos, categorias


def guardar_manifiesto(manifiesto):
    ruta = ROOT / "tools" / "lotes.json"
    ruta.write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2)
                    + "\n", encoding="utf-8")


def leer_manifiesto():
    ruta = ROOT / "tools" / "lotes.json"
    if not ruta.exists():
        return {}
    try:
        datos = json.loads(ruta.read_text(encoding="utf-8"))
        return datos if isinstance(datos, dict) else {}
    except json.JSONDecodeError:
        return {}


def verificar():
    """Verifica todos los archivos mensuales: cuentas, unicidad
    global, 10 preguntas con 4 respuestas, y que cada pregunta
    mencione su tema."""
    errores = []
    todos = []
    for f in sorted(ROOT.glob("themes-*.js")):
        m = re.match(r"themes-(\d{4})-(\d{2})\.js$", f.name)
        if not m:
            continue
        anno, mes = int(m.group(1)), int(m.group(2))
        datos = cargar_lote_js(f)
        n = dias_del_mes(anno, mes)
        if datos.get("startDay", 1) == 1 and len(datos["themes"]) != n:
            errores.append(f"{f.name}: {len(datos['themes'])} temas, "
                           f"deberían ser {n}")
        for tema in datos["themes"]:
            todos.append(tema["name"])
            if len(tema["questions"]) != 10:
                errores.append(f"{tema['name']}: "
                               f"{len(tema['questions'])} preguntas")
            for preg in tema["questions"]:
                if len(preg["o"]) != 4:
                    errores.append(f"{tema['name']}: pregunta con "
                                   f"{len(preg['o'])} respuestas")
                if len(set(preg["o"])) != 4:
                    errores.append(f"{tema['name']}: respuestas repetidas "
                                   f"en «{preg['q'][:40]}…»")
                # Las preguntas de diciembre 2026 están escritas a mano:
                # tratan del tema sin repetir su nombre literal, así que
                # este chequeo solo vale para los lotes generados.
                if f.name == "themes-2026-12.js":
                    continue
                if tema["name"] not in preg["q"]:
                    errores.append(f"{tema['name']}: la pregunta "
                                   f"«{preg['q'][:50]}…» no menciona el tema")
    if len(todos) != len(set(todos)):
        vistos = {}
        for t in todos:
            vistos[t] = vistos.get(t, 0) + 1
        for t, c in vistos.items():
            if c > 1:
                errores.append(f"Tema repetido {c} veces: {t}")
    print(f"Temas en total: {len(todos)} (únicos: {len(set(todos))})")
    if errores:
        print(f"ERRORES ({len(errores)}):")
        for e in errores[:30]:
            print("  -", e)
        return False
    print("Verificación OK: cuentas, unicidad, 10 preguntas, 4 respuestas, "
          "cada pregunta menciona su tema.")
    return True


def main():
    args = sys.argv[1:]
    if args and args[0] == "--verify":
        sys.exit(0 if verificar() else 1)
    if not args:
        print(__doc__)
        sys.exit(1)
    anno = int(args[0])
    meses = [int(args[1])] if len(args) > 1 else list(range(1, 13))
    usados, firmas_por_anno = temas_usados()
    manifiesto = leer_manifiesto()
    # El lote de diciembre 2026 (escrito a mano) va al manifiesto.
    dec = ROOT / "themes-2026-12.js"
    if dec.exists() and "2026-12" not in manifiesto:
        datos = cargar_lote_js(dec)
        nombres = [t["name"] for t in datos["themes"]]
        manifiesto["2026-12"] = {
            "startDay": 11, "count": len(nombres), "themes": nombres,
        }
    total_cat = {}
    for mes in meses:
        elegidos, categorias = generar_mes(anno, mes, usados, firmas_por_anno)
        clave = f"{anno}-{mes:02d}"
        manifiesto[clave] = {
            "startDay": 1, "count": len(elegidos), "themes": elegidos,
        }
        for c in categorias.values():
            total_cat[c] = total_cat.get(c, 0) + 1
        print(f"{clave}: {len(elegidos)} temas "
              f"({', '.join(f'{c}={sum(1 for v in categorias.values() if v == c)}' for c in sorted(set(categorias.values())))})")
    guardar_manifiesto(manifiesto)
    print(f"Categorías en total: {total_cat}")
    print(f"Temas del pool sin usar: "
          f"{len(set(TEMAS_PAREJA)) - len(usados)}")
    print("Verificando…")
    sys.exit(0 if verificar() else 1)


if __name__ == "__main__":
    main()
