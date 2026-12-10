"use strict";
// Banco de preguntas reutilizado tal cual de la versión estática.
// 12 temas, 10 preguntas por tema; el tema del día se elige por fecha.
module.exports = [
        {
          name: "Inventemos una app juntos",
          questions: [
            { q: "Si inventaran una app sencilla juntos, ¿para qué serviría?", o: ["Compartir ideas creativas", "Organizar planes en pareja", "Guardar recuerdos", "Resolver antojos de comida"] },
            { q: "¿Qué te gustaría ver en la primera pantalla?", o: ["Un resumen visual sencillo", "Una propuesta divertida", "Un saludo con su foto", "El plan del día"] },
            { q: "¿Qué función innecesaria quitarías primero?", o: ["Demasiadas opciones para personalizar", "Recordatorios repetidos", "Publicidad", "Logros y puntos"] },
            { q: "¿Qué daría personalidad a la app?", o: ["Un tono cercano y sencillo", "Propuestas inesperadas", "Colores que cambian", "Frases con humor"] },
            { q: "¿Cómo sabrías que vale la pena conservar la app imaginaria?", o: ["Da pie a una conversación útil", "La abren cada día", "Les ahorra tiempo", "Guarda algo importante"] },
            { q: "¿Quién la usaría más de los dos?", o: ["Yo, sin dudarlo", "Mi pareja", "Los dos por igual", "Nadie, a la semana se olvida"] },
            { q: "¿Qué nombre le pondrían?", o: ["Algo con nuestros nombres", "Una palabra inventada", "Algo corto y serio", "Un nombre gracioso"] },
            { q: "¿Qué haría la app un viernes en la noche?", o: ["Sugerir una película", "Armar un plan sorpresa", "Pedir la cena", "Apagarse y dejarnos en paz"] },
            { q: "Si la app pudiera hablar, ¿cómo sonaría?", o: ["Como un buen amigo", "Como un asistente serio", "Con bromas constantes", "Solo lo justo y necesario"] },
            { q: "¿Qué pasaría si la app se vuelve famosa?", o: ["Celebrarlo con una cena", "Seguir como si nada", "Venderla y viajar", "Hacer la versión dos"] }
          ]
        },
        {
          name: "Un viaje soñado",
          questions: [
            { q: "¿A dónde irían primero si pudieran viajar mañana?", o: ["A la playa", "A la montaña", "A una ciudad grande", "A un pueblo tranquilo"] },
            { q: "¿Cómo viajarían?", o: ["En avión, directo", "En carro, sin prisa", "En tren, mirando el paisaje", "En lo que salga más barato"] },
            { q: "¿Dónde dormirían?", o: ["Un hotel cómodo", "Una cabaña escondida", "Un apartamento céntrico", "Donde caiga la noche"] },
            { q: "¿Qué no puede faltar en la maleta?", o: ["La cámara", "Ropa para todo clima", "Snacks para el camino", "Un buen libro"] },
            { q: "¿Qué harían la primera mañana del viaje?", o: ["Desayunar sin apuro", "Salir a explorar temprano", "Dormir hasta tarde", "Buscar el mejor café del lugar"] },
            { q: "¿Qué souvenir traerían de vuelta?", o: ["Algo para la casa", "Comida típica", "Fotos y más fotos", "Nada, solo recuerdos"] },
            { q: "¿Qué tipo de plan prefieren en viaje?", o: ["Todo organizado", "Mitad plan, mitad sorpresa", "Improvisar cada día", "Un solo plan grande y el resto libre"] },
            { q: "¿Qué comida probarían sí o sí?", o: ["El plato típico", "Algo picante", "El postre más famoso", "Lo que huela mejor en la calle"] },
            { q: "Si se pierden en el viaje, ¿qué hacen?", o: ["Preguntar a alguien", "Abrir el mapa", "Seguir caminando a ver qué pasa", "Sentarse a tomar algo y pensar"] },
            { q: "¿Cómo terminaría el viaje ideal?", o: ["Con una cena especial", "Mirando el atardecer", "Planeando el próximo viaje", "Llegando a casa felices y cansados"] }
          ]
        },
        {
          name: "Nuestra casa ideal",
          questions: [
            { q: "¿Dónde estaría su casa ideal?", o: ["En la ciudad", "Cerca del mar", "En el campo", "En un barrio tranquilo"] },
            { q: "¿Qué espacio sería el favorito?", o: ["La cocina", "La sala", "El patio o balcón", "El cuarto"] },
            { q: "¿Qué lujo pequeño tendría sí o sí?", o: ["Una hamaca", "Una buena cafetera", "Una bañera grande", "Un rincón para leer"] },
            { q: "¿Cómo sería la cocina?", o: ["Grande y para compartir", "Pequeña pero práctica", "Con isla para conversar", "Casi no se usa"] },
            { q: "¿Qué color mandaría en la casa?", o: ["Tonos claros", "Colores tierra", "Un color fuerte en una pared", "Blanco y madera"] },
            { q: "¿Tendrían mascota en casa?", o: ["Un perro", "Un gato", "Peces o aves", "Plantas, que es bastante"] },
            { q: "¿Qué regla de convivencia pondrían?", o: ["Nada de pantallas en la mesa", "Cada quien lava lo que usa", "Un día de limpieza juntos", "Silencio sagrado en la mañana"] },
            { q: "¿Qué recibiría a las visitas?", o: ["Un buen café", "Música de fondo", "Algo rico de comer", "Un sofá donde quedarse dormido"] },
            { q: "¿Qué vista querrían desde la ventana?", o: ["El mar", "Montañas", "Un jardín", "Las luces de la ciudad"] },
            { q: "¿Qué haría que esa casa se sienta hogar?", o: ["El olor a comida", "Las fotos en la pared", "Risas frecuentes", "Un rincón solo de los dos"] }
          ]
        },
        {
          name: "Comida y antojos",
          questions: [
            { q: "Si hoy pudieran pedir lo que sea, ¿qué sería?", o: ["Pizza", "Sushi", "Hamburguesas", "Comida casera"] },
            { q: "¿Quién cocina mejor de los dos?", o: ["Yo", "Mi pareja", "Depende del plato", "Ninguno, pedimos fuera"] },
            { q: "¿Qué desayuno es el perfecto?", o: ["Huevos y café", "Fruta y yogurt", "Algo dulce", "El de fin de semana, sin prisa"] },
            { q: "¿Qué antojo les llega de noche?", o: ["Algo dulce", "Algo salado", "Un café o té", "Directo a dormir"] },
            { q: "¿Qué plato cocinarían juntos por primera vez?", o: ["Pasta desde cero", "Un asado", "Un postre complicado", "Tacos con todo"] },
            { q: "¿Qué sabor no soportan?", o: ["Lo muy picante", "Lo amargo", "Lo demasiado dulce", "Ciertas texturas"] },
            { q: "En un restaurante, ¿qué miran primero?", o: ["El plato del día", "Los postres", "Los precios", "Lo que pide la mesa de al lado"] },
            { q: "¿Qué bebida acompaña todo?", o: ["Café", "Jugo natural", "Refresco", "Agua, siempre agua"] },
            { q: "¿Qué comida les recuerda un buen momento?", o: ["La de la abuela", "La de un viaje", "La de una primera cita", "La de las fiestas en familia"] },
            { q: "Si abrieran un puesto de comida juntos, ¿qué venderían?", o: ["Antojitos", "Postres", "Café y pan", "El plato que mejor nos sale"] }
          ]
        },
        {
          name: "Un fin de semana perfecto",
          questions: [
            { q: "El sábado perfecto empieza con…", o: ["Dormir hasta tarde", "Un desayuno grande", "Salir temprano a pasear", "Café y calma"] },
            { q: "¿Qué plan gana el sábado en la tarde?", o: ["Cine o series en casa", "Salir con amigos", "Un paseo sin destino", "Avanzar pendientes"] },
            { q: "¿Qué cenarían el sábado?", o: ["Algo hecho en casa", "Su restaurante favorito", "Comida para llevar", "Un antojo improvisado"] },
            { q: "¿Qué papel juega el teléfono el fin de semana?", o: ["Casi nada, guardado", "Solo para fotos y música", "Lo normal", "Pegados todo el día"] },
            { q: "El domingo ideal incluye…", o: ["Familia", "Descanso total", "Un paseo corto", "Preparar la semana"] },
            { q: "¿Qué visita les alegraría el fin de semana?", o: ["Los amigos de siempre", "La familia", "Nadie, solo los dos", "Una visita sorpresa"] },
            { q: "¿Qué música suena de fondo?", o: ["La de siempre", "Algo nuevo por descubrir", "Clásicos de antes", "Silencio, por favor"] },
            { q: "Si llueve todo el fin de semana, ¿qué hacen?", o: ["Maratón de películas", "Cocinar algo rico", "Juegos de mesa", "Dormir y leer"] },
            { q: "¿Qué pequeño lujo se darían?", o: ["Un postre especial", "Una siesta larga", "Comprar algo bonito", "No hacer absolutamente nada"] },
            { q: "El fin de semana fue perfecto si termina con…", o: ["Una buena conversación", "La casa en orden", "Risas", "Ya planeando el próximo"] }
          ]
        },
        {
          name: "Recuerdos y nostalgia",
          questions: [
            { q: "¿Qué recuerdo juntos les hace reír siempre?", o: ["Una metida de pata", "Un viaje", "Una fiesta", "Algo que solo entienden ustedes"] },
            { q: "¿Qué canción los devuelve a un momento?", o: ["La de una fiesta", "La de un viaje en carro", "Una romántica", "La que sonaba en un lugar especial"] },
            { q: "¿Qué lugar les gustaría volver a visitar?", o: ["Donde se conocieron", "Un lugar de un viaje", "La casa de la infancia", "Un restaurante especial"] },
            { q: "¿Qué foto guardarían para siempre?", o: ["La primera juntos", "Una de un viaje", "Una riendo sin posar", "Una con la familia"] },
            { q: "¿Qué objeto viejo no botarían nunca?", o: ["Una carta o nota", "Una prenda de ropa", "Un regalo", "Una entrada o boleto"] },
            { q: "¿Qué comida sabe a infancia?", o: ["La de la abuela", "Un dulce de antes", "La comida de la escuela", "La de las fiestas del barrio"] },
            { q: "¿Qué programa o película de antes volverían a ver?", o: ["Una serie de la infancia", "Una película clásica", "Dibujos animados", "Un programa de humor"] },
            { q: "¿Qué costumbre de antes extrañan?", o: ["Las visitas sin avisar", "Las cartas y notas", "Jugar en la calle", "Las sobremesas largas"] },
            { q: "Si pudieran revivir un día juntos, ¿cuál sería?", o: ["El día que se conocieron", "Un día de viaje", "Una celebración", "Un día común pero feliz"] },
            { q: "¿Qué le dirían a ustedes mismos de hace años?", o: ["Que todo sale bien", "Que tengan paciencia", "Que disfruten más", "Que se rían más seguido"] }
          ]
        },
        {
          name: "Planes a futuro",
          questions: [
            { q: "¿Qué les gustaría lograr juntos este año?", o: ["Ahorrar para algo grande", "Viajar", "Mejorar la casa", "Cuidar más la salud"] },
            { q: "¿Qué aprenderían juntos?", o: ["Un idioma", "A cocinar mejor", "A bailar", "Un oficio o habilidad nueva"] },
            { q: "¿Qué cambio pequeño haría gran diferencia?", o: ["Levantarse más temprano", "Menos teléfono", "Caminar a diario", "Cocinar más en casa"] },
            { q: "¿Dónde se ven en cinco años?", o: ["En la misma ciudad, mejor", "En otro lugar", "Con un proyecto propio", "Viajando mucho"] },
            { q: "¿Qué compra grande sueñan hacer?", o: ["Una casa", "Un carro", "Un viaje largo", "Un negocio propio"] },
            { q: "¿Qué tradición les gustaría crear?", o: ["Una cena mensual especial", "Un viaje al año", "Domingos en familia", "Celebrar los logros, aunque sean chicos"] },
            { q: "¿Qué les gustaría retomar que dejaron?", o: ["Un pasatiempo", "El ejercicio", "Ver a viejos amigos", "Un proyecto personal"] },
            { q: "¿Qué miedo les gustaría vencer juntos?", o: ["Hablar en público", "Viajar lejos", "Emprender algo", "Un miedo a las alturas o al agua"] },
            { q: "¿Qué harían con un mes libre completo?", o: ["Viajar sin prisa", "Descansar de verdad", "Arreglar la casa", "Aprender algo nuevo"] },
            { q: "¿Qué promesa se harían hoy?", o: ["Más tiempo juntos", "Más paciencia", "Más risas", "Apoyarse en todo"] }
          ]
        },
        {
          name: "Gustos y manías",
          questions: [
            { q: "¿Qué manía del otro ya aceptaste?", o: ["El desorden en un rincón", "Tardar en alistarse", "Revisar el teléfono", "Hablar dormido o roncar"] },
            { q: "¿Qué cosa pequeña te pone de buen humor?", o: ["Un café bien hecho", "Una canción", "Un mensaje bonito", "El sol en la mañana"] },
            { q: "¿Qué te saca de quicio sin falta?", o: ["El ruido al comer", "La impuntualidad", "El desorden", "Que interrumpan"] },
            { q: "¿Cómo prefieres el café o tu bebida favorita?", o: ["Fuerte y sin azúcar", "Dulce", "Con leche", "Fría, siempre fría"] },
            { q: "¿Qué orden defiendes en la casa?", o: ["La cama tendida", "La cocina limpia", "Cada cosa en su lugar", "Sin orden, fluye"] },
            { q: "¿Qué gusto culposo confiesas?", o: ["Una serie mala pero adictiva", "Comer de madrugada", "Canciones viejísimas", "Comprar cosas innecesarias"] },
            { q: "¿Qué te hace perder la noción del tiempo?", o: ["El teléfono", "Una buena serie", "Conversar", "Un pasatiempo"] },
            { q: "¿Qué olor te encanta?", o: ["Café recién hecho", "Lluvia sobre tierra", "Pan horneado", "Un perfume en particular"] },
            { q: "¿Qué sonido te relaja?", o: ["La lluvia", "El mar", "Música suave", "El silencio total"] },
            { q: "¿Qué detalle del otro te sigue gustando?", o: ["Su risa", "Su forma de hablar", "Cómo cocina o ayuda", "Su manera de pensar"] }
          ]
        },
        {
          name: "Aventura y riesgo",
          questions: [
            { q: "¿Qué aventura harían juntos sin pensarlo?", o: ["Paracaidismo", "Un viaje sin destino fijo", "Bucear", "Escalar una montaña"] },
            { q: "¿Quién es más arriesgado de los dos?", o: ["Yo", "Mi pareja", "Los dos igual", "Ninguno, somos prudentes"] },
            { q: "¿Qué probarían aunque dé miedo?", o: ["Comida exótica", "Un deporte extremo", "Cantar en público", "Un cambio de look radical"] },
            { q: "Si ganaran un premio sorpresa, ¿qué harían primero?", o: ["Celebrar en grande", "Guardarlo y pensar", "Compartir con la familia", "Darse el gusto soñado"] },
            { q: "¿Qué ruta desconocida tomarían?", o: ["La de la costa", "La de la montaña", "La que recomiende un desconocido", "La más larga pero bonita"] },
            { q: "¿Acamparían una noche bajo las estrellas?", o: ["Sí, mañana mismo", "Solo con comodidades", "Una noche y ya", "Jamás, prefiero una cama"] },
            { q: "¿Qué harían si se quedan sin señal un día entero?", o: ["Disfrutarlo", "Buscar señal igual", "Leer y conversar", "Dormir todo el día"] },
            { q: "¿Qué apuesta amistosa harían?", o: ["Quién cocina mejor", "Quién llega primero", "Un juego de mesa", "Quién adivina algo"] },
            { q: "¿Qué lugar les da curiosidad aunque sea raro?", o: ["Un pueblo abandonado", "Un mercado enorme", "Un museo extraño", "Un faro o un castillo"] },
            { q: "La aventura perfecta termina con…", o: ["Una historia para contar", "Una foto increíble", "Una comida merecida", "Ganas de repetir"] }
          ]
        },
        {
          name: "Dinero y caprichos",
          questions: [
            { q: "Si hoy sobraran unos billetes, ¿en qué se irían?", o: ["Una buena comida", "Ropa", "Algo para la casa", "Directo al ahorro"] },
            { q: "¿Quién administra mejor el dinero?", o: ["Yo", "Mi pareja", "Entre los dos", "Vamos viendo sobre la marcha"] },
            { q: "¿Qué capricho vale cada centavo?", o: ["Un buen café", "Comer fuera", "Cuidarse y verse bien", "Los pasatiempos"] },
            { q: "¿En qué no escatiman nunca?", o: ["La comida", "La salud", "Los regalos", "Las experiencias"] },
            { q: "¿Qué compra impulsiva confiesan?", o: ["Algo en oferta que no necesitaba", "Comida", "Algo para el teléfono", "Un regalo sorpresa"] },
            { q: "¿Cómo prefieren ahorrar?", o: ["Un monto fijo cada mes", "Lo que sobre", "Con una meta clara", "En pareja, con plan"] },
            { q: "¿Qué harían con una herencia inesperada pequeña?", o: ["Pagar deudas", "Viajar", "Invertir en algo", "Mejorar la casa"] },
            { q: "¿Qué gasto les parece un robo?", o: ["El envío a domicilio", "Ciertas suscripciones", "El agua embotellada cara", "Las comisiones"] },
            { q: "¿Regatean o pagan sin discutir?", o: ["Siempre regateo", "Solo en mercados", "Me da vergüenza regatear", "Si el precio es justo, pago"] },
            { q: "El dinero se disfruta más cuando…", o: ["Se comparte", "Compra tiempo libre", "Resuelve un problema", "Se convierte en recuerdos"] }
          ]
        },
        {
          name: "Cine, música y pantallas",
          questions: [
            { q: "¿Qué verían esta noche sin discutir?", o: ["Una comedia", "Una película de acción", "Una serie que siguen", "Un documental"] },
            { q: "¿Quién elige qué ver?", o: ["Yo", "Mi pareja", "Nos turnamos", "Lo que dure menos la discusión"] },
            { q: "¿Qué género nunca falla?", o: ["Comedia", "Drama", "Suspenso", "Romance"] },
            { q: "¿Qué película podrían ver cien veces?", o: ["Una clásica", "Una de risa", "Una de la infancia", "La favorita de los dos"] },
            { q: "¿Cine o pantalla en casa?", o: ["Cine, con palomitas", "Casa, con cobija", "Depende de la película", "Lo que salga"] },
            { q: "¿Qué música ponen para animarse?", o: ["La bailable", "Rock o clásicos", "La que está de moda", "La de antes"] },
            { q: "¿Quién canta más, aunque sea mal?", o: ["Yo", "Mi pareja", "Los dos, sin vergüenza", "Nadie canta aquí"] },
            { q: "¿Qué serie abandonarían sin culpa?", o: ["La que se alarga demasiado", "La que todos ven pero no engancha", "La muy lenta", "Ninguna, se termina lo que se empieza"] },
            { q: "¿Palomitas dulces o saladas?", o: ["Saladas", "Dulces", "Mezcladas", "Otro snack mejor"] },
            { q: "¿Qué historia les gustaría protagonizar?", o: ["Una aventura", "Una comedia romántica", "Un viaje en el tiempo", "Una de superhéroes"] }
          ]
        },
        {
          name: "Superpoderes y fantasía",
          questions: [
            { q: "Si tuvieran un superpoder cada uno, ¿cuál elegirías para ti?", o: ["Volar", "Leer mentes", "Teletransportarme", "Ser invisible"] },
            { q: "¿Y cuál le darías a tu pareja?", o: ["Paciencia infinita", "Memoria perfecta", "Energía sin fin", "Saber siempre qué decir"] },
            { q: "¿Qué harían con una hora extra cada día?", o: ["Dormir", "Estar juntos", "Avanzar pendientes", "Un pasatiempo"] },
            { q: "Si pudieran cenar con alguien de cualquier época, ¿a quién invitarían?", o: ["Un familiar que ya no está", "Un artista admirado", "Un personaje histórico", "A nosotros mismos de niños"] },
            { q: "¿Qué objeto mágico les resolvería la vida?", o: ["Una billetera que nunca se vacía", "Una puerta a cualquier lugar", "Un reloj que pausa el tiempo", "Una lámpara de tres deseos"] },
            { q: "¿Cuál sería el primer deseo bien pensado?", o: ["Salud para la familia", "Tiempo libre", "Un viaje largo", "Tranquilidad económica"] },
            { q: "Si vivieran en una película, ¿en cuál sería?", o: ["Una de aventuras", "Una comedia", "Una de fantasía", "Una tranquila, sin villanos"] },
            { q: "¿Qué talento imposible les gustaría tener?", o: ["Tocar cualquier instrumento", "Hablar todos los idiomas", "Cocinar como chef", "Recordarlo todo"] },
            { q: "¿Qué cambiarían del pasado si pudieran?", o: ["Nada, todo enseña", "Una decisión pequeña", "Haber empezado antes algo", "Haber dicho algo a tiempo"] },
            { q: "¿Qué mantendrían igual en cualquier vida?", o: ["Haberse conocido", "La familia", "Los amigos", "Su forma de ser"] }
          ]
        }
      ];
