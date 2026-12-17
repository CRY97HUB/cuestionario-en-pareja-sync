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
process.env.STATS_TOKEN = "token-de-prueba"; // solo para el test, no es un secreto real
require("../server.js");

const BASE = "http://localhost:3101";
const EXCLUDED = new Set([...' "\'`\\?&#=+/ %<>']);
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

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
const getStats = () => api("/api/stats", { headers: { "x-stats-token": "token-de-prueba" } });

// Contadores que el test lleva para contrastar con /api/stats.
let creates = 0, joins = 0, sends = 0, completions = 0, alive = 0;
async function sendName(code, playerId, salt, name) {
  const key = deriveKey(code, salt);
  const nameCipher = encryptText(key, name);
  await post("/api/rooms/" + encodeURIComponent(code) + "/name", { playerId, nameCipher });
  return nameCipher;
}
async function createRoom(name) {
  const r = await post("/api/rooms", {});
  creates++; alive++;
  r.nameCipher = await sendName(r.code, r.playerId, r.salt, name);
  return r;
}
async function joinRoom(code, name) {
  const r = await post("/api/rooms/" + encodeURIComponent(code) + "/join", {});
  joins++;
  r.nameCipher = await sendName(r.code, r.playerId, r.salt, name);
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
function encryptText(key, text) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("chacha20-poly1305", key, nonce, { authTagLength: 16 });
  const ct = Buffer.concat([cipher.update(Buffer.from(text, "utf8")), cipher.final()]);
  return Buffer.concat([nonce, ct, cipher.getAuthTag()]).toString("base64");
}
function decryptText(key, packedB64) {
  const buf = Buffer.from(packedB64, "base64");
  const nonce = buf.subarray(0, 12);
  const tag = buf.subarray(buf.length - 16);
  const ct = buf.subarray(12, buf.length - 16);
  const d = crypto.createDecipheriv("chacha20-poly1305", key, nonce, { authTagLength: 16 });
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
}
function encrypt(key, answers) { return encryptText(key, JSON.stringify(answers)); }
function decrypt(key, packedB64) { return JSON.parse(decryptText(key, packedB64)); }

// Funciones de comparativa extraídas del index.html que se despliega.
function loadLocalCompare() {
  const script = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  const fnSrc = ["normCustom", "compareValuesLocal", "labelsForLocal", "buildComparisonLocal"].map((fn) => {
    const i = script.indexOf("function " + fn);
    const j = script.indexOf("\n}", i);
    return script.slice(i, j + "\n}".length);
  }).join("\n");
  const state = { questions: null };
  const fns = new Function("DEPENDS", "CUSTOM", "state",
    fnSrc + "\nreturn { compareValuesLocal, labelsForLocal, buildComparisonLocal };")(16, 32, state);
  return { fns, state };
}

// Juega una sala entera con dos jugadores y devuelve la comparativa local.
async function playRoom(room, join, ansA, ansB, fns, state) {
  const key = deriveKey(room.code, room.salt);
  const qA = await api("/api/rooms/" + encodeURIComponent(room.code) + "/questions", { headers: { "x-player-id": room.playerId } });
  const qB = await api("/api/rooms/" + encodeURIComponent(room.code) + "/questions?playerId=" + encodeURIComponent(join.playerId));
  if (qA.themeName !== qB.themeName || qA.questions.length !== 10) {
    throw new Error("las preguntas de la sala no coinciden");
  }
  state.questions = qA.questions;
  const st1 = await sendAnswers(room.code, room.playerId, qA.themeIndex, encrypt(key, ansA));
  const st2 = await sendAnswers(room.code, join.playerId, qB.themeIndex, encrypt(key, ansB));
  if (st2.bothDone) completions++; // la sala se completa aquí, una sola vez
  const cmp = await api("/api/rooms/" + encodeURIComponent(room.code) + "/compare", { headers: { "x-player-id": room.playerId } });
  cmp.me = decryptText(key, cmp.meNameCipher);
  cmp.partner = decryptText(key, cmp.partnerNameCipher);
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
  const csp = home.headers.get("content-security-policy") || "";
  check("la CSP ya no admite 'unsafe-inline'", !csp.includes("'unsafe-inline'"), csp);
  check("la CSP limita guiones y estilos al propio origen",
    csp.includes("script-src 'self' 'wasm-unsafe-eval'") && csp.includes("style-src 'self'"), csp);
  const statsH = await raw("/api/stats");
  check("/api/stats sin token: 401", statsH.status === 401, "HTTP " + statsH.status);
  check("/api/stats también lleva las cabeceras", (statsH.headers.get("content-security-policy") || "").includes("default-src 'self'"));
  const statsWrong = await raw("/api/stats", { headers: { "x-stats-token": "incorrecto" } });
  check("/api/stats con token incorrecto: 401", statsWrong.status === 401, "HTTP " + statsWrong.status);
  const statsOk = await raw("/api/stats", { headers: { "x-stats-token": "token-de-prueba" } });
  check("/api/stats con token: 200", statsOk.status === 200 && typeof statsOk.data.roomsCreated === "number", "HTTP " + statsOk.status);
  const indexHtml = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  check("index.html sin script ni estilo en línea ni onclick",
    !/<script>(?![^<]*src)/.test(indexHtml.replace(/<script src=[^>]*>/g, "")) &&
    !indexHtml.includes("<style") && !/\son\w+=/.test(indexHtml) && !indexHtml.includes('style="'));
  check("index.html enlaza app.css y app.js",
    indexHtml.includes('href="app.css') && indexHtml.includes('src="app.js'));
  const appCss = await raw("/app.css");
  const appJs = await raw("/app.js");
  check("app.css y app.js se sirven", appCss.status === 200 && appJs.status === 200);
  const manifest = await api("/manifest.json");
  check("manifiesto de la app instalable", manifest.name === "Cuestionario en pareja" && manifest.display === "standalone" && manifest.icons.length >= 2);
  const sw = await raw("/sw.js");
  check("service worker servido", sw.status === 200, "HTTP " + sw.status);

  console.log("== Límite de 3 intentos fallidos ==");
  const wrong = "ZZZZZZZZ";
  const f1 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
  const f2 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
  const f3 = await raw("/api/rooms/" + wrong + "/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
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
  check("todos los caracteres del código están en el alfabeto alfanumérico (62)", [...room.code].every((c) => ALPHABET.includes(c)), room.code);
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
  const roomStateJson = JSON.stringify(await api("/api/rooms/" + encodeURIComponent(room.code)));
  check("el estado de la sala no expone respuestas", roomStateJson.indexOf("1,2,3") === -1);
  check("el servidor nunca recibe los nombres en claro",
    JSON.parse(roomStateJson).players.every((pl) => !("name" in pl) && typeof pl.nameCipher === "string") &&
    !("me" in played.cmp && played.cmp.meNameCipher === undefined) &&
    typeof played.cmp.meNameCipher === "string" && typeof played.cmp.partnerNameCipher === "string");
  check("el estado devuelve nameCipher de cada jugador",
    typeof JSON.parse(roomStateJson).players[0].nameCipher === "string" &&
    decryptText(keyA, JSON.parse(roomStateJson).players[0].nameCipher) === "Alex" &&
    decryptText(keyA, JSON.parse(roomStateJson).players[1].nameCipher) === "Sam");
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
  const plainName = await raw("/api/rooms/" + encodeURIComponent(room.code) + "/name", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: room.playerId, nameCipher: "Alex" }),
  });
  check("nombre en claro rechazado (400)", plainName.status === 400, "HTTP " + plainName.status);
  const foreignName = await raw("/api/rooms/" + encodeURIComponent(room.code) + "/name", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: "player-zzzz-9999", nameCipher: encryptText(keyA, "Eve") }),
  });
  check("nombre de quien no está en la sala: 403", foreignName.status === 403, "HTTP " + foreignName.status);
  try { await post("/api/rooms/ABCD/join", {}); check("código de 4 caracteres rechazado (400)", false); }
  catch (e) { check("código de 4 caracteres rechazado (400)", e.status === 400, "HTTP " + e.status); }
  const lower = room.code.toLowerCase();
  if (lower !== room.code) {
    try { await post("/api/rooms/" + encodeURIComponent(lower) + "/join", {}); check("código en minúsculas no entra (404/400)", false); }
    catch (e) { check("código en minúsculas no entra (404/400)", e.status === 404 || e.status === 400, "HTTP " + e.status); }
  }

  console.log("== Resultado hasta Terminar y salida de la sala ==");
  const cmpAgain = await api("/api/rooms/" + encodeURIComponent(room.code) + "/compare?playerId=" + encodeURIComponent(room.playerId));
  check("la comparativa sigue disponible después de completar", typeof cmpAgain.myCipher === "string");
  // Reenvío: no duplica el contador de completadas.
  const before = await getStats();
  await sendAnswers(room.code, room.playerId, played.qA.themeIndex, encrypt(keyA, ansA));
  const after = await getStats();
  check("reenviar no duplica las salas completadas",
    after.roomsCompleted === before.roomsCompleted && after.answersSubmitted === before.answersSubmitted + 1,
    JSON.stringify({ antes: before.roomsCompleted, despues: after.roomsCompleted }));
  const fin1 = await post("/api/rooms/" + encodeURIComponent(room.code) + "/finish", { playerId: room.playerId });
  check("al terminar uno, la sala sigue abierta para el otro", fin1.closed === false);
  const cmpPartner = await api("/api/rooms/" + encodeURIComponent(room.code) + "/compare", { headers: { "x-player-id": join.playerId } });
  check("la pareja aún ve su comparativa tras el Terminar del otro", typeof cmpPartner.myCipher === "string");
  const sendAfterFinish = await raw("/api/rooms/" + encodeURIComponent(room.code) + "/answers", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: room.playerId, themeIndex: played.qA.themeIndex, answers: encrypt(keyA, ansA) }),
  });
  check("responder tras Terminar: 409", sendAfterFinish.status === 409, "HTTP " + sendAfterFinish.status);
  const fin2 = await post("/api/rooms/" + encodeURIComponent(room.code) + "/finish", { playerId: join.playerId });
  alive--;
  check("al terminar los dos, la sala se cierra", fin2.closed === true);
  const gone = await raw("/api/rooms/" + encodeURIComponent(room.code) + "/compare", { headers: { "x-player-id": room.playerId } });
  check("sala cerrada: 404", gone.status === 404, "HTTP " + gone.status);
  const restoreClosed = await raw("/api/rooms/" + encodeURIComponent(room.code) + "/restore", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: room.playerId, nameCipher: room.nameCipher, salt: room.salt, date: "20261211", themeIndex: 0, answers: encrypt(keyA, ansA) }),
  });
  check("restaurar una sala cerrada: 410", restoreClosed.status === 410, "HTTP " + restoreClosed.status);
  // leave sigue funcionando para páginas ya abiertas (sala sin completar).
  const leaveRoom = await createRoom("Alex");
  const leaveJoin = await joinRoom(leaveRoom.code, "Sam");
  await post("/api/rooms/" + encodeURIComponent(leaveRoom.code) + "/leave", { playerId: leaveRoom.playerId });
  const mid = await api("/api/rooms/" + encodeURIComponent(leaveRoom.code));
  check("al salir uno (leave), la sala sigue con el otro",
    mid.players.length === 1 && decryptText(deriveKey(leaveRoom.code, leaveRoom.salt), mid.players[0].nameCipher) === "Sam");
  await post("/api/rooms/" + encodeURIComponent(leaveRoom.code) + "/leave", { playerId: leaveJoin.playerId });
  alive--;
  const gone2 = await raw("/api/rooms/" + encodeURIComponent(leaveRoom.code));
  check("al salir los dos (leave), la sala se borra (404)", gone2.status === 404, "HTTP " + gone2.status);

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
  const savedCode = "Rest0re1";
  const savedSalt = crypto.randomBytes(16).toString("base64");
  const savedKey = deriveKey(savedCode, savedSalt);
  const restore = (body) => post("/api/rooms/" + encodeURIComponent(savedCode) + "/restore", body);
  const rA = await restore({ playerId: "player-aaaa-1111", nameCipher: encryptText(savedKey, "Alex"), salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansA) });
  creates++; alive++; sends++;
  check("recuperar recrea la sala con el mismo código", rA.code === savedCode && rA.restored === true && rA.done === true && rA.bothDone === false);
  const rB = await restore({ playerId: "player-bbbb-2222", nameCipher: encryptText(savedKey, "Sam"), salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansB) });
  joins++; sends++; completions++;
  check("la pareja se reincorpora y la sala se completa", rB.bothDone === true && rB.restored === false);
  const cmpR = await api("/api/rooms/" + encodeURIComponent(savedCode) + "/compare?playerId=player-aaaa-1111");
  check("la comparativa de la sala recuperada descifra bien",
    JSON.stringify(decrypt(savedKey, cmpR.myCipher)) === JSON.stringify(ansA) &&
    JSON.stringify(decrypt(savedKey, cmpR.partnerCipher)) === JSON.stringify(ansB));
  const statsBeforeR = await getStats();
  await restore({ playerId: "player-aaaa-1111", nameCipher: encryptText(savedKey, "Alex"), salt: savedSalt, date: "20270101", themeIndex: 0, answers: encrypt(savedKey, ansA) });
  sends++;
  const statsAfterR = await getStats();
  check("re-recuperar no duplica las salas completadas",
    statsAfterR.roomsCompleted === statsBeforeR.roomsCompleted && statsAfterR.answersSubmitted === statsBeforeR.answersSubmitted + 1);
  const restoreRaw = (code, body) => raw("/api/rooms/" + encodeURIComponent(code) + "/restore", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const wrongSalt = await restoreRaw(savedCode, { playerId: "player-cccc-3333", nameCipher: encryptText(savedKey, "Eve"), salt: crypto.randomBytes(16).toString("base64"), date: "20270101", themeIndex: 0 });
  check("recuperar con otra sal: 409", wrongSalt.status === 409, "HTTP " + wrongSalt.status);
  const third = await restoreRaw(savedCode, { playerId: "player-cccc-3333", nameCipher: encryptText(savedKey, "Eve"), salt: savedSalt, date: "20270101", themeIndex: 0 });
  check("un tercero no entra en la sala recuperada: 409", third.status === 409, "HTTP " + third.status);
  const wrongTheme = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", nameCipher: encryptText(savedKey, "Eve"), salt: savedSalt, date: "20270101", themeIndex: 1 });
  check("tema que no es el de la fecha: 400", wrongTheme.status === 400, "HTTP " + wrongTheme.status);
  const future = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", nameCipher: encryptText(savedKey, "Eve"), salt: savedSalt, date: "20270102", themeIndex: 1 });
  check("sala del futuro: 400", future.status === 400, "HTTP " + future.status);
  const old = await restoreRaw("OtraSala", { playerId: "player-cccc-3333", nameCipher: encryptText(savedKey, "Eve"), salt: savedSalt, date: "20261230", themeIndex: 19 });
  check("sala de hace dos días: 400", old.status === 400, "HTTP " + old.status);
  const yesterday = await restoreRaw("AyerSala", { playerId: "player-dddd-4444", nameCipher: encryptText(savedKey, "Alex"), salt: savedSalt, date: "20261231", themeIndex: 20 });
  check("sala de ayer ya no se restaura: 400", yesterday.status === 400, "HTTP " + yesterday.status);
  const rejoin = await post("/api/rooms/" + encodeURIComponent(savedCode) + "/join", { playerId: "player-aaaa-1111" });
  check("volver a unirse con su playerId devuelve su lugar", rejoin.playerId === "player-aaaa-1111" && rejoin.salt === savedSalt);
  const rejoinBad = await raw("/api/rooms/" + encodeURIComponent(savedCode) + "/join", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: "player-zzzz-9999" }),
  });
  check("unirse a sala llena con otro playerId: 409", rejoinBad.status === 409, "HTTP " + rejoinBad.status);

  console.log("== Cierre a los 10 minutos de la comparativa ==");
  // Las salas A y B se completaron a las 16:00Z; a las 16:09 siguen
  // vivas y a las 16:10 se cierran y no se pueden restaurar.
  setTime("2027-01-01T16:09:00Z");
  const stillOpen = await raw("/api/rooms/" + encodeURIComponent(roomA.code));
  check("a los 9 minutos la sala completada sigue abierta", stillOpen.status === 200, "HTTP " + stillOpen.status);
  setTime("2027-01-01T16:10:00Z");
  const closedByTime = await raw("/api/rooms/" + encodeURIComponent(roomA.code));
  check("a los 10 minutos la sala se cierra (404)", closedByTime.status === 404, "HTTP " + closedByTime.status);
  const restoreByTime = await raw("/api/rooms/" + encodeURIComponent(roomA.code) + "/restore", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: roomA.playerId, nameCipher: roomA.nameCipher, salt: roomA.salt, date: "20270101", themeIndex: 0, answers: encrypt(deriveKey(roomA.code, roomA.salt), ansA) }),
  });
  check("restaurar la sala cerrada por tiempo: 410", restoreByTime.status === 410, "HTTP " + restoreByTime.status);
  const closedB = await raw("/api/rooms/" + encodeURIComponent(roomB.code));
  check("la otra sala completada también se cerró", closedB.status === 404, "HTTP " + closedB.status);
  alive -= 2;

  console.log("== Contadores de uso ==");
  const stats = await getStats();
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
    const r = await raw("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    if (r.status !== 200) { cOk = false; console.log("    sala " + i + ": HTTP " + r.status); }
    if (i === 1) rateRoom = r.data;
  }
  check("crear 10 salas en una hora: aceptadas", cOk);
  const c11 = await raw("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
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

  console.log("== Vinculación de dispositivos y sala automática (debug 1.4) ==");
  setTime("2027-01-03T16:00:00Z");
  function x25519Pair() {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("x25519");
    const raw = publicKey.export({ type: "spki", format: "der" }).subarray(-32);
    return { privateKey, publicRaw: raw };
  }
  function sharedSecret(mine, partnerRaw) {
    const partnerKey = crypto.createPublicKey({
      key: Buffer.concat([Buffer.from("302a300506032b656e032100", "hex"), partnerRaw]),
      format: "der", type: "spki",
    });
    const shared = crypto.diffieHellman({ privateKey: mine.privateKey, publicKey: partnerKey });
    return crypto.createHash("sha512").update(shared).digest().subarray(0, 32);
  }
  // Nota: el cliente usa BLAKE2b (generichash) sobre el secreto DH;
  // aquí basta comprobar que ambos derivan lo mismo con un hash.
  const pairA = x25519Pair(), pairB = x25519Pair();
  const link = await post("/api/link", { publicKey: pairA.publicRaw.toString("base64") });
  check("crear código de vinculación: 8 caracteres", link.code.length === 8);
  const st0 = await post("/api/link/" + link.code + "/status", { creatorToken: link.creatorToken });
  check("antes del canje no está vinculado", st0.linked === false);
  const redeem = await post("/api/link/" + link.code + "/redeem",
    { publicKey: pairB.publicRaw.toString("base64") });
  check("canjear devuelve la clave pública del creador",
    redeem.partnerPublicKey === pairA.publicRaw.toString("base64"));
  const st1 = await post("/api/link/" + link.code + "/status", { creatorToken: link.creatorToken });
  check("el creador recibe la clave pública de la pareja",
    st1.linked === true && st1.partnerPublicKey === pairB.publicRaw.toString("base64"));
  const secretA = sharedSecret(pairA, pairB.publicRaw);
  const secretB = sharedSecret(pairB, pairA.publicRaw);
  check("ambos derivan el mismo secreto compartido", secretA.equals(secretB));
  const reuse = await raw("/api/link/" + link.code + "/redeem", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicKey: pairB.publicRaw.toString("base64") }),
  });
  check("el código temporal es de un solo uso (404 tras entregar)", reuse.status === 404, "HTTP " + reuse.status);
  // Caducidad: código nuevo, reloj +11 minutos, canje rechazado.
  const link2 = await post("/api/link", { publicKey: pairA.publicRaw.toString("base64") });
  setTime("2027-01-03T16:11:00Z");
  const expired = await raw("/api/link/" + link2.code + "/redeem", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicKey: pairB.publicRaw.toString("base64") }),
  });
  check("código temporal caducado a los 10 minutos: 404", expired.status === 404, "HTTP " + expired.status);
  setTime("2027-01-03T16:12:00Z");
  // Sala automática: ambos derivan código, sal y playerId del secreto.
  function dailyData(secret, device) {
    const date = "20270103";
    const h = (label) => crypto.createHmac("sha256", secret).update(label).digest();
    const bytes = h("en-pareja-sala-" + date);
    let code = "";
    for (const b of bytes) { if (code.length < 8 && b < 248) code += ALPHABET[b % 62]; }
    return { code, salt: h("en-pareja-sal-" + date).subarray(0, 16).toString("base64"),
             playerId: h("en-pareja-jugador-" + date + "-" + device).subarray(0, 18).toString("base64url") };
  }
  const dailyA = dailyData(secretA, "telA"), dailyB = dailyData(secretB, "telB");
  check("ambos derivan el mismo código de sala del día", dailyA.code === dailyB.code && dailyA.code.length === 8);
  check("ambos derivan la misma sal", dailyA.salt === dailyB.salt);
  check("cada teléfono deriva un playerId distinto", dailyA.playerId !== dailyB.playerId);
  const autoA = await post("/api/rooms/auto", dailyA);
  check("primer entrante crea la sala automática", autoA.created === true && autoA.code === dailyA.code);
  const autoB = await post("/api/rooms/auto", dailyB);
  check("segundo entrante se une a la misma sala", autoB.created === false && autoB.code === dailyA.code);
  const autoAgain = await post("/api/rooms/auto", dailyA);
  check("reentrar devuelve el mismo lugar", autoAgain.playerId === dailyA.playerId);
  // Día completado: ambos terminan y la sala automática no se recrea.
  await sendName(autoA.code, autoA.playerId, autoA.salt, "Ana");
  await sendName(autoB.code, autoB.playerId, autoB.salt, "Luis");
  const keyAuto = deriveKey(autoA.code, autoA.salt);
  await post("/api/rooms/" + autoA.code + "/answers",
    { playerId: autoA.playerId, themeIndex: autoA.themeIndex, answers: encrypt(keyAuto, ansA) });
  await post("/api/rooms/" + autoB.code + "/answers",
    { playerId: autoB.playerId, themeIndex: autoB.themeIndex, answers: encrypt(keyAuto, ansA) });
  await post("/api/rooms/" + autoA.code + "/finish", { playerId: autoA.playerId });
  await post("/api/rooms/" + autoB.code + "/finish", { playerId: autoB.playerId });
  const autoClosed = await raw("/api/rooms/auto", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dailyA),
  });
  check("día completado: la sala automática no se recrea (410)", autoClosed.status === 410, "HTTP " + autoClosed.status);


  console.log("\nResultado: " + pass + " OK, " + fail + " fallos.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PRUEBA:", e); process.exit(2); });
