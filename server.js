"use strict";
/* Cuestionario en pareja — versión sincronizada.
 *
 * Servidor mínimo con Express y almacenamiento en memoria:
 *  - Sirve el frontend estático (public/).
 *  - API JSON para crear/unirse a una sala por código corto,
 *    guardar las respuestas de cada persona y devolver la
 *    comparativa automáticamente cuando ambos han respondido.
 *  - Las salas caducan a las 24 horas.
 *  - No hay cuentas ni base de datos: todo vive en memoria y
 *    se borra al reiniciar el servidor.
 *  - VERIFICACIÓN ESTRICTA DEL TEMA: cada sala guarda su propio
 *    themeIndex al crearse. Las preguntas se sirven siempre desde
 *    la sala (GET /api/rooms/:code/questions), nunca desde "hoy",
 *    así los dos responden el mismo tema aunque cambie el día a
 *    mitad de partida. Al enviar respuestas hay que indicar el
 *    themeIndex y debe coincidir con el de la sala; la comparativa
 *    solo se calcula si los dos respondieron ese mismo tema.
 *  - CIFRADO DE EXTREMO A EXTREMO: las respuestas se cifran en el
 *    teléfono con ChaCha20-Poly1305 (libsodium, en el frontend)
 *    antes de enviarse. El servidor solo guarda un texto cifrado
 *    que no puede leer ni descifrar: la clave se deriva en cada
 *    teléfono del código de sala con PBKDF2-SHA256 y la sal de la
 *    sala (pública, la guarda el servidor). La comparativa se
 *    calcula en cada teléfono, descifrando las dos respuestas.
 *    Por eso /api/rooms/:code/compare devuelve los dos textos
 *    cifrados, no el resultado. Las preguntas y los nombres no
 *    van cifrados: son públicos dentro de la sala.
 *  - CÓDIGO DE SALA: 8 caracteres del alfabeto imprimible de
 *    ASCII extendido (ver CODE_CHARS). El código es sensible a
 *    mayúsculas y minúsculas y NUNCA se normaliza: toUpperCase
 *    corrompería caracteres como ß y µ.
 */

const express = require("express");
const path = require("path");
const crypto = require("crypto");

const app = express();
app.set("trust proxy", 1); // en Render la IP real llega por X-Forwarded-For

/* ---------- Cabeceras de seguridad (Fase 1, punto 4) ----------
 * Sin dependencias nuevas: se ponen a mano y antes que las rutas
 * y los archivos estáticos, así cubren también a libsodium.js.
 * La CSP admite 'unsafe-inline' porque la página usa un <script>
 * y un <style> en línea, y 'wasm-unsafe-eval' porque libsodium
 * compila su módulo WebAssembly en el navegador (sin ese permiso
 * Chrome bloquea la compilación y el cifrado puede no arrancar);
 * aun así impide cargar guiones, estilos, fuentes o datos de
 * otros orígenes que no sean Google Fonts. */
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Strict-Transport-Security", "max-age=31536000");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data:; " +
    "connect-src 'self'; " +
    "frame-ancestors 'none'; " +
    "base-uri 'self'; " +
    "form-action 'self'"
  );
  next();
});

app.use(express.json({ limit: "64kb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const ROOM_TTL_MS = 24 * 60 * 60 * 1000; // 24 h: solo limpieza de salas abandonadas; la sala termina cuando los dos pulsan Terminar

/* ---------- Lotes de temas por mes ----------
 * Cada mes lleva un lote nuevo de temas, con tantos temas como
 * días tenga ese mes (31, 28/29, 30...), generado con
 * tools/generar_lote_mensual.py y guardado en themes-AAAA-MM.js,
 * en orden de día. Ningún tema se repite en ningún mes ni año.
 * El lote de diciembre de 2026 está escrito a mano (21 temas,
 * días 11-31; los días 1-10 no tienen tema). Si un mes no tiene
 * lote, ese día no hay cuestionario (503), no se inventa ninguno. */
const themesCache = new Map(); // "AAAA-MM" -> { startDay, themes } o null
function themesForMonth(year, month) {
  const key = year + "-" + String(month).padStart(2, "0");
  if (themesCache.has(key)) return themesCache.get(key);
  let batch = null;
  try {
    const loaded = require("./themes-" + key + ".js");
    if (Array.isArray(loaded)) batch = { startDay: 1, themes: loaded };
    else if (loaded && Array.isArray(loaded.themes)) batch = loaded;
  } catch (e) { /* sin lote para ese mes */ }
  themesCache.set(key, batch);
  return batch;
}
function themeForRoom(room) {
  const year = parseInt(room.date.slice(0, 4), 10);
  const month = parseInt(room.date.slice(4, 6), 10);
  const batch = themesForMonth(year, month);
  if (!batch || !batch.themes[room.themeIndex]) {
    throw new Error("Sin lote de temas para el mes de esta sala.");
  }
  return batch.themes[room.themeIndex];
}

/* ---------- Día y tema (lotes mensuales) ----------
 * Un tema por día, en orden de mes: el tema del día N es el de la
 * posición N - startDay del lote de ese mes. Ningún tema se repite.
 * El día es la hora de Cuba, con horario de verano mantenido
 * este año (2026): Cuba no vuelve al horario de invierno, así
 * que es UTC-4 todo el año. Por eso el desplazamiento es fijo
 * (-4 h) y NO se usa Intl con America/Havana: la base de datos
 * de zonas horarias del servidor y de Node todavía aplica la
 * regla vieja (UTC-5 en invierno) y daría el día mal. Si Cuba
 * cambia la regla otro año, hay que revisar este desplazamiento.
 * El día no depende de la zona horaria del servidor: en Render
 * el servidor está en UTC y el tema cambiaba a las 20:00 -04,
 * mientras la cuenta atrás de la página usa la medianoche del
 * teléfono. */
const DAY_TZ_OFFSET_MS = -4 * 60 * 60 * 1000; // hora de Cuba en 2026 (verano mantenido)
function todayInfo() {
  const shifted = new Date(Date.now() + DAY_TZ_OFFSET_MS);
  const yyyy = shifted.getUTCFullYear();
  const mm = shifted.getUTCMonth() + 1;
  const dd = shifted.getUTCDate();
  const dateStr = "" + yyyy + String(mm).padStart(2, "0") + String(dd).padStart(2, "0");
  const batch = themesForMonth(yyyy, mm);
  if (!batch) return null; // mes sin lote: hoy no hay cuestionario
  const themeIndex = dd - (batch.startDay || 1);
  if (themeIndex < 0 || themeIndex >= batch.themes.length) return null;
  return { date: dateStr, themeIndex, theme: batch.themes[themeIndex] };
}

/* ---------- Salas en memoria ---------- */
// code -> { code, date, themeIndex, salt (base64, pública), createdAt, players: [{id, name, answers, themeIndex}] }
// answers es el texto cifrado (base64) de las respuestas, o null si
// esa persona aún no respondió. El servidor nunca ve las respuestas
// en claro: solo las descifran los dos teléfonos de la sala.
const rooms = new Map();

/* ---------- Métricas de uso (solo contadores, sin datos personales) ----------
 * Un contador por cada sala que se crea, y contadores de uso general.
 * Todo vive en memoria como las salas: un reinicio o despliegue pone
 * los contadores a cero, así que la respuesta incluye `since` (el
 * arranque del servidor) para saber a qué periodo corresponden.
 * No se guarda ningún nombre, código de sala ni respuesta. */
const stats = {
  startedAt: new Date().toISOString(),
  roomsCreated: 0, // salas creadas
  roomsJoined: 0, // veces que alguien se unió a una sala
  answersSubmitted: 0, // cuestionarios enviados (uno por persona y sala)
  roomsCompleted: 0, // salas en las que los dos ya respondieron
};

/* ---------- Códigos de sala de 8 caracteres ----------
 * Alfabeto: todos los imprimibles de ASCII extendido, es decir
 * los caracteres 32-126 (ASCII) y 161-255 (Latin-1), SALVO los
 * que romperían el mecanismo aunque se codifiquen en la URL:
 * el espacio (se pierde al copiar y pegar), las comillas y la
 * barra invertida (" ' ` \), los delimitadores de URL
 * (? & # = + / %) y los ángulos < > (HTML). Quedan 176 símbolos.
 * 8 caracteres dan unos 60 bits: adivinar un código a ciegas no
 * es viable, y el límite de 3 intentos por IP sigue activo.
 * El código es también el secreto del que cada teléfono deriva
 * la clave de cifrado de la sala (PBKDF2 + sal de la sala). */
const CODE_CHARS = (function () {
  const excluded = " \"'`\\?&#=+/ %<>";
  let out = "";
  for (let c = 32; c <= 126; c++) {
    const ch = String.fromCharCode(c);
    if (excluded.indexOf(ch) === -1) out += ch;
  }
  for (let c = 161; c <= 255; c++) out += String.fromCharCode(c);
  return out;
})();

function makeCode() {
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
  return code;
}

function makeSalt() {
  return crypto.randomBytes(16).toString("base64");
}

function makeId() {
  return crypto.randomBytes(12).toString("base64url");
}

function getRoom(code) {
  if (!code) return null;
  // Sin normalizar: el código es sensible a mayúsculas y minúsculas.
  const room = rooms.get(String(code));
  if (!room) return null;
  if (Date.now() - room.createdAt > ROOM_TTL_MS) {
    rooms.delete(room.code);
    return null;
  }
  return room;
}

// Limpieza de salas caducadas cada 10 minutos.
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.createdAt > ROOM_TTL_MS) rooms.delete(code);
  }
  for (const [ip, rec] of failsByIp) {
    if (rec.blockedUntil && now >= rec.blockedUntil) failsByIp.delete(ip);
  }
  for (const [key, rec] of rateByIp) {
    if (now >= rec.resetAt) rateByIp.delete(key);
  }
}, 10 * 60 * 1000);

/* ---------- Límite de intentos (máximo 3 fallos) ----------
 * Protege contra adivinar códigos de sala a fuerza bruta: tras 3
 * intentos fallidos desde la misma IP, se bloquea 15 minutos.
 * El contador se reinicia al entrar bien en una sala. Como todo
 * vive en memoria, un reinicio del servicio borra los bloqueos. */
const MAX_FAILS = 3;
const BLOCK_MS = 15 * 60 * 1000; // 15 minutos
const failsByIp = new Map(); // ip -> { fails, blockedUntil }

function clientIp(req) {
  return req.ip || "desconocida";
}
function isBlocked(ip) {
  const rec = failsByIp.get(ip);
  if (!rec) return false;
  if (rec.blockedUntil && Date.now() < rec.blockedUntil) return true;
  if (rec.blockedUntil) failsByIp.delete(ip);
  return false;
}
function recordFail(ip) {
  const rec = failsByIp.get(ip) || { fails: 0, blockedUntil: 0 };
  rec.fails += 1;
  if (rec.fails >= MAX_FAILS) rec.blockedUntil = Date.now() + BLOCK_MS;
  failsByIp.set(ip, rec);
  return rec;
}
function clearFails(ip) {
  failsByIp.delete(ip);
}

/* ---------- Límite de peticiones por IP (Fase 1, punto 3) ----------
 * El límite de 3 fallos ya protege unirse y consultar una sala.
 * Crear salas y enviar respuestas casi nunca fallan, así que aquí
 * el límite es de volumen: como mucho 10 salas creadas y 20 envíos
 * de respuestas por IP y hora. Para una pareja (una sala al día,
 * dos envíos, algún reintento si falla la red) sobra; para un
 * robot que quiera llenar la memoria o inundar el servidor, no.
 * Al superarlo se responde 429. Como todo, vive en memoria y se
 * borra al reiniciar el servicio. */
const RATE_LIMITS = {
  createRoom: { max: 10, windowMs: 60 * 60 * 1000 },
  sendAnswers: { max: 20, windowMs: 60 * 60 * 1000 },
};
const rateByIp = new Map(); // "ip:clave" -> { count, resetAt }
function rateLimited(ip, key) {
  const cfg = RATE_LIMITS[key];
  const now = Date.now();
  const mapKey = ip + ":" + key;
  let rec = rateByIp.get(mapKey);
  if (!rec || now >= rec.resetAt) {
    rec = { count: 0, resetAt: now + cfg.windowMs };
    rateByIp.set(mapKey, rec);
  }
  rec.count += 1;
  return rec.count > cfg.max;
}

function roomState(room) {
  return {
    code: room.code,
    salt: room.salt, // pública: cada teléfono deriva la clave con ella
    date: room.date,
    themeIndex: room.themeIndex,
    themeName: themeForRoom(room).name,
    players: room.players.map((p) => ({ name: p.name, done: p.answers !== null })),
    bothDone: room.players.length === 2 && room.players.every((p) => p.answers !== null),
  };
}

/* ---------- API ---------- */

// Métricas de uso: solo contadores agregados, sin datos personales.
// roomsActive es cuántas salas hay ahora mismo en memoria.
app.get("/api/stats", (req, res) => {
  res.json({
    since: stats.startedAt,
    roomsCreated: stats.roomsCreated,
    roomsJoined: stats.roomsJoined,
    answersSubmitted: stats.answersSubmitted,
    roomsCompleted: stats.roomsCompleted,
    roomsActive: rooms.size,
  });
});

// Salud del servicio (Fase 2, punto 12): Render puede comprobarlo
// con healthCheckPath. No expone nada sensible: solo que el proceso
// responde, cuánto lleva en marcha y cuántas salas hay activas
// (dato que /api/stats ya muestra).
app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), uptimeSec: Math.floor(process.uptime()), roomsActive: rooms.size });
});

// Tema y preguntas de hoy (las mismas para los dos teléfonos).
app.get("/api/today", (req, res) => {
  const info = todayInfo();
  if (!info) return res.status(503).json({ error: "Hoy no hay cuestionario. El nuevo tema se activará a medianoche." });
  const { date, themeIndex, theme } = info;
  res.json({ date, themeIndex, themeName: theme.name, questions: theme.questions });
});

// Crear sala: { name } -> { code, playerId, date, themeName }
app.post("/api/rooms", (req, res) => {
  if (rateLimited(clientIp(req), "createRoom")) {
    return res.status(429).json({ error: "Demasiados intentos. Espera un rato antes de crear otra sala." });
  }
  const name = String((req.body && req.body.name) || "").trim().slice(0, 30);
  if (!name) return res.status(400).json({ error: "Escribe tu nombre para crear la sala." });
  const info = todayInfo();
  if (!info) return res.status(503).json({ error: "Hoy no hay cuestionario. El nuevo tema se activará a medianoche." });
  const { date, themeIndex, theme } = info;
  let code = makeCode();
  while (rooms.has(code)) code = makeCode();
  const playerId = makeId();
  rooms.set(code, {
    code,
    salt: makeSalt(),
    date,
    themeIndex,
    createdAt: Date.now(),
    players: [{ id: playerId, name, answers: null, themeIndex: null }],
  });
  stats.roomsCreated += 1;
  res.json({ code, playerId, salt: rooms.get(code).salt, date, themeIndex, themeName: theme.name });
});

// Unirse a una sala: { name } -> { playerId, date, themeName }
app.post("/api/rooms/:code/join", (req, res) => {
  const ip = clientIp(req);
  if (isBlocked(ip)) {
    return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
  }
  if (String(req.params.code).length !== 8) {
    const rec = recordFail(ip);
    if (rec.fails >= MAX_FAILS) {
      return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
    }
    return res.status(400).json({ error: "El código tiene 8 caracteres. Te queda" + (MAX_FAILS - rec.fails === 1 ? "" : "n") + " " + (MAX_FAILS - rec.fails) + " intento" + (MAX_FAILS - rec.fails === 1 ? "" : "s") + "." });
  }
  const room = getRoom(req.params.code);
  if (!room) {
    const rec = recordFail(ip);
    if (rec.fails >= MAX_FAILS) {
      return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
    }
    return res.status(404).json({ error: "Esa sala no existe o ya caducó. Pide el código de hoy a tu pareja. Te queda" + (MAX_FAILS - rec.fails === 1 ? "" : "n") + " " + (MAX_FAILS - rec.fails) + " intento" + (MAX_FAILS - rec.fails === 1 ? "" : "s") + "." });
  }
  // Si quien se une ya tiene su lugar en la sala (recargó la
  // página o se perdió la respuesta al unirse), se le devuelve su
  // mismo lugar en vez de decirle que la sala está llena. El
  // playerId es su credencial: sin él no hay lugar que devolver.
  const existing = room.players.find((p) => p.id === (req.body && req.body.playerId));
  if (existing) {
    clearFails(ip);
    return res.json({ code: room.code, playerId: existing.id, salt: room.salt, date: room.date, themeIndex: room.themeIndex, themeName: themeForRoom(room).name });
  }
  if (room.players.length >= 2) return res.status(409).json({ error: "Esa sala ya tiene dos personas." });
  const name = String((req.body && req.body.name) || "").trim().slice(0, 30);
  if (!name) return res.status(400).json({ error: "Escribe tu nombre para unirte a la sala." });
  const playerId = makeId();
  room.players.push({ id: playerId, name, answers: null, themeIndex: null });
  stats.roomsJoined += 1;
  clearFails(ip);
  res.json({ code: room.code, playerId, salt: room.salt, date: room.date, themeIndex: room.themeIndex, themeName: themeForRoom(room).name });
});

// Estado de la sala: quién ya respondió.
app.get("/api/rooms/:code", (req, res) => {
  const ip = clientIp(req);
  if (isBlocked(ip)) {
    return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
  }
  const room = getRoom(req.params.code);
  if (!room) {
    recordFail(ip);
    return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  }
  res.json(roomState(room));
});

// Preguntas de LA SALA (no de "hoy"): solo para miembros de la sala.
// Así los dos responden exactamente las preguntas del tema de la
// sala, aunque el día cambie a mitad de partida.
app.get("/api/rooms/:code/questions", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const me = room.players.find((p) => p.id === req.query.playerId);
  if (!me) return res.status(403).json({ error: "No perteneces a esta sala." });
  const theme = themeForRoom(room);
  res.json({ code: room.code, date: room.date, themeIndex: room.themeIndex, themeName: theme.name, questions: theme.questions });
});

// Enviar respuestas: { playerId, themeIndex, answers: "<texto cifrado base64>" }
// Las respuestas llegan cifradas con ChaCha20-Poly1305 desde el
// teléfono: el servidor no puede leerlas ni validar su contenido,
// solo guarda el texto cifrado. Se valida la forma (cadena base64
// de hasta 512 caracteres) y el themeIndex, que debe ser el de la
// sala; si no coincide, las respuestas no son del tema en cuestión
// y se rechazan.
app.post("/api/rooms/:code/answers", (req, res) => {
  if (rateLimited(clientIp(req), "sendAnswers")) {
    return res.status(429).json({ error: "Demasiados intentos. Espera un rato antes de volver a enviar." });
  }
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const player = room.players.find((p) => p.id === (req.body && req.body.playerId));
  if (!player) return res.status(403).json({ error: "No perteneces a esta sala." });
  if (req.body.themeIndex !== room.themeIndex) {
    return res.status(400).json({ error: "Estas respuestas no son del tema de esta sala. Vuelve a cargar el cuestionario de la sala." });
  }
  if (typeof req.body.answers !== "string" || req.body.answers.length === 0 || req.body.answers.length > 512) {
    return res.status(400).json({ error: "Respuestas no válidas." });
  }
  // Contar la sala como completada solo al pasar de "falta alguien"
  // a "los dos respondieron": si alguien reenvía, no se cuenta dos veces.
  const wasBothDone = room.players.length === 2 && room.players.every((p) => p.answers !== null);
  player.answers = req.body.answers;
  player.themeIndex = room.themeIndex;
  stats.answersSubmitted += 1;
  const isBothDone = room.players.length === 2 && room.players.every((p) => p.answers !== null);
  if (isBothDone && !wasBothDone) stats.roomsCompleted += 1;
  res.json({ ok: true, ...roomState(room) });
});

// Retomar el lugar en la sala: { playerId } -> estado y datos del jugador.
// Si el jugador sigue en la sala, vuelve a su mismo lugar sin crear
// otro ni ocupar el de su pareja. Si ya salió (Terminar) o la sala
// caducó, no hay lugar que retomar.
app.post("/api/rooms/:code/resume", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const me = room.players.find((p) => p.id === (req.body && req.body.playerId));
  if (!me) return res.status(403).json({ error: "Ya no estás en esa sala. Únete de nuevo con el código." });
  const st = roomState(room);
  res.json({
    code: st.code, playerId: me.id, name: me.name, date: st.date, salt: st.salt,
    themeIndex: st.themeIndex, themeName: st.themeName, done: me.answers !== null,
    players: st.players, bothDone: st.bothDone,
  });
});

// Salir de la sala (botón Terminar): quita al jugador; si no queda
// nadie, la sala se borra. La sala dura hasta que cada uno pulsa
// Terminar; las 24 h solo limpian salas abandonadas sin terminar.
app.post("/api/rooms/:code/leave", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const idx = room.players.findIndex((p) => p.id === (req.body && req.body.playerId));
  if (idx === -1) return res.status(403).json({ error: "No perteneces a esta sala." });
  room.players.splice(idx, 1);
  if (room.players.length === 0) rooms.delete(room.code);
  res.json({ ok: true });
});

// Comparativa: solo cuando ambos respondieron. ?playerId=...
// El servidor NO descifra las respuestas (cifrado de extremo a
// extremo): devuelve los dos textos cifrados y cada teléfono los
// descifra con la clave de la sala y calcula la comparativa en
// local. Las preguntas y los nombres no van cifrados.
app.get("/api/rooms/:code/compare", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const me = room.players.find((p) => p.id === req.query.playerId);
  if (!me) return res.status(403).json({ error: "No perteneces a esta sala." });
  if (!room.players.every((p) => p.answers !== null)) {
    return res.status(409).json({ error: "Todavía falta que responda tu pareja.", ...roomState(room) });
  }
  // Verificación estricta: la comparativa solo se calcula si los
  // dos respondieron el tema de esta sala. Si alguna respuesta es
  // de otro tema, no se compara nada.
  if (!room.players.every((p) => p.themeIndex === room.themeIndex)) {
    return res.status(409).json({ error: "Las respuestas no son del mismo tema de la sala. Vuelvan a responder el cuestionario de esta sala.", ...roomState(room) });
  }
  const other = room.players.find((p) => p.id !== me.id);
  res.json({
    code: room.code,
    date: room.date,
    themeName: themeForRoom(room).name,
    themeIndex: room.themeIndex,
    me: me.name,
    partner: other.name,
    myCipher: me.answers,
    partnerCipher: other.answers,
  });
});

/* ---------- Recuperar la sala tras un reinicio ----------
 * Las salas viven en memoria: si el servicio se reinicia o se
 * duerme (plan gratuito, 15 minutos sin peticiones) a mitad de
 * partida, la sala desaparece y la comparativa se pierde. Cada
 * teléfono guarda lo necesario para reconstruirla tal cual:
 * código, sal, fecha, tema, su playerId y sus respuestas ya
 * cifradas. Con eso, cualquiera de los dos recrea la sala con el
 * MISMO código y la MISMA sal, así la clave de cifrado no cambia
 * y la comparativa sigue funcionando cuando el otro también
 * vuelve. El servidor valida que la fecha y el tema sean los de
 * ese día (verificación estricta), que la sala sea de hoy o de
 * ayer, y que la sal coincida si la sala ya existe. */
function cubaTodayStr() {
  const shifted = new Date(Date.now() + DAY_TZ_OFFSET_MS);
  return "" + shifted.getUTCFullYear() +
    String(shifted.getUTCMonth() + 1).padStart(2, "0") +
    String(shifted.getUTCDate()).padStart(2, "0");
}
app.post("/api/rooms/:code/restore", (req, res) => {
  const code = String(req.params.code);
  const body = req.body || {};
  const playerId = String(body.playerId || "");
  const name = String(body.name || "").trim().slice(0, 30);
  const salt = String(body.salt || "");
  const date = String(body.date || "");
  const themeIndex = body.themeIndex;
  const bad = (msg) => res.status(400).json({ error: msg });
  if (code.length !== 8 || ![...code].every((c) => CODE_CHARS.indexOf(c) !== -1)) {
    return bad("Código de sala no válido.");
  }
  if (playerId.length < 8 || playerId.length > 64) return bad("Jugador no válido.");
  if (!name) return bad("Escribe tu nombre para recuperar la sala.");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(salt) || Buffer.from(salt, "base64").length !== 16) {
    return bad("Sal de la sala no válida.");
  }
  if (!/^\d{8}$/.test(date) || !Number.isInteger(themeIndex)) return bad("Fecha o tema no válidos.");
  const yyyy = parseInt(date.slice(0, 4), 10);
  const mm = parseInt(date.slice(4, 6), 10);
  const dd = parseInt(date.slice(6, 8), 10);
  const batch = themesForMonth(yyyy, mm);
  if (!batch || themeIndex !== dd - (batch.startDay || 1) || !batch.themes[themeIndex]) {
    return bad("Ese tema no es el de esa fecha.");
  }
  // Solo salas de hoy o de ayer (cruce de medianoche); nada futuro
  // ni salas viejas resucitadas.
  const today = cubaTodayStr();
  const dayMs = 24 * 60 * 60 * 1000;
  const dateMs = Date.UTC(yyyy, mm - 1, dd);
  const todayMs = Date.UTC(
    parseInt(today.slice(0, 4), 10),
    parseInt(today.slice(4, 6), 10) - 1,
    parseInt(today.slice(6, 8), 10));
  if (dateMs > todayMs || todayMs - dateMs > dayMs) {
    return bad("Esa sala ya no se puede recuperar.");
  }
  if (body.answers !== undefined &&
      (typeof body.answers !== "string" || body.answers.length === 0 || body.answers.length > 512)) {
    return bad("Respuestas no válidas.");
  }
  let room = getRoom(code);
  let created = false;
  if (!room) {
    if (rateLimited(clientIp(req), "createRoom")) {
      return res.status(429).json({ error: "Demasiados intentos. Espera un rato antes de volver a intentarlo." });
    }
    room = { code, salt, date, themeIndex, createdAt: Date.now(), players: [] };
    rooms.set(code, room);
    stats.roomsCreated += 1;
    created = true;
  } else if (room.salt !== salt || room.date !== date || room.themeIndex !== themeIndex) {
    return res.status(409).json({ error: "Esa sala ya no es la tuya. Pide el código de hoy a tu pareja." });
  }
  let me = room.players.find((p) => p.id === playerId);
  if (!me) {
    if (room.players.length >= 2) return res.status(409).json({ error: "Esa sala ya tiene dos personas." });
    me = { id: playerId, name, answers: null, themeIndex: null };
    room.players.push(me);
    if (!created) stats.roomsJoined += 1;
  }
  if (body.answers !== undefined) {
    const wasBothDone = room.players.length === 2 && room.players.every((p) => p.answers !== null);
    me.answers = body.answers;
    me.themeIndex = room.themeIndex;
    stats.answersSubmitted += 1;
    const isBothDone = room.players.length === 2 && room.players.every((p) => p.answers !== null);
    if (isBothDone && !wasBothDone) stats.roomsCompleted += 1;
  }
  clearFails(clientIp(req));
  const st = roomState(room);
  res.json({
    code: st.code, playerId: me.id, name: me.name, date: st.date, salt: st.salt,
    themeIndex: st.themeIndex, themeName: st.themeName, done: me.answers !== null,
    players: st.players, bothDone: st.bothDone, restored: created,
  });
});

app.listen(PORT, () => {
  console.log("Cuestionario en pareja (sync) escuchando en el puerto " + PORT);
});
