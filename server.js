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
 */

const express = require("express");
const path = require("path");
const THEMES = require("./themes");

const app = express();
app.set("trust proxy", 1); // en Render la IP real llega por X-Forwarded-For
app.use(express.json({ limit: "64kb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const ROOM_TTL_MS = 24 * 60 * 60 * 1000; // 24 h: solo limpieza de salas abandonadas; la sala termina cuando los dos pulsan Terminar
const DEPENDS = 16;

/* ---------- Día y tema (igual que la versión estática) ---------- */
function todayInfo() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const dateStr = "" + yyyy + mm + dd;
  const dayNumber = Math.floor(Date.UTC(yyyy, now.getMonth(), now.getDate()) / 86400000);
  const theme = THEMES[dayNumber % THEMES.length];
  return { date: dateStr, themeIndex: dayNumber % THEMES.length, theme };
}

/* ---------- Salas en memoria ---------- */
const rooms = new Map(); // code -> { code, date, themeIndex, createdAt, players: [{id, name, answers}] }

function makeCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O/1/I/L para no confundir
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function makeId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function getRoom(code) {
  if (!code) return null;
  const room = rooms.get(String(code).toUpperCase());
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

function roomState(room) {
  return {
    code: room.code,
    date: room.date,
    themeName: THEMES[room.themeIndex].name,
    players: room.players.map((p) => ({ name: p.name, done: p.answers !== null })),
    bothDone: room.players.length === 2 && room.players.every((p) => p.answers !== null),
  };
}

function validAnswers(values) {
  if (!Array.isArray(values) || values.length !== 10) return false;
  return values.every((v) => Number.isInteger(v) && v >= 1 && v <= 16);
}

/* ---------- Comparación (misma lógica que la versión estática) ---------- */
function labelsFor(theme, qi, val) {
  if (val === DEPENDS) return ["Depende"];
  const out = [];
  theme.questions[qi].o.forEach((label, oi) => {
    if (val & (1 << oi)) out.push(label);
  });
  return out;
}

function compareValues(a, b) {
  if (a === b) return "perfect";
  if (a !== DEPENDS && b !== DEPENDS && (a & b) !== 0) return "partial";
  return "none";
}

function buildComparison(room, me) {
  const theme = THEMES[room.themeIndex];
  const other = room.players.find((p) => p.id !== me.id);
  const counts = { perfect: 0, partial: 0, none: 0 };
  const results = theme.questions.map((item, qi) => {
    const mine = me.answers[qi];
    const theirs = other.answers[qi];
    const kind = compareValues(mine, theirs);
    counts[kind]++;
    return {
      n: qi + 1,
      q: item.q,
      kind,
      mine: labelsFor(theme, qi, mine),
      theirs: labelsFor(theme, qi, theirs),
      shared: kind === "partial" ? labelsFor(theme, qi, mine & theirs) : [],
    };
  });
  return {
    code: room.code,
    date: room.date,
    themeName: theme.name,
    me: me.name,
    partner: other.name,
    perfect: counts.perfect,
    partial: counts.partial,
    none: counts.none,
    // Puntuación final: perfectas y parciales suman juntas.
    score: counts.perfect + counts.partial,
    percent: (counts.perfect + counts.partial) * 10,
    results,
  };
}

/* ---------- API ---------- */

// Tema y preguntas de hoy (las mismas para los dos teléfonos).
app.get("/api/today", (req, res) => {
  const { date, themeIndex, theme } = todayInfo();
  res.json({ date, themeIndex, themeName: theme.name, questions: theme.questions });
});

// Crear sala: { name } -> { code, playerId, date, themeName }
app.post("/api/rooms", (req, res) => {
  const name = String((req.body && req.body.name) || "").trim().slice(0, 30);
  if (!name) return res.status(400).json({ error: "Escribe tu nombre para crear la sala." });
  const { date, themeIndex, theme } = todayInfo();
  let code = makeCode();
  while (rooms.has(code)) code = makeCode();
  const playerId = makeId();
  rooms.set(code, {
    code,
    date,
    themeIndex,
    createdAt: Date.now(),
    players: [{ id: playerId, name, answers: null }],
  });
  res.json({ code, playerId, date, themeName: theme.name });
});

// Unirse a una sala: { name } -> { playerId, date, themeName }
app.post("/api/rooms/:code/join", (req, res) => {
  const ip = clientIp(req);
  if (isBlocked(ip)) {
    return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
  }
  const room = getRoom(req.params.code);
  if (!room) {
    const rec = recordFail(ip);
    if (rec.fails >= MAX_FAILS) {
      return res.status(429).json({ error: "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo." });
    }
    return res.status(404).json({ error: "Esa sala no existe o ya caducó. Pide el código de hoy a tu pareja. Te queda" + (MAX_FAILS - rec.fails === 1 ? "" : "n") + " " + (MAX_FAILS - rec.fails) + " intento" + (MAX_FAILS - rec.fails === 1 ? "" : "s") + "." });
  }
  if (room.players.length >= 2) return res.status(409).json({ error: "Esa sala ya tiene dos personas." });
  const name = String((req.body && req.body.name) || "").trim().slice(0, 30);
  if (!name) return res.status(400).json({ error: "Escribe tu nombre para unirte a la sala." });
  const playerId = makeId();
  room.players.push({ id: playerId, name, answers: null });
  clearFails(ip);
  res.json({ code: room.code, playerId, date: room.date, themeName: THEMES[room.themeIndex].name });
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

// Enviar respuestas: { playerId, answers:[10 valores 1..16] }
app.post("/api/rooms/:code/answers", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const player = room.players.find((p) => p.id === (req.body && req.body.playerId));
  if (!player) return res.status(403).json({ error: "No perteneces a esta sala." });
  if (!validAnswers(req.body.answers)) {
    return res.status(400).json({ error: "Responde las 10 preguntas antes de enviar." });
  }
  player.answers = req.body.answers.slice();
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
    code: st.code, playerId: me.id, name: me.name, date: st.date,
    themeName: st.themeName, done: me.answers !== null,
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
app.get("/api/rooms/:code/compare", (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Esa sala no existe o ya caducó." });
  const me = room.players.find((p) => p.id === req.query.playerId);
  if (!me) return res.status(403).json({ error: "No perteneces a esta sala." });
  if (!room.players.every((p) => p.answers !== null)) {
    return res.status(409).json({ error: "Todavía falta que responda tu pareja.", ...roomState(room) });
  }
  res.json(buildComparison(room, me));
});

app.listen(PORT, () => {
  console.log("Cuestionario en pareja (sync) escuchando en el puerto " + PORT);
});
