#!/usr/bin/env node
// Pruebas automáticas del cuestionario en pareja (Fase 2, punto 8).
//
// Uso: npm test   (o: node tools/test.js)
// Levanta el servidor en el puerto 3101 con un reloj falso y
// comprueba, solo con el módulo crypto de Node (sin dependencias
// nuevas): salud y cabeceras, tema del día por mes, flujo completo
// con cifrado E2E (ChaCha20-Poly1305 con crypto, interoperable con
// el libsodium de los teléfonos), cruce de medianoche, aislamiento
// entre salas, límite de 3 intentos, resultado hasta Terminar,
// contadores y límites de peticiones.
//
// Sale con 0 si todo pasa y con 1 si algo falla. Hay que correrlo
// antes de cada despliegue.
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// Reloj falso: empieza el 10 de diciembre de 2026 a las 12:00 -04
// (16:00Z) y el propio test lo mueve entre fechas.
let fakeNow = Date.parse("2026-12-10T16:00:00Z");
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...args) { super(...(args.length ? args : [fakeNow])); }
  static now() { return fakeNow; }
}
global.Date = FakeDate;
process.env.PORT = "3101";
require("../server.js");

const BASE = "http://localhost:3101";
const EXCLUDED = new Set([...' "\'`\\?&#=+/ %<>']);
const ALPHABET = (() => {
  const ex = new Set([..." \"'`\\?&#=+/ %<>"]);
  let o = "";
  for (let c = 32; c <= 126; c++) {
    const ch = String.fromCharCode(c);
    if (!ex.has(ch)) o += ch;
  }
  for (let c = 161; c <= 255; c++) o += String.fromCharCode(c);
  return o;
})();

let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log("  OK  " + name); }
  else { fail++; console.log("  FALLO  " + name + (extra ? " — " + extra : "")); }
}
function setTime(iso) { fakeNow = Date.parse(iso); }

async function raw(pathname, opts) {
  const res = await fetch(BASE + pathname, opts);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}
async function api(pathname, opts) {
  const { status, data } = await raw(pathname, opts);
  if (status < 200 || status >= 300) {
    const e = new Error(data.error || ("HTTP " + status));
    e.status = status;
    throw e;
  }
  return data;
}
const post = (pathname, body) => api(pathname, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// Contadores que el test lleva para contrastar con /api/stats.
let creates = 0, joins = 0, sends = 0, completions = 0, alive = 0;
async function createRoom(name) {
  const r = await post("/api/rooms", { name });
  creates++; alive++;
  return r;
}
async function joinRoom(code, name) {
  const r = await post("/api/rooms/" + encodeURIComponent(code) + "/join", { name });
  joins++;
  return r;
}
async function sendAnswers(code, playerId, themeIndex, packed) {
  const r = await post("/api/rooms/" + encodeURIComponent(code) + "/answers",
    { playerId, themeIndex, answers: packed });
  sends++;
  return r;
}

// Cifrado del lado del teléfono, con el crypto de Node (el mismo
// formato que libsodium: nonce de 12 + texto cifrado + tag de 16,
// en base64). Verificado interoperable con libsodium en ambos
// sentidos antes de escribir este test.
function deriveKey(code, saltB64) {
  return crypto.pbkdf2Sync(code, Buffer.from(saltB64, "base64"), 600000, 32, "sha256");
}
function encrypt(key, answers) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("chacha20-poly1305", key, nonce, { authTagLength: 16 });
  const ct = Buffer.concat([cipher.update(Buffer.from(JSON.stringify(answers), "utf8")), cipher.final()]);
  return Buffer.concat([nonce, ct, cipher.getAuthTag()]).toString("base64");
}
function decrypt(key, packedB64) {
  const buf = Buffer.from(packedB64, "base64");
  const nonce = buf.subarray(0, 12);
  const tag = buf.subarray(buf.length - 16);
  const ct = buf.subarray(12, buf.length - 16);
  const d = crypto.createDecipheriv("chacha20-poly1305", key, nonce, { authTagLength: 16 });
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString("utf8"));
}

// Funciones de comparativa extraídas del index.html que se despliega.
function loadLocalCompare() {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).pop();
  const fnSrc = ["compareValuesLocal", "labelsForLocal", "buildComparisonLocal"].map((fn) => {
    const i = script.indexOf("function " + fn);
    const j = script.indexOf("\n      }", i);
    return script.slice(i, j + "\n      }".length);
  }).join("\n");
  const state = { questions: null };
  const fns = new Function("DEPENDS", "state",
    fnSrc + "\nreturn { compareValuesLocal, labelsForLocal, buildComparisonLocal };")(16, state);
  return { fns, state };
}

// Juega una sala entera con dos jugadores y devuelve la comparativa local.
async function playRoom(room, join, ansA, ansB, fns, state) {
  const key = deriveKey(room.code, room.salt);
  const qA = await api("/api/rooms/" + encodeURIComponent(room.code) + "/questions?playerId=" + encodeURIComponent(room.playerId));
  const qB = await api("/api/rooms/" + encodeURIComponent(room.code) + "/questions?playerId=" + encodeURIComponent(join.playerId));
  if (qA.themeName !== qB.themeName || qA.questions.length !== 10) {
    throw new Error("las preguntas de la sala no coinciden");
  }
  state.questions = qA.questions;
  const st1 = await sendAnswers(room.code, room.playerId, qA.themeIndex, encrypt(key, ansA));
  const st2 = await sendAnswers(room.code, join.playerId, qB.themeIndex, encrypt(key, ansB));
  if (st2.bothDone) completions++; // la sala se completa aquí, una sola vez
  const cmp = await api("/api/rooms/" + encodeURIComponent(room.code) + "/compare?playerId=" + encodeURIComponent(room.playerId));
  const decA = decrypt(key, cmp.myCipher);
  const decB = decrypt(key, cmp.partnerCipher);
  return {
    local: fns.buildComparisonLocal(cmp, decA, decB),
    bothDone: st1.ok && st2.ok && st2.bothDone,
    qA, cmp, decA, decB,
  };
}

(async () => {
  await new Promise((r) => setTimeout(r, 300));
  const { fns, state } = loadLocalCompare();

  console.log("== Salud y cabeceras ==");
  const health = await api("/api/health");
  check("/api/health responde ok", health.ok === true && typeof health.uptimeSec === "number");
  const home = await raw("/");
  check("la página envía Content-Security-Policy", (home.headers.get("content-security-policy") || "").includes("default-src 'self'"));
  check("la CSP permite compilar el WASM de libsodium", (home.headers.get("content-security-policy") || "").includes("'wasm-unsafe-eval'"));
  check("la página envía X-Content-Type-Options: nosniff", home.headers.get("x-content-type-options") === "nosniff");
  check("la página envía X-Frame-Options: DENY", home.headers.get("x-frame-options") === "DENY");
  const statsH = await raw("/api/stats");
  check("/api/stats también lleva las cabeceras", (statsH.headers.get("content-security-policy") || "").includes("default-src 'self'"));
  const manifest = await api("/manifest.json");
  check("manifiesto de la app instalable", manifest.name === "Cuestionario en pareja" && manifest.display === "standalone" && manifest.icons.length >= 2);
  const sw = await raw("/sw.js");
  check("service worker servido", sw.status === 200, "HTTP " + sw.status);

  console.log("== Límite de 3 intentos fallidos ==");
  const wrong = "ZZZZZZZZ";
  const f1 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Eve" }) });
  const f2 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Eve" }) });
  const f3 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Eve" }) });
  check("intento 1 con código inexistente: 404", f1.status === 404, "HTTP " + f1.status);
  check("intento 2: 404", f2.status === 404, "HTTP " + f2.status);
  check("intento 3: 429 (bloqueo de 15 minutos)", f3.status === 429, "HTTP " + f3.status);

  console.log("== Tema del día por mes ==");
  setTime("2026-12-10T16:00:00Z");
  const t10 = await raw("/api/today");
  check("10 dic: sin tema (503)", t10.status === 503, "HTTP " + t10.status);
  setTime("2026-12-11T16:00:00Z");
  const t11 = await api("/api/today");
  check("11 dic: Nuestras mañanas", t11.themeName === "Nuestras mañanas" && t11.questions.length === 10, t11.themeName);
  setTime("2026-12-25T16:00:00Z");
  check("25 dic: Nuestra Navidad", (await api("/api/today")).themeName === "Nuestra Navidad");
  setTime("2026-12-31T16:00:00Z");
  check("31 dic: Nuestro Año Nuevo", (await api("/api/today")).themeName === "Nuestro Año Nuevo");
  setTime("2027-01-01T16:00:00Z");
  check("1 ene 2027: Nuestros veranos juntos", (await api("/api/today")).themeName === "Nuestros veranos juntos");
  setTime("2027-02-28T16:00:00Z");
  const feb = await api("/api/today");
  check("28 feb 2027: hay tema con 10 preguntas", feb.themeName && feb.questions.length === 10, feb.themeName);
  setTime("2027-12-31T16:00:00Z");
  const dic27 = await api("/api/today");
  check("31 dic 2027: hay tema con 10 preguntas", dic27.themeName && dic27.questions.length === 10, dic27.themeName);
  setTime("2028-01-01T16:00:00Z");
  const t28 = await raw("/api/today");
  check("1 ene 2028: sin tema todavía (503)", t28.status === 503, "HTTP " + t28.status);

  console.log("== Flujo completo con cifrado E2E ==");
  setTime("2026-12-11T16:00:00Z");
  const room = await createRoom("Alex");
  check("código de 8 caracteres", room.code.length === 8, room.code);
  check("código sin caracteres excluidos", ![...room.code].some((c) => EXCLUDED.has(c)), room.code);
  check("todos los caracteres del código están en el alfabeto (176)", [...room.code].every((c) => ALPHABET.includes(c)), room.code);
  check("sal de 16 bytes en base64", Buffer.from(room.salt, "base64").length === 16);
  check("tema del 11 dic: Nuestras mañanas", room.themeName === "Nuestras mañanas", room.themeName);
  const join = await joinRoom(room.code, "Sam");
  check("la sal es la misma para quien se une", join.salt === room.salt);
  const keyA = deriveKey(room.code, room.salt);
  const keyB = deriveKey(join.code, join.salt);
  check("los dos teléfonos derivan la misma clave", Buffer.from(keyA).equals(Buffer.from(keyB)));
  const ansA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const ansB = [1, 1, 3, 3, 5, 5, 7, 7, 9, 9];
  const played = await playRoom(room, join, ansA, ansB, fns, state);
  check("sala completa tras los dos envíos", played.bothDone === true);
  check("el estado de la sala no expone respuestas",
    JSON.stringify(await api("/api/rooms/" + encodeURIComponent(room.code))).indexOf("1,2,3") === -1);
  check("compare devuelve textos cifrados, no el resultado",
    typeof played.cmp.myCipher === "string" && typeof played.cmp.partnerCipher === "string" && !("results" in played.cmp));
  check("cada teléfono descifra las dos respuestas con su clave",
    JSON.stringify(played.decA) === JSON.stringify(ansA) && JSON.stringify(played.decB) === JSON.stringify(ansB));
  // ansA vs ansB: perfectas en 1,3,5,7,9; parciales en 6 (6 vs 5 comparten
  // el bit 4) y 10 (10 vs 9 comparten el bit 8); resto sin coincidencia.
  check("comparativa local: 5 perfectas, 2 parciales, 3 sin coincidencia",
    played.local.perfect === 5 && played.local.partial === 2 && played.local.none === 3 && played.local.score === 7,
    JSON.stringify({ p: played.local.perfect, pa: played.local.partial, n: played.local.none, s: played.local.score }));
  check("comparativa local: nombres y tema correctos",
    played.local.me === "Alex" && played.local.partner === "Sam" && played.local.themeName === "Nuestras mañanas");
  const partial = fns.buildComparisonLocal(played.cmp,
    [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  check("comparativa local: 10 parciales cuando comparten 1 bit", partial.partial === 10 && partial.score === 10);
  const dep = fns.buildComparisonLocal(played.cmp,
    [16, 16, 16, 16, 16, 16, 16, 16, 16, 16], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  check("comparativa local: Depende contra normal no coincide", dep.none === 10 && dep.score === 0);

  console.log("== Casos negativos ==");
  const wrongKey = deriveKey("OtraClave!", room.salt);
  try { decrypt(wrongKey, played.cmp.myCipher); check("llave distinta no descifra", false); }
  catch (e) { check("llave distinta no descifra", true); }
  const packed = Buffer.from(played.cmp.myCipher, "base64");
  packed[20] ^= 1;
  try { decrypt(keyA, packed.toString("base64")); check("cifrado manipulado rechazado", false); }
  catch (e) { check("cifrado manipulado rechazado", true); }
  try {
    await post("/api/rooms/" + encodeURIComponent(room.code) + "/answers",
      { playerId: room.playerId, themeIndex: played.qA.themeIndex, answers: ansA });
    check("array en claro rechazado (400)", false);
  } catch (e) { check("array en claro rechazado (400)", e.status === 400, "HTTP " + e.status); }
  try {
    await post("/api/rooms/" + encodeURIComponent(room.code) + "/answers",
      { playerId: room.playerId, themeIndex: 999, answers: encrypt(keyA, ansA) });
    check("themeIndex incorrecto rechazado (400)", false);
  } catch (e) { check("themeIndex incorrecto rechazado (400)", e.status === 400, "HTTP " + e.status); }
  try { await post("/api/rooms/ABCD/join", { name: "Eve" }); check("código de 4 caracteres rechazado (400)", false); }
  catch (e) { check("código de 4 caracteres rechazado (400)", e.status === 400, "HTTP " + e.status); }
  const lower = room.code.toLowerCase();
  if (lower !== room.code) {
    try { await post("/api/rooms/" + encodeURIComponent(lower) + "/join", { name: "Eve" }); check("código en minúsculas no entra (404/400)", false); }
    catch (e) { check("código en minúsculas no entra (404/400)", e.status === 404 || e.status === 400, "HTTP " + e.status); }
  }

  console.log("== Resultado hasta Terminar y salida de la sala ==");
  const cmpAgain = await api("/api/rooms/" + encodeURIComponent(room.code) + "/compare?playerId=" + encodeURIComponent(room.playerId));
  check("la comparativa sigue disponible después de completar", typeof cmpAgain.myCipher === "string");
  // Reenvío: no duplica el contador de completadas.
  const before = await api("/api/stats");
  await sendAnswers(room.code, room.playerId, played.qA.themeIndex, encrypt(keyA, ansA));
  const after = await api("/api/stats");
  check("reenviar no duplica las salas completadas",
    after.roomsCompleted === before.roomsCompleted && after.answersSubmitted === before.answersSubmitted + 1,
    JSON.stringify({ antes: before.roomsCompleted, despues: after.roomsCompleted }));
  await post("/api/rooms/" + encodeURIComponent(room.code) + "/leave", { playerId: room.playerId });
  const mid = await api("/api/rooms/" + encodeURIComponent(room.code));
  check("al salir uno, la sala sigue con el otro", mid.players.length === 1 && mid.players[0].name === "Sam");
  await post("/api/rooms/" + encodeURIComponent(room.code) + "/leave", { playerId: join.playerId });
  alive--;
  const gone = await raw("/api/rooms/" + encodeURIComponent(room.code));
  check("al salir los dos, la sala se borra (404)", gone.status === 404, "HTTP " + gone.status);

  console.log("== Cruce de medianoche: la sala guarda su tema ==");
  setTime("2027-01-01T03:59:00Z"); // 31 dic 2026, 23:59 -04
  const roomN = await createRoom("Alex");
  check("sala creada el 31 dic: Nuestro Año Nuevo", roomN.themeName === "Nuestro Año Nuevo", roomN.themeName);
  setTime("2027-01-01T04:01:00Z"); // 1 ene 2027, 00:01 -04
  check("hoy ya es 1 ene: Nuestros veranos juntos", (await api("/api/today")).themeName === "Nuestros veranos juntos");
  const qN = await api("/api/rooms/" + encodeURIComponent(roomN.code) + "/questions?playerId=" + encodeURIComponent(roomN.playerId));
  check("la sala sigue sirviendo el tema del 31 dic", qN.themeName === "Nuestro Año Nuevo" && qN.themeIndex === 20, qN.themeName + " (índice " + qN.themeIndex + ")");
  const stN = await sendAnswers(roomN.code, roomN.playerId, qN.themeIndex, encrypt(deriveKey(roomN.code, roomN.salt), ansA));
  check("se puede responder con el tema de la sala tras la medianoche", stN.ok === true);

  console.log("== Aislamiento entre salas ==");
  setTime("2027-01-01T16:00:00Z");
  const roomA = await createRoom("Alex");
  const joinA = await joinRoom(roomA.code, "Sam");
  const roomB = await createRoom("Alex");
  const joinB = await joinRoom(roomB.code, "Sam");
  const roomC = await createRoom("Noa");
  await joinRoom(roomC.code, "Luz");
  const keyA2 = deriveKey(roomA.code, roomA.salt);
  const cross = await raw("/api/rooms/" + encodeURIComponent(roomB.code) + "/answers", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: roomA.playerId, themeIndex: 0, answers: encrypt(keyA2, ansA) }),
  });
  check("enviar respuestas de otra sala: 403", cross.status === 403, "HTTP " + cross.status);
  const crossQ = await raw("/api/rooms/" + encodeURIComponent(roomB.code) + "/questions?playerId=" + encodeURIComponent(roomA.playerId));
  check("pedir preguntas de otra sala: 403", crossQ.status === 403, "HTTP " + crossQ.status);
  const crossC = await raw("/api/rooms/" + encodeURIComponent(roomB.code) + "/compare?playerId=" + encodeURIComponent(roomA.playerId));
  check("ver la comparativa de otra sala: 403", crossC.status === 403, "HTTP " + crossC.status);
  const crossR = await raw("/api/rooms/" + encodeURIComponent(roomB.code) + "/resume", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: roomA.playerId }),
  });
  check("retomar el lugar de otra sala: 403", crossR.status === 403, "HTTP " + crossR.status);
  const crossL = await raw("/api/rooms/" + encodeURIComponent(roomB.code) + "/leave", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: roomA.playerId }),
  });
  check("salir de otra sala: 403", crossL.status === 403, "HTTP " + crossL.status);
  const playedA = await playRoom(roomA, joinA, ansA, ansB, fns, state);
  const playedB = await playRoom(roomB, joinB, ansB, ansA, fns, state);
  check("cada sala compara solo sus respuestas",
    JSON.stringify(playedA.decA) === JSON.stringify(ansA) && JSON.stringify(playedB.decA) === JSON.stringify(ansB));

  console.log("== Recuperación de sala tras un reinicio ==");
  // Simula lo que guarda cada teléfono (código, sal, fecha, tema,
  // playerId y respuestas cifradas) cuando la sala ya no existe en
  // el servidor, como tras dormirse el servicio a mitad de partida.
  const savedCode = "Rest0re!";
  const savedSalt = crypto.randomBytes(16).toString("base64");
  const savedKey = deriveKey(savedCode, savedSalt);
  const restore = (body) => post("/api/rooms/" + encodeURIComponent(savedCode) + "/restore", body);
  const rA = await restore({ playerId: "player-aaaa-1111", name: "Alex", salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansA) });
  creates++; alive++; sends++;
  check("recuperar recrea la sala con el mismo código", rA.code === savedCode && rA.restored === true && rA.done === true && rA.bothDone === false);
  const rB = await restore({ playerId: "player-bbbb-2222", name: "Sam", salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansB) });
  joins++; sends++; completions++;
  check("la pareja se reincorpora y la sala se completa", rB.bothDone === true && rB.restored === false);
  const cmpR = await api("/api/rooms/" + encodeURIComponent(savedCode) + "/compare?playerId=player-aaaa-1111");
  check("la comparativa de la sala recuperada descifra bien",
    JSON.stringify(decrypt(savedKey, cmpR.myCipher)) === JSON.stringify(ansA) &&
    JSON.stringify(decrypt(savedKey, cmpR.partnerCipher)) === JSON.stringify(ansB));
  const statsBeforeR = await api("/api/stats");
  await restore({ playerId: "player-aaaa-1111", name: "Alex", salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansA) });
  sends++;
  const statsAfterR = await api("/api/stats");
  check("re-recuperar no duplica las salas completadas",
    statsAfterR.roomsCompleted === statsBeforeR.roomsCompleted && statsAfterR.answersSubmitted === statsBeforeR.answersSubmitted + 1);
  const restoreRaw = (code, body) => raw("/api/rooms/" + encodeURIComponent(code) + "/restore", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const wrongSalt = await restoreRaw(savedCode, { playerId: "player-cccc-3333", name: "Eve", salt: crypto.randomBytes(16).toString("base64"), date: "20270101", themeIndex: 0 });
  check("recuperar con otra sal: 409", wrongSalt.status === 409, "HTTP " + wrongSalt.status);
  const third = await restoreRaw(savedCode, { playerId: "player-cccc-3333", name: "Eve", salt: savedSalt, date: "20270101", themeIndex: 0 });
  check("un tercero no entra en la sala recuperada: 409", third.status === 409, "HTTP " + third.status);
  const wrongTheme = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", name: "Eve", salt: savedSalt, date: "20270101", themeIndex: 1 });
  check("tema que no es el de la fecha: 400", wrongTheme.status === 400, "HTTP " + wrongTheme.status);
  const future = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", name: "Eve", salt: savedSalt, date: "20270102", themeIndex: 1 });
  check("sala del futuro: 400", future.status === 400, "HTTP " + future.status);
  const old = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", name: "Eve", salt: savedSalt, date: "20261230", themeIndex: 19 });
  check("sala de hace dos días: 400", old.status === 400, "HTTP " + old.status);
  const yesterday = await post("/api/rooms/AyerSala/restore", { playerId: "player-dddd-4444", name: "Alex", salt: savedSalt, date: "20261231", themeIndex: 20 });
  creates++; alive++;
  check("sala de ayer se puede recuperar (cruce de medianoche)", yesterday.themeName === "Nuestro Año Nuevo" && yesterday.restored === true, yesterday.themeName);
  const rejoin = await post("/api/rooms/" + encodeURIComponent(savedCode) + "/join", { name: "Alex", playerId: "player-aaaa-1111" });
  check("volver a unirse con su playerId devuelve su lugar", rejoin.playerId === "player-aaaa-1111" && rejoin.salt === savedSalt);
  const rejoinBad = await raw("/api/rooms/" + encodeURIComponent(savedCode) + "/join", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Eve", playerId: "player-zzzz-9999" }),
  });
  check("unirse a sala llena con otro playerId: 409", rejoinBad.status === 409, "HTTP " + rejoinBad.status);

  console.log("== Contadores de uso ==");
  const stats = await api("/api/stats");
  check("salas creadas coinciden con el test", stats.roomsCreated === creates, JSON.stringify(stats));
  check("uniones coinciden con el test", stats.roomsJoined === joins, JSON.stringify(stats));
  check("envíos coinciden con el test", stats.answersSubmitted === sends, JSON.stringify(stats));
  check("salas completadas coinciden con el test", stats.roomsCompleted === completions, JSON.stringify(stats));
  check("salas activas coinciden con el test", stats.roomsActive === alive, JSON.stringify(stats));

  console.log("== Límites al crear salas y enviar respuestas ==");
  setTime("2027-01-02T16:00:00Z"); // ventana nueva: los contadores por IP empiezan de cero
  let cOk = true;
  let rateRoom = null;
  for (let i = 1; i <= 10; i++) {
    const r = await raw("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Bot" + i }) });
    if (r.status !== 200) { cOk = false; console.log("    sala " + i + ": HTTP " + r.status); }
    if (i === 1) rateRoom = r.data;
  }
  check("crear 10 salas en una hora: aceptadas", cOk);
  const c11 = await raw("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Bot11" }) });
  check("crear la sala 11: 429", c11.status === 429, "HTTP " + c11.status);
  const qR = await api("/api/rooms/" + encodeURIComponent(rateRoom.code) + "/questions?playerId=" + encodeURIComponent(rateRoom.playerId));
  const keyR = deriveKey(rateRoom.code, rateRoom.salt);
  let sOk = true;
  for (let i = 1; i <= 20; i++) {
    const r = await raw("/api/rooms/" + encodeURIComponent(rateRoom.code) + "/answers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: rateRoom.playerId, themeIndex: qR.themeIndex, answers: encrypt(keyR, ansA) }),
    });
    if (r.status !== 200) { sOk = false; console.log("    envío " + i + ": HTTP " + r.status); }
  }
  check("enviar 20 respuestas en una hora: aceptadas", sOk);
  const s21 = await raw("/api/rooms/" + encodeURIComponent(rateRoom.code) + "/answers", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: rateRoom.playerId, themeIndex: qR.themeIndex, answers: encrypt(keyR, ansA) }),
  });
  check("enviar la respuesta 21: 429", s21.status === 429, "HTTP " + s21.status);

  console.log("\nResultado: " + pass + " OK, " + fail + " fallos.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PRUEBA:", e); process.exit(2); });
