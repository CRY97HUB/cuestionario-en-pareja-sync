"use strict";
// Lote mensual: diciembre de 2026 (21 temas, días 11-31).
// Cada tema está escrito a mano para la pareja: 10 preguntas con
// 4 respuestas cada una, redactadas para ese tema concreto.
// No editar a mano; para cambiar un tema, editar aquí y redesplegar.
module.exports = {
  year: 2026,
  month: 12,
  startDay: 11,
  themes: [
    {
      name: "Nuestras mañanas",
      questions: [
        { q: "¿Cómo son nuestras mañanas juntos?", o: ["Tranquilas y lentas", "Con prisa pero juntos", "Cada uno a su ritmo", "Nuestro momento favorito del día"] },
        { q: "¿Qué es lo primero que hacen juntos por la mañana?", o: ["Desayunar juntos", "Tomarnos un café", "Darnos los buenos días", "Revisar los planes del día"] },
        { q: "¿Qué desayuno les gusta más compartir?", o: ["Tostadas y café", "Fruta y yogur", "Huevos y pan", "Lo que haya en casa"] },
        { q: "¿A qué hora les gusta despertarse juntos?", o: ["Temprano, con el sol", "A media mañana", "Sin despertador", "Cuando el cuerpo diga"] },
        { q: "¿Qué hacen si uno se despierta antes que el otro?", o: ["Lo dejo dormir un rato", "Preparo el desayuno", "Lo despierto con un beso", "Me quedo a su lado"] },
        { q: "¿Qué les pondría de buen humor por la mañana?", o: ["Nuestra canción", "Algo alegre", "Algo tranquilo", "La que suene en la radio"] },
        { q: "¿Qué les gustaría cambiar de sus mañanas?", o: ["Tener más tiempo", "Levantarnos más temprano", "Desayunar sin prisa", "Nada, así están bien"] },
        { q: "¿Dónde desayunan mejor juntos?", o: ["En casa", "En nuestro café", "En la cama", "En el balcón"] },
        { q: "¿Qué hacen juntos antes de salir de casa?", o: ["Repasamos el día", "Nos despedimos con un beso", "Preparamos lo que falta", "Nos tomamos un café"] },
        { q: "¿Qué mañana juntos recuerdan con más cariño?", o: ["La primera", "Una de vacaciones", "Una cualquiera en casa", "La de hoy"] }
      ]
    },
    {
      name: "Cocinar juntos",
      questions: [
        { q: "¿Qué plato les sale mejor cuando cocinan juntos?", o: ["La pasta", "El arroz", "Algo a la parrilla", "El postre"] },
        { q: "¿Quién manda en la cocina cuando cocinan juntos?", o: ["Los dos por igual", "Uno cocina y el otro ayuda", "Nos turnamos", "El que tenga más hambre"] },
        { q: "¿Qué les gusta cocinar para una noche especial?", o: ["Pasta", "Algo a la parrilla", "Una cena romántica", "Lo que se nos antoje"] },
        { q: "¿Qué hacen mientras se cocina la comida?", o: ["Ponemos música", "Conversamos", "Preparamos la mesa", "Probamos de todo"] },
        { q: "¿Qué ingrediente no puede faltar en su cocina?", o: ["El ajo", "El aceite", "Las especias", "El cariño"] },
        { q: "¿Qué postre prepararían juntos este fin de semana?", o: ["Un pastel", "Helado", "Fruta con chocolate", "Galletas"] },
        { q: "¿Qué hacen si la receta sale mal?", o: ["Nos reímos y pedimos algo", "Lo intentamos de nuevo", "Lo comemos igual", "Improvisamos"] },
        { q: "¿Dónde les gusta más cocinar juntos?", o: ["En nuestra cocina", "En casa de la familia", "Al aire libre", "Donde sea, juntos"] },
        { q: "¿Qué cocina del mundo les gustaría probar juntos?", o: ["La italiana", "La japonesa", "La mexicana", "La de nuestra tierra"] },
        { q: "¿Qué receta quieren aprender juntos?", o: ["Una de la abuela", "Un plato nuevo", "Un postre", "La que sea, juntos"] }
      ]
    },
    {
      name: "Ver películas juntos",
      questions: [
        { q: "¿Qué género de película ven más juntos?", o: ["Comedia", "Romance", "Acción", "Terror"] },
        { q: "¿Dónde ven películas juntos?", o: ["En el sofá de casa", "En el cine", "En la cama", "Donde sea, juntos"] },
        { q: "¿Qué hacen mientras ven una película?", o: ["Nos abrazamos", "Comemos algo", "Comentamos todo", "Nos quedamos dormidos"] },
        { q: "¿Qué película volverían a ver juntos?", o: ["Nuestra favorita", "La primera que vimos", "Una de risa", "Cualquiera, juntos"] },
        { q: "¿Qué les gusta más de ver películas juntos?", o: ["El rato juntos", "Reírnos", "Comentar después", "Elegirla entre los dos"] },
        { q: "¿Qué snacks no faltan en su noche de cine?", o: ["Palomitas", "Helado", "Chocolate", "Lo que haya"] },
        { q: "¿Quién elige la película?", o: ["Nos turnamos", "El que tenga ganas", "Los dos juntos", "El azar"] },
        { q: "¿Qué hacen si la película no les gusta?", o: ["La terminamos igual", "Cambiamos a otra", "Nos reímos de ella", "La apagamos y conversamos"] },
        { q: "¿Qué película les gustaría ver juntos este fin de semana?", o: ["Un estreno", "Un clásico", "Una comedia", "La que elijamos juntos"] },
        { q: "¿Qué escena de una película les recuerda a ustedes?", o: ["Una romántica", "Una divertida", "Una de amor", "Una cualquiera"] }
      ]
    },
    {
      name: "Nuestra primera cita",
      questions: [
        { q: "¿Dónde fue su primera cita?", o: ["En un café", "En el cine", "Caminando", "En un restaurante"] },
        { q: "¿Qué recuerdan de ese día?", o: ["Los nervios", "La conversación", "La risa", "Todo"] },
        { q: "¿Qué comieron o tomaron en su primera cita?", o: ["Un café", "Un helado", "Una cena", "No me acuerdo"] },
        { q: "¿Quién llegó primero a la cita?", o: ["Yo", "Mi pareja", "Llegamos juntos", "No me acuerdo"] },
        { q: "¿Qué fue lo que más les gustó de esa cita?", o: ["La conversación", "La compañía", "El lugar", "Que no queríamos que terminara"] },
        { q: "¿Qué harían si pudieran repetir su primera cita?", o: ["Lo mismo, tal cual", "Lo mismo, pero mejor", "En otro lugar", "Con más calma"] },
        { q: "¿Qué les daba nervios antes de la primera cita?", o: ["No saber qué decir", "Llegar tarde", "No gustar", "Nada, todo fluyó"] },
        { q: "¿Cuánto duró su primera cita?", o: ["Un rato", "Toda la tarde", "Hasta la noche", "Se nos pasó volando"] },
        { q: "¿Qué foto o recuerdo guardan de su primera cita?", o: ["Una foto", "Un mensaje", "El recuerdo", "Todo en la memoria"] },
        { q: "¿Qué le dirían a su yo de ese día?", o: ["Que todo saldrá bien", "Que disfrute", "Que no tenga nervios", "Que se quede"] }
      ]
    },
    {
      name: "Nuestros planes",
      questions: [
        { q: "¿Qué plan tienen juntos para este fin de semana?", o: ["Descansar en casa", "Salir a pasear", "Ver a la familia", "Lo que surja"] },
        { q: "¿Qué plan les gustaría hacer juntos pronto?", o: ["Un viaje", "Una cena especial", "Un día de campo", "Algo nuevo"] },
        { q: "¿Cómo eligen sus planes juntos?", o: ["Hablamos y decidimos", "Uno propone y el otro acepta", "Nos turnamos", "Lo dejamos al azar"] },
        { q: "¿Qué plan juntos recuerdan con más cariño?", o: ["Un viaje", "Una cena", "Un día cualquiera", "El primero"] },
        { q: "¿Qué hacen cuando sus planes cambian de repente?", o: ["Improvisamos", "Nos reímos", "Hacemos otro plan", "Nos quedamos en casa"] },
        { q: "¿Qué plan tienen para el próximo mes?", o: ["Un viaje corto", "Una celebración", "Algo en casa", "Todavía no lo sabemos"] },
        { q: "¿Qué les gustaría planear juntos para el año que viene?", o: ["Un viaje grande", "Un proyecto", "Una celebración", "Seguir así"] },
        { q: "¿Quién organiza más los planes?", o: ["Los dos por igual", "Yo", "Mi pareja", "Nadie, surgen solos"] },
        { q: "¿Qué plan harían juntos si tuvieran el día libre mañana?", o: ["Ir a la playa", "Quedarnos en casa", "Visitar un lugar nuevo", "Hacer lo que nos apetezca"] },
        { q: "¿Qué es lo mejor de hacer planes juntos?", o: ["La ilusión", "Compartirlos", "Que se cumplan", "Soñar juntos"] }
      ]
    },
    {
      name: "Nuestra casa",
      questions: [
        { q: "¿Qué es lo que más les gusta de su casa?", o: ["El salón", "La cocina", "El dormitorio", "Que es nuestra"] },
        { q: "¿Qué rincón de la casa es su favorito?", o: ["El sofá", "La cama", "El balcón", "La cocina"] },
        { q: "¿Qué cambiarían de su casa juntos?", o: ["La decoración", "Un mueble", "El color", "Nada, así está bien"] },
        { q: "¿Qué hacen juntos en casa un domingo?", o: ["Descansamos", "Cocinamos", "Vemos series", "Lo que nos apetezca"] },
        { q: "¿Qué compraron juntos para la casa que más les gusta?", o: ["El sofá", "La cama", "Algo de cocina", "Un detalle"] },
        { q: "¿Cómo decorarían su casa ideal juntos?", o: ["Con plantas", "Con fotos nuestras", "Sencilla y acogedora", "Como nos dé la gana"] },
        { q: "¿Qué les gusta hacer juntos en el salón?", o: ["Ver series", "Conversar", "Descansar", "Jugar"] },
        { q: "¿Qué harían juntos si se mudaran mañana?", o: ["Buscar un lugar con más luz", "Un lugar más grande", "Cerca de la familia", "Donde sea, juntos"] },
        { q: "¿Qué olor les recuerda a su casa?", o: ["El café", "La comida", "Las flores", "El nuestro"] },
        { q: "¿Qué es lo que hace que su casa sea un hogar?", o: ["Estar juntos", "Nuestras cosas", "Nuestros recuerdos", "Nuestro cariño"] }
      ]
    },
    {
      name: "Nuestros abrazos",
      questions: [
        { q: "¿Cuándo se dan su mejor abrazo?", o: ["Al despertar", "Al llegar a casa", "Antes de dormir", "Cuando lo necesitamos"] },
        { q: "¿Qué les transmite un abrazo de su pareja?", o: ["Calma", "Cariño", "Seguridad", "Todo"] },
        { q: "¿Cuánto dura su abrazo favorito?", o: ["Un instante", "Un buen rato", "Hasta que uno suelta", "Lo que haga falta"] },
        { q: "¿Dónde se dieron su abrazo más especial?", o: ["En casa", "En un viaje", "En una celebración", "En un momento difícil"] },
        { q: "¿Qué hacen después de un abrazo largo?", o: ["Nos miramos", "Nos reímos", "Seguimos juntos", "Nos quedamos así"] },
        { q: "¿Quién abraza primero?", o: ["Yo", "Mi pareja", "Los dos a la vez", "Depende del día"] },
        { q: "¿Qué abrazo recuerdan con más cariño?", o: ["El primero", "Uno de consuelo", "Uno de celebración", "El de hoy"] },
        { q: "¿Qué les gustaría que un abrazo dijera?", o: ["Te quiero", "Estoy aquí", "Todo saldrá bien", "No te suelto"] },
        { q: "¿Cuándo necesitan más un abrazo?", o: ["En un día difícil", "Cuando estamos lejos", "Sin motivo", "Siempre"] },
        { q: "¿Qué es lo mejor de sus abrazos?", o: ["Que son nuestros", "Que calman", "Que dicen todo", "Que no hacen falta palabras"] }
      ]
    },
    {
      name: "Bailar juntos",
      questions: [
        { q: "¿Dónde bailan juntos?", o: ["En casa", "En una fiesta", "En la cocina", "Donde suene música"] },
        { q: "¿Qué música les gusta bailar juntos?", o: ["Salsa", "Bachata", "Lo que suene", "Nuestra canción"] },
        { q: "¿Quién saca a bailar primero?", o: ["Yo", "Mi pareja", "Los dos", "La música"] },
        { q: "¿Qué baile les sale mejor juntos?", o: ["Uno lento", "Uno alegre", "El que sea", "Ninguno, pero lo intentamos"] },
        { q: "¿Qué hacen si se ríen mientras bailan?", o: ["Seguimos bailando", "Nos reímos más", "Paramos y nos abrazamos", "Lo intentamos de nuevo"] },
        { q: "¿Qué canción les gustaría bailar juntos?", o: ["Nuestra canción", "Una romántica", "Una alegre", "La que suene"] },
        { q: "¿Cuándo bailaron juntos por última vez?", o: ["Hace poco", "En una fiesta", "En casa", "No me acuerdo"] },
        { q: "¿Qué les gustaría aprender a bailar juntos?", o: ["Salsa", "Tango", "Bachata", "Lo que sea, juntos"] },
        { q: "¿Qué es lo mejor de bailar juntos?", o: ["Reírnos", "Estar cerca", "La música", "El momento"] },
        { q: "¿Dónde les gustaría bailar juntos algún día?", o: ["En la playa", "En una boda", "En un viaje", "Donde sea, juntos"] }
      ]
    },
    {
      name: "Nuestros recuerdos",
      questions: [
        { q: "¿Qué recuerdo juntos guardan con más cariño?", o: ["El primero", "Un viaje", "Un día cualquiera", "Todos"] },
        { q: "¿Qué foto juntos les gusta más?", o: ["La primera", "Una de vacaciones", "Una en casa", "La última"] },
        { q: "¿Qué hacen cuando recuerdan algo juntos?", o: ["Nos reímos", "Lo contamos de nuevo", "Buscamos fotos", "Nos abrazamos"] },
        { q: "¿Qué recuerdo les hace reír siempre?", o: ["Una anécdota", "Un error", "Un día tonto", "Cualquiera"] },
        { q: "¿Dónde guardan sus recuerdos juntos?", o: ["En fotos", "En la memoria", "En un álbum", "En el corazón"] },
        { q: "¿Qué recuerdo quieren crear juntos pronto?", o: ["Un viaje", "Una celebración", "Un día especial", "Lo que venga"] },
        { q: "¿Qué les gustaría recordar dentro de diez años?", o: ["Todo esto", "Los días simples", "Los viajes", "Nuestro cariño"] },
        { q: "¿Qué hacen con las fotos viejas juntos?", o: ["Las miramos", "Las guardamos", "Las compartimos", "Las volvemos a vivir"] },
        { q: "¿Qué momento juntos les gustaría revivir?", o: ["El primero", "Un viaje", "Una celebración", "Cualquiera"] },
        { q: "¿Qué es lo mejor de tener recuerdos juntos?", o: ["Que son nuestros", "Que nos hacen reír", "Que nos unen", "Que crecen cada día"] }
      ]
    },
    {
      name: "Nuestras cenas románticas",
      questions: [
        { q: "¿Dónde hacen sus cenas románticas?", o: ["En casa", "En un restaurante", "En el balcón", "Donde sea, juntos"] },
        { q: "¿Qué cocinan para una cena romántica?", o: ["Pasta", "Algo a la parrilla", "Lo que nos apetezca", "Pedimos algo rico"] },
        { q: "¿Qué no puede faltar en su cena romántica?", o: ["Velas", "Música", "Buena conversación", "Estar juntos"] },
        { q: "¿Qué música ponen en una cena romántica?", o: ["Nuestra canción", "Algo suave", "Jazz", "Lo que suene"] },
        { q: "¿Qué hacen después de cenar juntos?", o: ["Conversamos", "Bailamos", "Vemos algo", "Nos quedamos juntos"] },
        { q: "¿Qué cena romántica recuerdan con más cariño?", o: ["La primera", "Una de aniversario", "Una en casa", "La última"] },
        { q: "¿Quién prepara la cena romántica?", o: ["Los dos", "Nos turnamos", "Yo", "Mi pareja"] },
        { q: "¿Qué les gustaría cenar juntos en su próxima cena romántica?", o: ["Algo nuevo", "Nuestro plato favorito", "Algo sencillo", "Lo que nos apetezca"] },
        { q: "¿Qué hacen si la cena no sale como esperaban?", o: ["Nos reímos", "Pedimos algo", "Lo disfrutamos igual", "Improvisamos"] },
        { q: "¿Qué es lo mejor de sus cenas románticas?", o: ["Estar juntos", "La conversación", "El ambiente", "Que son nuestras"] }
      ]
    },
    {
      name: "Nuestros regalos",
      questions: [
        { q: "¿Qué regalo les gusta más dar?", o: ["Algo hecho a mano", "Algo útil", "Una experiencia", "Algo sorpresa"] },
        { q: "¿Qué regalo les gusta más recibir?", o: ["Algo pensado", "Algo útil", "Una experiencia", "Cualquier detalle"] },
        { q: "¿Qué regalo recuerdan con más cariño?", o: ["El primero", "Uno sorpresa", "Uno hecho a mano", "El último"] },
        { q: "¿Cómo eligen un regalo para su pareja?", o: ["Pienso en lo que le gusta", "Lo compramos juntos", "Pregunto", "Me dejo llevar"] },
        { q: "¿Qué regalo les gustaría dar en la próxima ocasión?", o: ["Algo especial", "Una experiencia", "Algo hecho a mano", "Una sorpresa"] },
        { q: "¿Qué hacen si el regalo no gusta?", o: ["Nos reímos", "Lo cambiamos", "No pasa nada", "Lo intentamos de nuevo"] },
        { q: "¿Cuándo se hacen regalos sin motivo?", o: ["A menudo", "De vez en cuando", "En días especiales", "Cuando nos apetece"] },
        { q: "¿Qué regalo hecho a mano harían juntos?", o: ["Una carta", "Un álbum", "Algo de cocina", "Lo que se nos ocurra"] },
        { q: "¿Qué es lo mejor de regalarse cosas?", o: ["Ver la reacción", "El detalle", "Sorprender", "Que es de corazón"] },
        { q: "¿Qué regalo les gustaría recibir juntos?", o: ["Un viaje", "Algo para la casa", "Una experiencia", "Lo que sea, juntos"] }
      ]
    },
    {
      name: "Nuestros viajes",
      questions: [
        { q: "¿Qué viaje juntos recuerdan con más cariño?", o: ["El primero", "Uno a la playa", "Uno a la montaña", "Todos"] },
        { q: "¿Dónde les gustaría viajar juntos pronto?", o: ["A la playa", "A una ciudad", "A la montaña", "Donde sea, juntos"] },
        { q: "¿Qué hacen primero cuando llegan a un lugar nuevo?", o: ["Paseamos", "Comemos algo", "Sacamos fotos", "Descansamos"] },
        { q: "¿Qué no puede faltar en su maleta de viaje?", o: ["La cámara", "Un libro", "Ropa cómoda", "Ganas"] },
        { q: "¿Cómo eligen a dónde viajar juntos?", o: ["Hablamos y decidimos", "Uno propone", "Nos turnamos", "Al azar"] },
        { q: "¿Qué hacen en un viaje cuando llueve?", o: ["Nos quedamos dentro", "Paseamos igual", "Buscamos un café", "Nos reímos"] },
        { q: "¿Qué comida de viaje les gustó más?", o: ["La de un mercado", "La de un restaurante", "La de la calle", "La que probamos juntos"] },
        { q: "¿Qué foto de viaje les gusta más?", o: ["Una juntos", "Una del lugar", "Una divertida", "La primera"] },
        { q: "¿Qué les gustaría hacer juntos en su próximo viaje?", o: ["Descansar", "Explorar", "Probar comida", "De todo"] },
        { q: "¿Qué es lo mejor de viajar juntos?", o: ["Compartirlo", "Descubrir lugares", "Los recuerdos", "Estar juntos"] }
      ]
    },
    {
      name: "Nuestras tradiciones",
      questions: [
        { q: "¿Qué tradición tienen juntos?", o: ["Una de Navidad", "Una de cumpleaños", "Una de los domingos", "Una nuestra"] },
        { q: "¿Cómo empezó su tradición favorita?", o: ["Sin darnos cuenta", "La inventamos", "La heredamos", "Un día especial"] },
        { q: "¿Qué tradición les gustaría crear juntos?", o: ["Una de Año Nuevo", "Una de vacaciones", "Una semanal", "Una nuestra"] },
        { q: "¿Qué hacen cada año sin falta juntos?", o: ["Celebrar algo", "Un viaje", "Una cena", "Algo nuestro"] },
        { q: "¿Qué tradición de su familia mantienen juntos?", o: ["Una de Navidad", "Una de comida", "Una de reuniones", "Una nuestra"] },
        { q: "¿Qué les gusta más de sus tradiciones?", o: ["Que son nuestras", "Que nos unen", "Que se repiten", "Los recuerdos"] },
        { q: "¿Qué tradición cambiarían juntos?", o: ["Ninguna", "Una pequeña", "La hora", "El lugar"] },
        { q: "¿Qué hacen si no pueden cumplir una tradición un año?", o: ["La hacemos después", "La cambiamos", "No pasa nada", "Creamos otra"] },
        { q: "¿Qué tradición les gustaría pasar a sus hijos?", o: ["Una de Navidad", "Una de familia", "Una nuestra", "Todas"] },
        { q: "¿Qué es lo mejor de tener tradiciones juntos?", o: ["Que nos unen", "Que son nuestras", "Que crean recuerdos", "Que nos dan raíces"] }
      ]
    },
    {
      name: "Nuestra cena de Nochebuena",
      questions: [
        { q: "¿Dónde hacen su cena de Nochebuena?", o: ["En casa", "Con la familia", "Los dos solos", "Donde sea, juntos"] },
        { q: "¿Qué cocinan para Nochebuena?", o: ["Nuestro plato de siempre", "Algo especial", "Lo que nos apetezca", "De todo un poco"] },
        { q: "¿Qué no puede faltar en su mesa de Nochebuena?", o: ["Buena comida", "La familia", "Un brindis", "Estar juntos"] },
        { q: "¿Qué hacen después de cenar en Nochebuena?", o: ["Brindamos", "Conversamos", "Vemos algo", "Nos quedamos juntos"] },
        { q: "¿Qué recuerdo tienen de su primera Nochebuena juntos?", o: ["La cena", "La compañía", "El lugar", "Todo"] },
        { q: "¿Qué les gusta más de la Nochebuena juntos?", o: ["La cena", "La familia", "El ambiente", "Estar juntos"] },
        { q: "¿Qué brindis hacen en Nochebuena?", o: ["Por nosotros", "Por la familia", "Por el año", "Por todo"] },
        { q: "¿Qué postre comen en Nochebuena?", o: ["El de siempre", "Algo dulce", "Fruta", "Lo que haya"] },
        { q: "¿Qué les gustaría hacer distinto esta Nochebuena?", o: ["Nada, así está bien", "Algo nuevo", "Invitar a alguien", "Más calma"] },
        { q: "¿Qué es lo mejor de su Nochebuena juntos?", o: ["Estar juntos", "La cena", "La tradición", "El cariño"] }
      ]
    },
    {
      name: "Nuestra Navidad",
      questions: [
        { q: "¿Cómo pasan la Navidad juntos?", o: ["En casa", "Con la familia", "Los dos solos", "Como nos apetezca"] },
        { q: "¿Qué les gusta más de la Navidad juntos?", o: ["La cena", "Los regalos", "La familia", "Estar juntos"] },
        { q: "¿Qué hacen la mañana de Navidad juntos?", o: ["Abrimos regalos", "Desayunamos", "Descansamos", "Llamamos a la familia"] },
        { q: "¿Qué regalo de Navidad les gustaría darse?", o: ["Algo especial", "Una experiencia", "Algo hecho a mano", "Una sorpresa"] },
        { q: "¿Qué tradición de Navidad tienen juntos?", o: ["La cena", "El árbol", "Los regalos", "Una nuestra"] },
        { q: "¿Qué hacen si pasan la Navidad lejos de casa?", o: ["La celebramos igual", "Llamamos a la familia", "Creamos algo nuevo", "Juntos, donde sea"] },
        { q: "¿Qué recuerdo de Navidad juntos guardan con más cariño?", o: ["La primera", "Una en familia", "Una en casa", "Todas"] },
        { q: "¿Qué les gustaría hacer distinto esta Navidad?", o: ["Nada, así está bien", "Algo nuevo", "Más calma", "Más familia"] },
        { q: "¿Qué ponen en su árbol de Navidad juntos?", o: ["Luces", "Adornos nuestros", "Fotos", "Lo que tengamos"] },
        { q: "¿Qué es lo mejor de su Navidad juntos?", o: ["Estar juntos", "La familia", "Los regalos", "El cariño"] }
      ]
    },
    {
      name: "Jugar juegos de mesa en pareja",
      questions: [
        { q: "¿Qué juego de mesa juegan más juntos?", o: ["Cartas", "Dominó", "Ajedrez", "El que tengamos"] },
        { q: "¿Dónde juegan juntos?", o: ["En casa", "En el salón", "En la cama", "Donde sea, juntos"] },
        { q: "¿Quién gana más cuando juegan?", o: ["Yo", "Mi pareja", "Vamos parejos", "Nadie lleva la cuenta"] },
        { q: "¿Qué hacen cuando uno pierde?", o: ["Nos reímos", "Pedimos la revancha", "No pasa nada", "Lo celebramos igual"] },
        { q: "¿Qué les gusta más de jugar juntos?", o: ["Reírnos", "Competir", "El rato", "Desconectar"] },
        { q: "¿Qué juego les gustaría aprender juntos?", o: ["Uno nuevo", "Uno de estrategia", "Uno de cartas", "El que sea"] },
        { q: "¿Qué hacen mientras juegan?", o: ["Comemos algo", "Ponemos música", "Conversamos", "Nos concentramos"] },
        { q: "¿Qué juego recuerdan con más cariño?", o: ["El primero", "Uno de vacaciones", "Uno en casa", "Cualquiera"] },
        { q: "¿Cuándo juegan juntos?", o: ["Los fines de semana", "En las noches", "Cuando llueve", "Cuando nos apetece"] },
        { q: "¿Qué es lo mejor de sus juegos?", o: ["Que son nuestros", "Que nos hacen reír", "Que nos unen", "Que no hay pantallas"] }
      ]
    },
    {
      name: "Nuestros amigos",
      questions: [
        { q: "¿Qué hacen con sus amigos juntos?", o: ["Salir", "Cenar", "Reírnos", "De todo"] },
        { q: "¿Qué amigo en común les gusta más ver?", o: ["El de siempre", "Los de siempre", "Cualquiera", "Todos"] },
        { q: "¿Dónde se ven con sus amigos?", o: ["En casa", "En un café", "En la calle", "Donde sea"] },
        { q: "¿Qué hacen cuando un amigo los visita juntos?", o: ["Cocinamos", "Conversamos", "Jugamos", "Lo pasamos bien"] },
        { q: "¿Qué les gusta más de sus amigos en común?", o: ["Que nos conocen", "Que nos hacen reír", "Que están ahí", "Todo"] },
        { q: "¿Qué hacen si sus amigos no se llevan bien?", o: ["Hablamos", "No pasa nada", "Cada uno con los suyos", "Lo resolvemos juntos"] },
        { q: "¿Qué plan con amigos les gustaría hacer pronto?", o: ["Una cena", "Un viaje", "Una fiesta", "Lo que surja"] },
        { q: "¿Qué recuerdo con amigos guardan juntos?", o: ["Una fiesta", "Un viaje", "Un día", "Todos"] },
        { q: "¿Cómo presentan a sus amigos el uno al otro?", o: ["Con cariño", "Con una historia", "Sin más", "Como familia"] },
        { q: "¿Qué es lo mejor de tener amigos en común?", o: ["Compartirlos", "Reírnos juntos", "Que nos unen", "Que son familia"] }
      ]
    },
    {
      name: "Nuestro futuro juntos",
      questions: [
        { q: "¿Cómo se ven dentro de cinco años?", o: ["Juntos y felices", "En otro lugar", "Con más proyectos", "Igual, juntos"] },
        { q: "¿Qué sueño quieren cumplir juntos?", o: ["Un viaje", "Una casa", "Un proyecto", "Seguir así"] },
        { q: "¿Qué les gustaría lograr juntos el año que viene?", o: ["Algo nuevo", "Un viaje", "Un proyecto", "Cuidarnos más"] },
        { q: "¿Dónde les gustaría vivir juntos algún día?", o: ["Aquí", "En la playa", "En el campo", "Donde sea, juntos"] },
        { q: "¿Qué hacen para construir su futuro juntos?", o: ["Hablamos", "Ahorramos", "Planeamos", "Vivimos el día"] },
        { q: "¿Qué les da más ilusión de su futuro?", o: ["Los planes", "Los viajes", "La familia", "Estar juntos"] },
        { q: "¿Qué harían juntos si pudieran elegirlo todo?", o: ["Viajar", "Vivir tranquilos", "Un proyecto", "Todo, juntos"] },
        { q: "¿Qué les preocupa de su futuro juntos?", o: ["Nada, lo enfrentamos", "El dinero", "La distancia", "Lo hablamos"] },
        { q: "¿Qué promesa se harían para el futuro?", o: ["Cuidarnos", "Seguir juntos", "Reírnos", "Apoyarnos siempre"] },
        { q: "¿Qué es lo mejor de soñar juntos el futuro?", o: ["La ilusión", "Compartirlo", "Que es nuestro", "Que nos une"] }
      ]
    },
    {
      name: "Nuestras fotos",
      questions: [
        { q: "¿Qué foto juntos les gusta más?", o: ["La primera", "Una de vacaciones", "Una en casa", "La última"] },
        { q: "¿Dónde se toman sus mejores fotos?", o: ["En viajes", "En casa", "En fiestas", "Donde sea, juntos"] },
        { q: "¿Qué hacen con sus fotos juntos?", o: ["Las miramos", "Las guardamos", "Las compartimos", "Las imprimimos"] },
        { q: "¿Qué foto les hace reír siempre?", o: ["Una tonta", "Una de vacaciones", "Una en casa", "Cualquiera"] },
        { q: "¿Cuándo se toman más fotos juntos?", o: ["En viajes", "En fiestas", "En días especiales", "Siempre"] },
        { q: "¿Qué les gustaría fotografiar juntos pronto?", o: ["Un viaje", "Un día especial", "Algo cotidiano", "Lo que venga"] },
        { q: "¿Qué hacen con las fotos viejas?", o: ["Las miramos", "Las guardamos", "Hacemos un álbum", "Las volvemos a vivir"] },
        { q: "¿Quién toma más fotos?", o: ["Yo", "Mi pareja", "Los dos", "Nadie, vivimos el momento"] },
        { q: "¿Qué foto les gustaría tener juntos?", o: ["Una en la playa", "Una en un viaje", "Una en casa", "Una cualquiera, juntos"] },
        { q: "¿Qué es lo mejor de sus fotos juntos?", o: ["Los recuerdos", "Que son nuestras", "Que nos hacen reír", "Que crecen"] }
      ]
    },
    {
      name: "Nuestros logros",
      questions: [
        { q: "¿Qué logro juntos les enorgullece más?", o: ["Uno personal", "Uno en pareja", "Uno de trabajo", "Todos"] },
        { q: "¿Qué han logrado juntos este año?", o: ["Mucho", "Un proyecto", "Seguir juntos", "Crecer"] },
        { q: "¿Cómo celebran sus logros juntos?", o: ["Con una cena", "Con un brindis", "Con un abrazo", "Como nos apetezca"] },
        { q: "¿Qué logro les costó más juntos?", o: ["Uno difícil", "Uno largo", "Uno de trabajo", "Lo superamos juntos"] },
        { q: "¿Qué les gustaría lograr juntos el año que viene?", o: ["Un viaje", "Un proyecto", "Algo nuevo", "Seguir creciendo"] },
        { q: "¿Quién los anima más cuando algo sale mal?", o: ["Yo", "Mi pareja", "Los dos", "Nadie, seguimos"] },
        { q: "¿Qué hacen cuando logran algo juntos?", o: ["Lo celebramos", "Nos abrazamos", "Lo contamos", "Seguimos"] },
        { q: "¿Qué logro pequeño celebran juntos?", o: ["Uno del día", "Uno de la semana", "Cualquiera", "Todos"] },
        { q: "¿Qué les gustaría que dijeran de ustedes como pareja?", o: ["Que nos queremos", "Que somos equipo", "Que somos felices", "Que lo logramos juntos"] },
        { q: "¿Qué es lo mejor de lograr cosas juntos?", o: ["Compartirlo", "Que nos une", "Que crece", "Que es nuestro"] }
      ]
    },
    {
      name: "Nuestro Año Nuevo",
      questions: [
        { q: "¿Dónde pasan el Año Nuevo juntos?", o: ["En casa", "Con la familia", "En una fiesta", "Donde sea, juntos"] },
        { q: "¿Qué hacen a las doce en Año Nuevo?", o: ["Brindamos", "Nos besamos", "Pedimos un deseo", "Todo junto"] },
        { q: "¿Qué deseo piden juntos para el año nuevo?", o: ["Salud", "Amor", "Viajes", "Seguir juntos"] },
        { q: "¿Qué hacen el 1 de enero juntos?", o: ["Descansamos", "Desayunamos", "Llamamos a la familia", "Empezamos el año"] },
        { q: "¿Qué recuerdan de su primer Año Nuevo juntos?", o: ["El brindis", "La fiesta", "El lugar", "Todo"] },
        { q: "¿Qué les gusta más del Año Nuevo juntos?", o: ["El brindis", "La fiesta", "Los deseos", "Empezar juntos"] },
        { q: "¿Qué tradición de Año Nuevo tienen juntos?", o: ["Las uvas", "El brindis", "Un deseo", "Una nuestra"] },
        { q: "¿Qué harían distinto este Año Nuevo?", o: ["Nada, así está bien", "Algo nuevo", "Más calma", "Más familia"] },
        { q: "¿Qué esperan del año que viene juntos?", o: ["Lo mejor", "Viajes", "Salud", "Seguir juntos"] },
        { q: "¿Qué es lo mejor de su Año Nuevo juntos?", o: ["Empezar juntos", "El brindis", "Los deseos", "El cariño"] }
      ]
    }
  ]
};
