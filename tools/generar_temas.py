#!/usr/bin/env python3
"""Genera temas nuevos para el cuestionario en pareja a partir de
plantillas de preguntas y una lista de temas.

Cada tema generado tiene 10 preguntas distintas (elegidas de las
plantillas con una semilla fija por tema, así el resultado es
reproducible) y 4 opciones por pregunta. Los temas escritos a mano
siguen siendo el núcleo; estos amplían el banco para cubrir el año
sin repetir tema.

Uso:  python3 generar_temas.py
Escribe el bloque generado en themes_generados.js y lo mezcla en
themes.js (antes del cierre del array), sin tocar los temas que ya
había. Requiere que no haya duplicados con los nombres existentes.
"""
import hashlib
import json
import random
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent

# 36 plantillas: {t} se sustituye por el tema. Opciones genéricas pero
# con sentido para casi cualquier tema de pareja.
TEMPLATES = [
    ("Si pasaran un día entero de {t}, ¿qué harían primero?",
     ["Empezar bien temprano", "Planearlo juntos", "Improvisar sobre la marcha", "Invitar a alguien más"]),
    ("¿Qué es lo que más les gusta de {t}?",
     ["La calma que da", "Lo divertido que es", "Lo que nos enseña", "Compartirlo juntos"]),
    ("¿Cuánto tiempo dedicarían a {t}?",
     ["Una hora", "Toda una tarde", "Un fin de semana", "Cada día un rato"]),
    ("¿Con quién compartirían {t}?",
     ["Solo los dos", "Con la familia", "Con amigos", "Con quien se apunte"]),
    ("¿Qué recuerdo tienen de {t}?",
     ["Uno de la infancia", "Uno reciente", "Uno gracioso", "Uno que atesoramos"]),
    ("¿Qué les gustaría aprender de {t}?",
     ["Lo básico", "Todo lo posible", "Un truco especial", "Nada, disfrutarlo tal cual"]),
    ("¿Qué harían si algo de {t} sale mal?",
     ["Reírnos", "Intentarlo otra vez", "Cambiar de plan", "Pedir ayuda"]),
    ("¿Qué regalo relacionado con {t} darían?",
     ["Algo hecho a mano", "Algo útil", "Una experiencia", "Algo sorpresa"]),
    ("¿Dónde disfrutarían más de {t}?",
     ["En casa", "Al aire libre", "De viaje", "En cualquier lugar juntos"]),
    ("¿Qué canción pondrían con {t}?",
     ["Una romántica", "Una alegre", "Nuestro tema", "La que suene"]),
    ("¿Qué foto tomarían de {t}?",
     ["Un paisaje", "Nosotros dos", "Un detalle", "El momento"]),
    ("¿Qué les da risa de {t}?",
     ["Nuestros intentos", "Los accidentes", "Las anécdotas", "Todo"]),
    ("¿Qué harían de {t} un domingo?",
     ["Descansar", "Salir", "Probar algo nuevo", "Quedarnos en casa"]),
    ("¿Qué les gustaría cambiar de {t}?",
     ["Nada", "El horario", "El lugar", "La compañía"]),
    ("¿Qué sueñan con {t}?",
     ["Hacerlo un día", "Repetirlo", "Enseñarlo a otros", "Vivir de eso"]),
    ("¿Qué les relaja de {t}?",
     ["El ambiente", "La compañía", "El ritmo", "Desconectar"]),
    ("¿Qué probarían por primera vez de {t}?",
     ["Lo más fácil", "Lo más loco", "Lo típico", "Lo que recomienden"]),
    ("¿Qué harían de {t} en vacaciones?",
     ["Todo el día", "Un rato", "Un día especial", "Nada, descansar"]),
    ("¿Quién es mejor en {t}?",
     ["Yo", "Mi pareja", "Los dos", "Ninguno"]),
    ("¿Qué les gustaría recordar de {t}?",
     ["Un momento", "Una risa", "Un logro", "Todo"]),
    ("¿Qué les gustaría probar de {t}?",
     ["Lo más famoso", "Lo más raro", "Lo más sencillo", "Todo"]),
    ("¿Qué les sorprende de {t}?",
     ["Lo variado que es", "Lo fácil que parece", "Lo que esconde", "Todo"]),
    ("¿Qué harían si pudieran vivir de {t}?",
     ["Trabajar en eso", "Viajar con eso", "Enseñarlo", "Disfrutarlo sin prisa"]),
    ("¿Qué tradición crearían con {t}?",
     ["Hacerlo cada año", "Un día fijo", "Un ritual pequeño", "Una foto siempre"]),
    ("¿Qué les da miedo de {t}?",
     ["Nada", "Empezar", "Fallar", "Que se acabe"]),
    ("¿Qué harían juntos de {t} por primera vez?",
     ["Reírnos mucho", "Aprender", "Tomar fotos", "Repetirlo"]),
    ("¿Qué harían de {t} con lluvia?",
     ["Seguir igual", "Refugiarse", "Verlo desde dentro", "Cambiar el plan"]),
    ("¿Qué les gustaría enseñar de {t}?",
     ["Lo básico", "Nuestro truco", "Todo", "Nada, es nuestro"]),
    ("¿Qué momento de {t} atesoran?",
     ["El primero", "El último", "Uno inesperado", "Todos"]),
    ("¿Qué harían de {t} de noche?",
     ["Mirar las estrellas", "Hablar", "Descansar", "Seguir"]),
    ("¿Qué les hace felices de {t}?",
     ["Hacerlo juntos", "El resultado", "El camino", "La sorpresa"]),
    ("¿A quién invitarían a {t}?",
     ["A la familia", "A amigos", "A nadie, solo nosotros", "A quien quiera"]),
    ("¿Qué harían si {t} fuera gratis siempre?",
     ["Hacerlo a diario", "Invitar a todos", "Probar de todo", "Igual que ahora"]),
    ("¿Qué les gustaría descubrir de {t}?",
     ["Su historia", "Sus secretos", "Su mejor versión", "Todo"]),
    ("¿Qué harían de {t} en su aniversario?",
     ["Repetir lo primero", "Algo especial", "Un viaje", "Quedarse en casa"]),
    ("¿Qué canción les recuerda a {t}?",
     ["Una romántica", "Una de fiesta", "Una tranquila", "Nuestro tema"]),
]

TOPICS = [
    # Lugares
    "La playa", "La montaña", "El bosque", "El desierto", "La ciudad", "El campo",
    "Un lago", "Una isla", "El mercado", "La biblioteca", "Un museo", "Un parque",
    "La nieve", "Un río", "El mar", "Una cabaña", "Un castillo", "Un jardín botánico",
    "La selva", "Un viñedo", "Una cascada", "Un faro", "Un puente", "Una plaza",
    "El centro histórico", "Un pueblo pequeño", "Una granja", "Un huerto", "Un balcón",
    "Una terraza", "El puerto", "Una estación de tren", "Un aeropuerto", "Un hotel",
    "Un camping", "Una cueva", "Un volcán", "Un glaciar", "La sabana", "La tundra",
    # Comidas y cocinas
    "La cocina italiana", "La cocina mexicana", "La cocina japonesa", "La cocina india",
    "La cocina francesa", "La cocina china", "La cocina española", "La cocina árabe",
    "La cocina peruana", "La cocina tailandesa", "El chocolate", "El café", "El té",
    "La pizza", "El helado", "Las frutas", "El pan", "Los postres", "La parrilla",
    "La comida callejera", "La cocina vegana", "La cocina coreana", "La cocina griega",
    "La cocina brasileña", "La cocina cubana", "La cocina argentina", "El desayuno",
    "La merienda", "El brunch", "Las tapas", "El sushi", "Los tacos", "La pasta",
    "El asado", "La fondue", "El curry", "La sopa", "La ensalada", "Los batidos",
    # Actividades
    "Bailar", "Cantar", "Pintar", "La fotografía", "Leer", "Correr", "Nadar",
    "Viajar en tren", "Acampar", "Pescar", "Montar en bicicleta", "El yoga",
    "Jugar videojuegos", "Ver películas", "Escuchar música", "Escribir",
    "La jardinería", "Las manualidades", "Meditar", "Cocinar", "El senderismo",
    "El karaoke", "El teatro", "La danza", "La poesía", "La escultura", "El dibujo",
    "El ajedrez", "Los juegos de mesa", "El dominó", "Las cartas", "El billar",
    "El patinaje", "El surf", "El esquí", "El buceo", "La escalada", "El kayak",
    "El voluntariado", "El coleccionismo",
    # Animales
    "Los perros", "Los gatos", "Los caballos", "Los delfines", "Las aves",
    "Las mariposas", "Los elefantes", "Los pingüinos", "Los lobos", "Las tortugas",
    "Los conejos", "Los búhos", "Los zorros", "Los osos", "Los leones",
    "Las ballenas", "Los koalas", "Los pandas", "Los flamencos", "Las abejas",
    "Los colibríes", "Los ciervos", "Las ardillas", "Los monos", "Los camellos",
    "Las focas", "Los canguros", "Los erizos", "Las ranas", "Los peces",
    # Profesiones y oficios
    "Ser chef", "Ser piloto", "Ser músico", "Ser fotógrafo", "Ser escritor",
    "Ser jardinero", "Ser médico", "Ser maestro", "Ser astronauta", "Ser actor",
    "Ser pintor", "Ser bailarín", "Ser panadero", "Ser pescador", "Ser bombero",
    "Ser veterinario", "Ser arquitecto", "Ser periodista", "Ser científico",
    "Ser artesano", "Ser granjero", "Ser marinero", "Ser guía turístico",
    "Ser florista", "Ser carpintero", "Ser diseñador", "Ser detective",
    "Ser deportista", "Ser cantante", "Ser ingeniero",
    # Épocas y fiestas
    "La primavera", "El verano", "El otoño", "El invierno", "La Navidad",
    "Halloween", "Año Nuevo", "La Semana Santa", "El carnaval", "San Valentín",
    "El Día de Muertos", "La Pascua", "El solsticio", "La luna llena",
    "El equinoccio", "Las vacaciones de verano", "El puente festivo",
    "El cumpleaños", "La boda", "El bautizo", "La graduación", "La jubilación",
    # Ficción y géneros
    "La ciencia ficción", "El terror", "La fantasía", "El romance", "La comedia",
    "El misterio", "Los superhéroes", "Los viajes en el tiempo", "La magia",
    "Los piratas", "Los vampiros", "Los dragones", "Los robots", "Los alienígenas",
    "Los detectives", "Los espías", "Los vaqueros", "Los samuráis", "Los vikingos",
    "Los caballeros", "Las hadas", "Los duendes", "Los zombis", "Los fantasmas",
    "La época medieval", "El salvaje oeste", "El futuro lejano", "El mundo submarino",
    "El circo", "La ópera",
    # Deportes
    "El fútbol", "El tenis", "El baloncesto", "El voleibol", "El golf", "El boxeo",
    "El ciclismo", "La natación", "El atletismo", "La gimnasia", "El patinaje artístico",
    "El esquí acuático", "El remo", "La equitación", "El tiro con arco",
    "El rugby", "El béisbol", "El hockey", "El bádminton", "El squash",
    "El skate", "La escalada deportiva", "El triatlón", "El maratón", "El yoga aéreo",
    # Naturaleza y fenómenos
    "La lluvia", "Las estrellas", "El amanecer", "El atardecer", "El arcoíris",
    "La luna", "El sol", "Las nubes", "El viento", "La tormenta",
    "La nieve", "El rocío", "La niebla", "El trueno", "El relámpago",
    "Las olas", "La marea", "El eclipse", "La aurora boreal", "Las estaciones",
    "El polen", "Las hojas", "La arena", "Las piedras", "El agua",
    # Cultura y arte
    "La música clásica", "El jazz", "El rock", "La danza", "La poesía",
    "La escultura", "El cine", "La música latina", "El flamenco", "El tango",
    "La salsa", "El reguetón", "La música pop", "El blues", "El country",
    "La música electrónica", "El hip hop", "La música folclórica", "El ballet",
    "El arte callejero", "La cerámica", "La costura", "El tejido",
    "La caligrafía", "La acuarela", "El origami",
    # Vida cotidiana
    "Las mañanas", "Las noches", "Los domingos", "Las vacaciones", "Las mudanzas",
    "Las compras", "Las visitas", "Las siestas", "Los desayunos", "Las cenas",
    "Las tardes", "Las rutinas", "Los lunes", "Los viernes", "Los sábados",
    "Las reuniones", "Las llamadas", "Los mensajes", "Las fotos",
    "Los abrazos", "Las sonrisas", "Los secretos", "Las sorpresas",
    "Los planes", "Los recuerdos", "Los sueños",
    # Nuevos (segunda tanda)
    "La astronomía", "Las caminatas nocturnas", "El paracaidismo",
    "La repostería", "El bonsái", "La apicultura", "El alpinismo",
    "La esgrima", "El polo", "La petanca",
]


def seed_for(text):
    return int(hashlib.sha256(text.encode("utf-8")).hexdigest()[:8], 16)


def build_theme(topic):
    rng = random.Random(seed_for(topic))
    chosen = rng.sample(TEMPLATES, 10)
    questions = []
    for q, opts in chosen:
        text = q.format(t=topic.lower())
        # Gramática: "de el" -> "del", "a el" -> "al" (p. ej. "del sushi").
        text = text.replace("de el ", "del ").replace("a el ", "al ")
        o = opts[:]
        rng.shuffle(o)
        questions.append({"q": text, "o": o})
    return {"name": topic, "questions": questions}


def main():
    themes_path = BASE / "themes.js"
    text = themes_path.read_text(encoding="utf-8")
    existing = set(re.findall(r'name:\s*"([^"]+)"', text))
    topics = []
    seen = set()
    for t in TOPICS:
        if t in existing or t in seen:
            continue
        seen.add(t)
        topics.append(t)
    themes = [build_theme(t) for t in topics]
    # Validación
    names = [th["name"] for th in themes]
    assert len(names) == len(set(names)), "nombres generados duplicados"
    for th in themes:
        assert len(th["questions"]) == 10, th["name"]
        for q in th["questions"]:
            assert q["q"] and len(q["o"]) == 4, (th["name"], q)
    # Fragmento JS (JSON válido como JS)
    block = "\n        // --- Temas generados con plantillas (2026-12-10) ---\n"
    rendered = []
    for th in themes:
        rendered.append(json.dumps(th, ensure_ascii=False, indent=10))
    block += ",\n".join("        " + r.replace("\n", "\n        ") for r in rendered)
    (BASE / "tools" / "themes_generados.js").write_text(block + "\n", encoding="utf-8")
    # Mezclar en themes.js antes del cierre del array
    marker = "\n      ];"
    assert text.rstrip().endswith("];"), "themes.js no termina como se esperaba"
    idx = text.rfind(marker)
    new_text = text[:idx] + ",\n" + block + text[idx:]
    themes_path.write_text(new_text, encoding="utf-8")
    print(f"Temas generados: {len(themes)}")
    print(f"Temas en el banco ahora: {len(existing) + len(themes)}")
    print(f"Preguntas totales: {(len(existing) + len(themes)) * 10}")


if __name__ == "__main__":
    main()
