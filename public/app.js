function keepAlivePing(){fetch("/api/health").catch(function(){});}
setInterval(keepAlivePing,10*60*1000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)keepAlivePing();});
"use strict";
/* Apariencia elegida: clasico (original), claro, oscuro,
   sistema (sigue al teléfono) y las de temporada navidad, fin
   y nuevo como apariencias independientes elegibles. Además,
   en sus fechas fijadas (hora de Cuba del servidor) la de
   temporada se pone automática y manda sobre la elegida; fuera
   de esas fechas vuelve la elegida. Persistente local en
   cq-appearance (la elección no se sobrescribe). */
var serverOffsetMs = 0;
try { serverOffsetMs = Number(localStorage.getItem("cq-server-offset")) || 0; } catch (e) {}
function serverNowMs() { return Date.now() + serverOffsetMs; }
function autoSeasonAppearance(ms) {
  var cuba = new Date(ms - 4 * 3600 * 1000);
  var m = cuba.getUTCMonth() + 1, d = cuba.getUTCDate();
  var secs = cuba.getUTCHours() * 3600 + cuba.getUTCMinutes() * 60 + cuba.getUTCSeconds();
  if (m === 12 && d >= 14 && d <= 25) return "navidad";
  if (m === 12 && d >= 26 && d <= 30) return "fin";
  if (m === 12 && d === 31) return secs < 23 * 3600 + 59 * 60 + 50 ? "fin" : "nuevo";
  if (m === 1 && d <= 2) return "nuevo";
  return null;
}
var activeAutoSeason = null;
function refreshAppearanceSeason() {
  var auto = autoSeasonAppearance(serverNowMs());
  if (auto === activeAutoSeason) return;
  var cur = "clasico";
  try { cur = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
  applyAppearance(cur);
}
var SEASON_TEXT = {
  navidad: "¡Feliz Navidad, en pareja!",
  fin: "Fin de año, en pareja",
  nuevo: "¡Feliz Año Nuevo, en pareja!"
};
var THEME_COLORS = {
  clasico: "#120e1f", claro: "#f6f2fb", oscuro: "#09090e",
  navidad: "#0d1a14", fin: "#171208", nuevo: "#0a1226"
};
var snowState = null;
function stopSnow() {
  if (!snowState) return;
  snowState.running = false;
  if (snowState.canvas.parentNode) snowState.canvas.parentNode.removeChild(snowState.canvas);
  snowState = null;
}
/* Copos de nieve cayendo (solo apariencia Navidad): lienzo
   ligero, pausa si la pestaña se oculta. */
function startSnow() {
  if (snowState) return;
  var canvas = document.createElement("canvas");
  canvas.className = "snow-canvas";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var flakes = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);
  for (var i = 0; i < 70; i++) {
    flakes.push({
      x: Math.random(), y: Math.random(),
      r: 1 + Math.random() * 2.6,
      speed: .0006 + Math.random() * .0014,
      sway: Math.random() * Math.PI * 2
    });
  }
  snowState = { canvas: canvas, flakes: flakes, running: !document.hidden };
  if (snowState.running) startSnowTick(ctx, canvas);
}
document.addEventListener("visibilitychange", function () {
  if (!snowState) return;
  var was = snowState.running;
  snowState.running = !document.hidden;
  if (snowState.running && !was) startSnowResume();
});
function startSnowResume() {
  var canvas = snowState.canvas;
  var ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  startSnowTick(ctx, canvas);
}
function startSnowTick(ctx, canvas) {
  if (!snowState || !snowState.running) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  snowState.flakes.forEach(function (f) {
    f.y += f.speed;
    f.sway += .01;
    if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
    var x = (f.x + Math.sin(f.sway) * .008) * canvas.width;
    ctx.beginPath();
    ctx.arc(x, f.y * canvas.height, f.r, 0, Math.PI * 2);
    ctx.fill();
  });
  requestAnimationFrame(function () { startSnowTick(ctx, canvas); });
}
function applyAppearance(choice) {
  var valid = ["clasico", "claro", "oscuro", "sistema", "navidad", "fin", "nuevo"];
  if (valid.indexOf(choice) < 0) choice = "clasico";
  var auto = autoSeasonAppearance(serverNowMs());
  activeAutoSeason = auto;
  var resolved = auto || choice;
  if (!auto && choice === "sistema") {
    resolved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "claro" : "oscuro";
  }
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-choice", choice);
  if (auto) document.documentElement.setAttribute("data-theme-auto", auto);
  else document.documentElement.removeAttribute("data-theme-auto");
  if (document.body) {
    document.body.setAttribute("data-theme", resolved);
    document.body.removeAttribute("data-season");
  }
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[resolved] || THEME_COLORS.clasico);
  var scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) scheme.setAttribute("content", resolved === "claro" ? "light" : "dark");
  document.querySelectorAll('input[name="appearance"]').forEach(function (r) {
    r.checked = (r.value === choice);
  });
  try { localStorage.setItem("cq-appearance", choice); } catch (e) {}
  /* Cartel y nieve si la apariencia activa es de temporada. */
  var banner = document.querySelector(".season-banner");
  if (SEASON_TEXT[resolved]) {
    if (!banner) {
      banner = document.createElement("p");
      banner.className = "season-banner";
      var wrap = document.querySelector(".wrap");
      if (wrap) wrap.insertBefore(banner, wrap.firstChild);
    }
    if (banner) banner.textContent = SEASON_TEXT[resolved];
  } else if (banner && banner.parentNode) {
    banner.parentNode.removeChild(banner);
  }
  if (resolved === "navidad") startSnow(); else stopSnow();
}
function chosenSeason() {
  var auto = autoSeasonAppearance(serverNowMs());
  if (auto) return auto;
  var choice = "clasico";
  try { choice = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
  return SEASON_TEXT[choice] ? choice : null;
}
(function () {
  var saved = "clasico";
  try { saved = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
  applyAppearance(saved);
  setInterval(refreshAppearanceSeason, 15000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refreshAppearanceSeason();
  });
  document.querySelectorAll('input[name="appearance"]').forEach(function (r) {
    r.addEventListener("change", function () { applyAppearance(r.value); });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: light)");
    var onSys = function () {
      var cur = "clasico";
      try { cur = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
      if (cur === "sistema") applyAppearance("sistema");
    };
    if (mq.addEventListener) mq.addEventListener("change", onSys);
    else if (mq.addListener) mq.addListener(onSys);
  }
})();

var DEPENDS = 16;
var CUSTOM = 32;
var state = {
  code: null, playerId: null, myName: "", date: "", themeName: "", themeIndex: null,
  questions: [], answers: [], custom: [], pollTimer: null
};

/* ---------- Fecha y cuenta atrás ---------- */
var now = new Date(serverNowMs() - 4 * 3600 * 1000);
var MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
var DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
document.getElementById("dateChip").textContent =
  DIAS[now.getUTCDay()] + " " + now.getUTCDate() + " de " + MESES[now.getUTCMonth()];
/* ---------- Tarjeta de medianoche ----------
 * Cuando hoy no hay tema, la tarjeta cubre la página y difumina
 * lo que queda detrás. A medianoche desaparece sola: el cambio
 * de día se detecta en la cuenta atrás, al volver a la pestaña
 * y con un reintento cada 30 s, por si el teléfono estaba dormido. */
var noThemeToday = false;
var lastDay = now.getUTCDate();
function showMidnightOverlay() {
  document.getElementById("midnightOverlay").classList.remove("hidden");
}
function hideMidnightOverlay() {
  document.getElementById("midnightOverlay").classList.add("hidden");
  document.getElementById("roomMsg").textContent = "";
  noThemeToday = false;
}
function retryToday() {
  loadToday().then(hideMidnightOverlay).catch(function () {});
}
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && noThemeToday) retryToday();
});
setInterval(function () { if (noThemeToday) retryToday(); }, 30000);
/* Ping cada 10 minutos para que Render no duerma el servicio
 * mientras la app esté abierta (en segundo plano Android puede
 * pausar temporizadores; al volver a primer plano se hace uno). */
function pingServer() {
  fetch("/api/health", { cache: "no-store" }).catch(function () {});
}
setInterval(pingServer, 10 * 60 * 1000);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) pingServer();
});
/* Medianoche de Cuba (UTC-4 fijo): ms hasta el próximo tema. */
function msToNextCubaMidnight() {
  var cubaNow = new Date(serverNowMs() - 4 * 60 * 60 * 1000);
  var next = Date.UTC(cubaNow.getUTCFullYear(), cubaNow.getUTCMonth(),
    cubaNow.getUTCDate() + 1, 4, 0, 0);
  return Math.max(0, next - serverNowMs());
}
function fmtCountdown(ms) {
  var s = Math.floor(ms / 1000);
  return String(Math.floor(s / 3600)).padStart(2, "0") + ":" +
    String(Math.floor(s % 3600 / 60)).padStart(2, "0") + ":" +
    String(s % 60).padStart(2, "0");
}
var lastCubaDay = null;
function tickCountdown() {
  var t = new Date(serverNowMs() - 4 * 3600 * 1000);
  if (t.getUTCDate() !== lastDay) {
    lastDay = t.getUTCDate();
    if (noThemeToday) retryToday();
  }
  var cubaDay = cubaTodayStrLocal();
  if (lastCubaDay && cubaDay !== lastCubaDay) {
    // Nuevo cuestionario disponible: refrescar y avisar.
    retryToday();
    if (typeof refreshLinkUI === "function") refreshLinkUI();
    notifyQuestionAvailable();
  }
  lastCubaDay = cubaDay;
  var diff = msToNextCubaMidnight();
  var h = Math.floor(diff / 3600000), m = Math.floor(diff % 3600000 / 60000), s = Math.floor(diff % 60000 / 1000);
  var text = String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  document.getElementById("countdown").textContent = text;
  var pct = document.getElementById("playCountdownTime");
  if (pct) pct.textContent = fmtCountdown(msToNextCubaMidnight());
  var cardCd = document.getElementById("midnightCountdown");
  if (cardCd) cardCd.textContent = text;
}
tickCountdown();
setInterval(tickCountdown, 1000);

/* ---------- Pestañas: Inicio · Dinámicas · Configuración ---------- */
document.getElementById("guideConfigBtn").addEventListener("click", function () {
  document.getElementById("guideBox").classList.remove("hidden");
});
document.getElementById("guideCloseBtn").addEventListener("click", function () {
  document.getElementById("guideBox").classList.add("hidden");
});
document.getElementById("guideBox").addEventListener("click", function (e) {
  if (e.target === this) this.classList.add("hidden");
});
var currentTab = "inicio";
var tabsLocked = false;
function activateTab(name) {
  currentTab = name;
  ["inicio", "jugar", "config"].forEach(function (t) {
    document.getElementById("tab-" + t).classList.toggle("hidden", t !== name);
    var btn = document.getElementById("tabBtn-" + t);
    btn.classList.toggle("active", t === name);
    btn.setAttribute("aria-selected", t === name ? "true" : "false");
  });
  // La posición vertical se mantiene igual entre pestañas.
}
function setTabsLocked(locked) {
  tabsLocked = locked;
  ["inicio", "config"].forEach(function (t) {
    document.getElementById("tabBtn-" + t).disabled = locked;
  });
}
["inicio", "jugar", "config"].forEach(function (t) {
  document.getElementById("tabBtn-" + t).addEventListener("click", function () {
    if (tabsLocked && t !== "jugar") return;
    activateTab(t);
  });
});
// Deslizar a izquierda/derecha cambia de pestaña, salvo si el
// gesto empieza dentro del apartado de racha (#streakPanel): esa
// zona queda inhibida para que solo se deslice la racha (su rail
// de Recuerdos) sin cambiar de pestaña (debug143z8).
(function () {
  var order = ["inicio", "jugar", "config"];
  var startX = null, startY = null, swipeInhibited = false;
  document.addEventListener("touchstart", function (e) {
    swipeInhibited = !!(e.target && e.target.closest &&
      e.target.closest("#streakPanel"));
    if (swipeInhibited) { startX = startY = null; return; }
    var t = e.changedTouches[0];
    startX = t.clientX; startY = t.clientY;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (swipeInhibited) {
      swipeInhibited = false;
      startX = startY = null;
      return;
    }
    if (startX === null || tabsLocked) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - startX, dy = t.clientY - startY;
    startX = startY = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var i = order.indexOf(currentTab);
    var next = dx < 0 ? i + 1 : i - 1;
    if (next >= 0 && next < order.length) activateTab(order[next]);
  }, { passive: true });
  document.addEventListener("touchcancel", function () {
    swipeInhibited = false;
    startX = startY = null;
  }, { passive: true });
})();
function goToName(msgSetter) {
  msgSetter("Escribe tu nombre primero, en Configuración.");
  activateTab("config");
  document.getElementById("nameInput").focus();
}

/* Menús de Dinámicas (debug143z3): cuestionario diario,
   gratitud y cupones como filas de acceso estilo Configuración,
   cada uno con su vista y ‹ Dinámicas para volver. */
function updateQuizMenuStatus() {
  var el = document.getElementById("dynQuizMenuStatus"); if (!el) return;
  var t = document.getElementById("quizThemeName");
  var q = document.getElementById("quizStatus");
  var theme = t ? t.textContent.trim() : "";
  el.textContent = (theme && theme !== "…" ? theme + " · " : "") +
    (q ? q.textContent : "");
}
function setQuizStatus(text) {
  var q = document.getElementById("quizStatus");
  if (q) q.textContent = text;
  updateQuizMenuStatus();
}
function openDynView(name) {
  document.getElementById("dynMenu").classList.add("hidden");
  document.querySelectorAll(".dyn-view").forEach(function (v) { v.classList.add("hidden"); });
  var v = document.getElementById("dynView-" + name);
  if (v) v.classList.remove("hidden");
}
function closeDynViews() {
  document.querySelectorAll(".dyn-view").forEach(function (v) { v.classList.add("hidden"); });
  document.getElementById("dynMenu").classList.remove("hidden");
}

function show(id) {
  ["roomScreen", "quizScreen", "waitScreen", "resultsSection"].forEach(function (s) {
    document.getElementById(s).classList.toggle("hidden", s !== id);
  });
  if (id === "roomScreen") {
    // Fuera de partida: Dinámicas vuelve a sus menús, pestañas
    // libres y de vuelta a Inicio.
    closeDynViews();
    setTabsLocked(false);
    activateTab("inicio");
    refreshLinkUI();
  } else if (id) {
    // En partida la vista del cuestionario se abre sola, también
    // al retomar la sala al abrir la app.
    openDynView("cuestionario");
    setQuizStatus(id === "quizScreen" ? "Respondiendo"
      : id === "waitScreen" ? "Esperando a tu pareja"
      : "Comparativa lista");
    // En partida (compartir, responder, esperar, comparativa):
    // pestaña Dinámicas y resto bloqueado; de la comparativa solo
    // se sale con Terminar, como siempre.
    activateTab("jugar");
    setTabsLocked(false); // 1.4.2: pestañas libres en partida
    document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function api(path, opts) {
  let res;
  try {
    res = await fetch(path, opts);
  } catch (e) {
    throw new Error("No se pudo conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.");
  }
  const data = await res.json().catch(function () { return {}; });
  if (data && data.serverNow) {
    serverOffsetMs = data.serverNow - Date.now();
    try { localStorage.setItem("cq-server-offset", String(serverOffsetMs)); } catch (e) {}
    refreshAppearanceSeason();
  }
  if (!res.ok) throw new Error(data.error || "El servidor devolvió un error. Vuelve a intentarlo.");
  return data;
}

/* ---------- Cifrado de extremo a extremo (ChaCha20-Poly1305) ----------
 * Las respuestas se cifran EN EL TELÉFONO antes de enviarse:
 * el servidor solo guarda un texto cifrado que no puede leer.
 * La clave se deriva del código de sala (8 caracteres) con
 * PBKDF2-SHA256 (600.000 iteraciones, recomendación OWASP) y
 * la sal de la sala, que el servidor guarda y comparte: la
 * sal NO es secreta, solo evita que dos salas con el mismo
 * código deriven la misma clave. Cada envío usa un nonce
 * nuevo de 12 bytes; el paquete guardado es base64 con el
 * nonce delante del cifrado (nonce + cifrado + etiqueta).
 * libsodium aporta ChaCha20-Poly1305 (WebCrypto no lo
 * incluye) y detecta cualquier manipulación al descifrar.
 * La clave vive SOLO en memoria: nunca se guarda en
 * localStorage; al reabrir la página se deriva de nuevo
 * con el código guardado y la sal de la sala. */
var roomKey = null; // Uint8Array de 32 bytes, solo en memoria
var roomKeySalt = null;
/* Carga del cifrado a prueba de fallos: si los scripts de
 * libsodium no llegaron (red lenta, servidor despertando) o
 * su inicialización falló, se vuelven a cargar en el momento
 * y se espera a que estén listos, con un segundo intento.
 * Solo si todo eso falla se avisa. Se comprueba ANTES de
 * crear o unirse a una sala, para no dejar salas huérfanas. */
var sodiumPromise = null;
function loadScript(src) {
  return new Promise(function (resolve, reject) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = function () { reject(new Error("load")); };
    document.head.appendChild(s);
  });
}
function sodiumReady() {
  if (typeof window.sodium === "undefined") return Promise.reject(new Error("missing"));
  return Promise.race([
    window.sodium.ready,
    new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error("timeout")); }, 20000);
    })
  ]);
}
function ensureSodium() {
  if (!sodiumPromise) {
    sodiumPromise = sodiumReady().catch(function () {
      return loadScript("libsodium.js")
        .then(function () { return loadScript("libsodium-wrappers.js"); })
        .then(sodiumReady)
        .catch(function () {
          var bust = "?r=" + Date.now();
          return loadScript("libsodium.js" + bust)
            .then(function () { return loadScript("libsodium-wrappers.js" + bust); })
            .then(sodiumReady);
        });
    }).catch(function () {
      sodiumPromise = null; // el próximo toque vuelve a intentarlo
      throw new Error("No se pudo cargar el cifrado. Revisa tu conexión y recarga la página.");
    });
  }
  return sodiumPromise;
}
async function ensureRoomKey(code, saltB64) {
  if (roomKey && roomKeySalt === saltB64) return roomKey;
  await ensureSodium();
  var salt = sodium.from_base64(saltB64, sodium.base64_variants.ORIGINAL);
  var keyMaterial = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]);
  var bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt, iterations: 600000, hash: "SHA-256" },
    keyMaterial, 256);
  roomKey = new Uint8Array(bits);
  roomKeySalt = saltB64;
  return roomKey;
}
function encryptText(text) {
  if (!roomKey) throw new Error("Falta la clave de la sala. Vuelve a entrar con el código.");
  var nonce = sodium.randombytes_buf(12);
  var msg = sodium.from_string(text);
  var ct = sodium.crypto_aead_chacha20poly1305_ietf_encrypt(msg, null, null, nonce, roomKey);
  var packed = new Uint8Array(nonce.length + ct.length);
  packed.set(nonce, 0);
  packed.set(ct, nonce.length);
  return sodium.to_base64(packed, sodium.base64_variants.ORIGINAL);
}
function decryptText(packedB64) {
  if (!roomKey) throw new Error("Falta la clave de la sala. Vuelve a entrar con el código.");
  var packed = sodium.from_base64(packedB64, sodium.base64_variants.ORIGINAL);
  var nonce = packed.slice(0, 12);
  var ct = packed.slice(12);
  var pt = sodium.crypto_aead_chacha20poly1305_ietf_decrypt(null, ct, null, nonce, roomKey);
  return sodium.to_string(pt);
}
function encryptAnswers(answers) { return encryptText(JSON.stringify({ a: answers, c: state.custom || [] })); }
function decryptAnswers(packedB64) {
  var v = JSON.parse(decryptText(packedB64));
  if (Array.isArray(v)) return { a: v, c: [] };
  return { a: v.a || [], c: v.c || [] };
}
/* Nombre cifrado igual que las respuestas (1.3.1): el servidor
 * solo guarda nameCipher. Se envía en el paso 2 de crear/unirse,
 * cuando ya hay código+sal para derivar la clave. */
function encryptName(name) { return encryptText(name); }
function decryptName(nameCipher, fallback) {
  if (!nameCipher) return fallback;
  try {
    var n = decryptText(nameCipher).trim().slice(0, 30);
    return n || fallback;
  } catch (e) { return fallback; }
}
async function sendNameCipher(code, playerId, name) {
  var nameCipher = encryptName(name);
  await api("/api/rooms/" + encodeURIComponent(code) + "/name", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId: playerId, nameCipher: nameCipher })
  });
  try { localStorage.setItem("cq-name-cipher", nameCipher); } catch (e) {}
  return nameCipher;
}
function validAnswersLocal(values) {
  if (!Array.isArray(values) || values.length !== 10) return false;
  return values.every(function (v) { return Number.isInteger(v) && v >= 1 && v <= 32; });
}

/* ---------- Comparativa en local ----------
 * El servidor ya no calcula la comparativa (no puede: no
 * descifra las respuestas). Cada teléfono descifra las dos
 * respuestas con la clave de la sala y compara aquí, con la
 * misma lógica de siempre: igual = perfecta; comparten al
 * menos una respuesta y ninguna es «Depende» = parcial. */
function normCustom(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/\s+/g, " ");
}
function compareValuesLocal(a, b, ca, cb) {
  if (a === CUSTOM && b === CUSTOM)
    return normCustom(ca) && normCustom(ca) === normCustom(cb) ? "perfect" : "partial";
  if (a === CUSTOM || b === CUSTOM)
    return (a === DEPENDS || b === DEPENDS) ? "none" : "partial";
  if (a === b) return "perfect";
  if (a !== DEPENDS && b !== DEPENDS && (a & b) !== 0) return "partial";
  return "none";
}
function labelsForLocal(qi, val, customText) {
  if (val === CUSTOM) return [customText || "Respuesta personalizada"];
  if (val === DEPENDS) return ["Depende"];
  var out = [];
  state.questions[qi].o.forEach(function (label, oi) {
    if (val & (1 << oi)) out.push(label);
  });
  return out;
}
function buildComparisonLocal(cmp, myAnswers, partnerAnswers, myCustom, partnerCustom) {
  var counts = { perfect: 0, partial: 0, none: 0 };
  var results = state.questions.map(function (item, qi) {
    var mine = myAnswers[qi], theirs = partnerAnswers[qi];
    var kind = compareValuesLocal(mine, theirs, (myCustom || [])[qi], (partnerCustom || [])[qi]);
    counts[kind]++;
    return {
      n: qi + 1, q: item.q, kind: kind,
      mine: labelsForLocal(qi, mine, (myCustom || [])[qi]),
      theirs: labelsForLocal(qi, theirs, (partnerCustom || [])[qi]),
      shared: kind === "partial" && mine !== CUSTOM && theirs !== CUSTOM ? labelsForLocal(qi, mine & theirs) : []
    };
  });
  return {
    code: cmp.code, date: cmp.date, themeName: cmp.themeName,
    me: cmp.me, partner: cmp.partner,
    perfect: counts.perfect, partial: counts.partial, none: counts.none,
    score: counts.perfect + counts.partial,
    percent: (counts.perfect + counts.partial) * 10,
    results: results
  };
}
// Trae los dos textos cifrados, los descifra y muestra el resultado.
// Si la sala desapareció (reinicio del servicio), se recupera
// desde lo guardado en el teléfono y se reintenta una vez; si
// la pareja aún no volvió, se espera en la pantalla de espera.
async function loadComparisonAndRender(retried) {
  var cmp;
  try {
    if (!state.questions.length) await loadRoomQuestions();
    cmp = await api("/api/rooms/" + encodeURIComponent(state.code) + "/compare", { headers: { "x-player-id": state.playerId } });
  } catch (e) {
    if (!retried && /no existe o ya caducó|No perteneces/.test(e.message)) {
      var r = await restoreRoom();
      if (r) return loadComparisonAndRender(true);
    }
    if (/Todavía falta/.test(e.message)) {
      show("waitScreen");
      startPolling();
      return;
    }
    throw e;
  }
  var myAnswers, partnerAnswers;
  try {
    var minePack = decryptAnswers(cmp.myCipher);
    var partnerPack = decryptAnswers(cmp.partnerCipher);
    myAnswers = minePack.a; partnerAnswers = partnerPack.a;
    var myCustom = minePack.c, partnerCustom = partnerPack.c;
    cmp.me = decryptName(cmp.meNameCipher, state.myName || "Tú");
    cmp.partner = decryptName(cmp.partnerNameCipher, "Tu pareja");
  } catch (e) {
    throw new Error("No se pudieron descifrar las respuestas. Vuelve a entrar a la sala con el código.");
  }
  if (!validAnswersLocal(myAnswers) || !validAnswersLocal(partnerAnswers)) {
    throw new Error("No se pudieron descifrar las respuestas. Vuelve a entrar a la sala con el código.");
  }
  renderResults(buildComparisonLocal(cmp, myAnswers, partnerAnswers, myCustom, partnerCustom));
}

/* ---------- Recuperar la sala tras un reinicio ----------
 * Las salas viven en la memoria del servidor: si el servicio
 * se reinicia o se duerme a mitad de partida, la sala
 * desaparece. Este teléfono guarda lo necesario para
 * reconstruirla tal cual (código, sal, fecha, tema y las
 * respuestas ya cifradas), y el servidor la recrea con el
 * mismo código y la misma sal, así la clave no cambia y la
 * comparativa sigue funcionando cuando la pareja también
 * vuelve. La sal es pública y las respuestas guardadas van
 * cifradas: nada sensible queda en el teléfono. */
function saveRoomLocal(r) {
  try {
    if (r.code) localStorage.setItem("cq-room", r.code);
    if (r.playerId) localStorage.setItem("cq-player", r.playerId);
    if (r.name) localStorage.setItem("cq-name", r.name);
    if (r.nameCipher) localStorage.setItem("cq-name-cipher", r.nameCipher);
    if (r.salt) localStorage.setItem("cq-salt", r.salt);
    if (r.date) localStorage.setItem("cq-date", r.date);
    if (r.themeIndex !== undefined && r.themeIndex !== null) {
      localStorage.setItem("cq-theme-index", String(r.themeIndex));
    }
  } catch (e) {}
}
function clearRoomLocal() {
  ["cq-room", "cq-player", "cq-name", "cq-name-cipher", "cq-salt", "cq-date",
   "cq-theme-index", "cq-my-answers", "cq-submitted"].forEach(function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  });
  clearDraft();
}
function cubaTodayStrLocal() {
  var cubaNow = new Date(serverNowMs() - 4 * 60 * 60 * 1000);
  return "" + cubaNow.getUTCFullYear() +
    String(cubaNow.getUTCMonth() + 1).padStart(2, "0") +
    String(cubaNow.getUTCDate()).padStart(2, "0");
}
async function restoreRoom(manualCode) {
  // Día ya completado en este teléfono: la sala no se recrea.
  if (localStorage.getItem("cq-done-date") === cubaTodayStrLocal()) return null;
  var code = localStorage.getItem("cq-room");
  // Sin vincular, restaurar exige escribir el código guardado.
  // Vinculado, la sala automática se reconstruye sola tras un
  // reinicio del servidor, con las respuestas guardadas.
  var linked = !!localStorage.getItem("cq-link-secret");
  if (!linked && (!manualCode || manualCode !== code)) return null;
  if (manualCode && manualCode !== code) return null;
  var playerId = localStorage.getItem("cq-player");
  var name = localStorage.getItem("cq-name");
  var nameCipher = localStorage.getItem("cq-name-cipher");
  var salt = localStorage.getItem("cq-salt");
  var date = localStorage.getItem("cq-date");
  var themeIndex = localStorage.getItem("cq-theme-index");
  if (!code || !playerId || !salt || !date || themeIndex === null) return null;
  if (!nameCipher && name) {
    // Sala guardada por una página anterior a la 1.3.1: se cifra
    // el nombre ahora, con el código y la sal guardados.
    try {
      await ensureRoomKey(code, salt);
      nameCipher = encryptName(name);
      localStorage.setItem("cq-name-cipher", nameCipher);
    } catch (e) { return null; }
  }
  if (!nameCipher) return null;
  var body = {
    playerId: playerId, nameCipher: nameCipher, salt: salt, date: date,
    themeIndex: parseInt(themeIndex, 10)
  };
  // Si el historial ya tiene el resultado de hoy, la partida se
  // completó: no se recrea una sala nueva en solitario tras un
  // reinicio (la marca de Terminar pudo no llegar a guardarse).
  try {
    var hist = JSON.parse(localStorage.getItem("cq-history") || "[]");
    if (hist.some(function (h) { return h.date === date; })) body.doneToday = true;
  } catch (e) {}
  var mine = localStorage.getItem("cq-my-answers");
  if (mine && localStorage.getItem("cq-submitted")) body.answers = mine;
  try {
    var r = await api("/api/rooms/" + encodeURIComponent(code) + "/restore", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    state.code = r.code; state.playerId = r.playerId;
    state.myName = localStorage.getItem("cq-name") || state.myName;
    saveRoomLocal(r);
    try { await ensureRoomKey(r.code, r.salt); } catch (e) {}
    return r;
  } catch (e) {
    if (/ya se cerró|ya terminaste hoy/.test(e.message)) {
      try { localStorage.setItem("cq-done-date", date); } catch (e2) {}
      clearRoomLocal();
    }
    return null;
  }
}

/* ---------- Cargar preguntas de hoy desde el servidor ----------
 * Solo para mostrar el tema del día en la pantalla inicial.
 * El cuestionario de la partida NO sale de aquí: sale de la
 * sala (loadRoomQuestions), para que los dos respondan
 * exactamente las preguntas del tema de su sala. */
async function loadToday() {
  const t = await api("/api/today");
  if (t.serverNow) serverOffsetMs = t.serverNow - Date.now();
  state.date = t.date;
  state.themeName = t.themeName;
  state.questions = t.questions;
  document.getElementById("themeName").textContent = t.themeName;
  document.getElementById("quizThemeName").textContent = t.themeName;
  updateQuizMenuStatus();
  return t;
}
loadToday().catch(function (e) {
  // Sin tema hoy (p. ej. antes del primer lote): no es un error de
  // conexión, así que se avisa en tono normal y se dice cuándo
  // llega el nuevo tema: a medianoche.
  if (e.message.indexOf("Hoy no hay cuestionario") === 0) {
    noThemeToday = true;
    document.getElementById("themeName").textContent = "Próximo tema a medianoche";
    document.getElementById("quizThemeName").textContent = "Próximo tema a medianoche";
    updateQuizMenuStatus();
    document.getElementById("roomMsg").textContent = e.message;
    document.getElementById("roomMsg").className = "msg";
    // La tarjeta cubre la página hasta medianoche, salvo que haya
    // una sala guardada que retomar: la sala de ayer sigue viva 24 h.
    if (!localStorage.getItem("cq-room")) showMidnightOverlay();
  } else {
    document.getElementById("roomMsg").textContent = "No se pudo cargar el cuestionario: " + e.message;
    document.getElementById("roomMsg").className = "msg err";
  }
});

/* ---------- Pantalla de sala ---------- */
var roomMsg = document.getElementById("roomMsg");
function setRoomMsg(text, ok) {
  roomMsg.textContent = text;
  roomMsg.className = "msg " + (ok ? "ok" : "err");
}

/* ---------- Retomar la sala si se cerró la pestaña ----------
 * Si el teléfono guardó la sala, el jugador vuelve a su mismo
 * lugar: a responder si no terminó, a esperar si ya respondió,
 * o al resultado si los dos terminaron. Nunca crea otro jugador
 * ni ocupa el lugar de la pareja. */
// Entra a la sala según su estado: a responder, a esperar o
// al resultado. Sirve igual al retomar que al recuperar.
async function enterRoom(r) {
  state.code = r.code; state.playerId = r.playerId;
  state.myName = localStorage.getItem("cq-name") || state.myName;
  // La clave se deriva del código guardado y la sal de la
  // sala; sin ella no se pueden descifrar las respuestas.
  await ensureRoomKey(r.code, r.salt);
  saveRoomLocal(r);
  if (r.bothDone) {
    await loadComparisonAndRender();
  } else if (r.done) {
    show("waitScreen");
    renderWait({ players: r.players });
    startPolling();
  } else {
    startQuiz();
  }
}
async function resumeSession() {
  var code = localStorage.getItem("cq-room");
  var playerId = localStorage.getItem("cq-player");
  var name = localStorage.getItem("cq-name");
  if (!code || !playerId) return false;
  // Día ya completado (pulsó Terminar): no se retoma ni se
  // recrea la sala; se limpia la caché y a la pantalla principal.
  if (localStorage.getItem("cq-done-date") === cubaTodayStrLocal()) {
    clearRoomLocal();
    return false;
  }
  // Si el historial ya tiene el resultado de hoy, la partida se
  // completó: no se retoma la sala aunque siga en el servidor.
  try {
    var hist = JSON.parse(localStorage.getItem("cq-history") || "[]");
    if (hist.some(function (h) { return h.date === cubaTodayStrLocal(); })) {
      try { localStorage.setItem("cq-done-date", cubaTodayStrLocal()); } catch (e) {}
      clearRoomLocal();
      return false;
    }
  } catch (e) {}
  // Lo guardado en caché solo dura hasta el cambio de día:
  // una sala de un día anterior no se retoma al abrir, ni
  // aunque hubiera quedado pendiente. Las salas solo se
  // restauran en su propio día. Se limpia y se empieza en
  // la pantalla principal; el historial no se toca.
  var savedDate = localStorage.getItem("cq-date") || "";
  var todayStr = cubaTodayStrLocal();
  if (savedDate && savedDate < todayStr) {
    clearRoomLocal();
    return false;
  }
  try {
    const r = await api("/api/rooms/" + encodeURIComponent(code) + "/resume", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: playerId })
    });
    await enterRoom(r);
    return true;
  } catch (e) {
    // La sala no está en el servidor (reinicio o sueño del
    // servicio): se reconstruye desde lo guardado en el
    // teléfono antes de darla por perdida.
    // No se restaura sola: lo guardado se conserva para que la
    // persona la restaure a mano escribiendo el código en
    // «Restaurar sala», si quiere.
    var rm = document.getElementById("roomMsg");
    if (rm) {
      rm.textContent = "Tu sala de hoy no está en el servidor (pudo reiniciarse). Toca «Responder cuestionario» en la pestaña Dinámicas para abrirla de nuevo.";
      rm.className = "msg";
    }
    // La sala guardada ya no existe: si hoy tampoco hay tema,
    // la tarjeta de medianoche cubre la página hasta medianoche.
    if (noThemeToday) showMidnightOverlay();
    return false;
  }
}

// Al abrir la página, retomar la sala guardada si todavía existe.
resumeSession();
renderStreak();
checkRecoverStreak();
// Calentar el cifrado en segundo plano: si los scripts no
// llegaron, se recargan ahora y no al tocar «Crear sala».
ensureSodium().catch(function () {});

/* ---------- App instalable (PWA) ----------
 * El service worker permite instalar la página como app en
 * el teléfono; va red primero, así la página siempre es la
 * fresca del servidor. Si el navegador ofrece instalarla,
 * aparece el botón en la pantalla de inicio. */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(function () {});
}
var installPrompt = null;
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  installPrompt = e;
  document.getElementById("installRow").classList.remove("hidden");
});
document.getElementById("installBtn").addEventListener("click", async function () {
  if (!installPrompt) return;
  installPrompt.prompt();
  try { await installPrompt.userChoice; } catch (e) {}
  installPrompt = null;
  document.getElementById("installRow").classList.add("hidden");
});
window.addEventListener("appinstalled", function () {
  document.getElementById("installRow").classList.add("hidden");
});


/* ---------- Cuestionario ---------- */
var heartsSvg = '<svg width="86" height="86" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4c.9-1.3 2.3-2.4 4.3-2.4 3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" opacity=".55" transform="scale(.62) translate(2 6)"/><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4C10.9 6.1 12.3 5 14.3 5c3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.45) translate(14 12)"/></svg>';

/* ---------- Preguntas de LA SALA ----------
 * Fuente única del cuestionario de la partida: el servidor
 * devuelve las preguntas del tema guardado en la sala, así
 * los dos responden el mismo tema aunque el día cambie. */
async function loadRoomQuestions() {
  const r = await api("/api/rooms/" + encodeURIComponent(state.code) + "/questions", { headers: { "x-player-id": state.playerId } });
  state.date = r.date;
  state.themeIndex = r.themeIndex;
  state.themeName = r.themeName;
  state.questions = r.questions;
  saveRoomLocal({ date: r.date, themeIndex: r.themeIndex });
  document.getElementById("themeName").textContent = r.themeName;
  document.getElementById("quizThemeName").textContent = r.themeName;
  updateQuizMenuStatus();
  return r;
}

function startQuiz(retried) {
  loadRoomQuestions().then(function () {
    // Si había un avance guardado de esta sala, se retoma tal cual.
    var draft = loadDraft();
    state.answers = draft || state.questions.map(function () { return 0; });
    buildQuiz();
    if (draft) state.questions.forEach(function (_, qi) { refreshCard(qi); });
    show("quizScreen");
  }).catch(async function (e) {
    // La sala desapareció (reinicio del servicio): se
    // recupera desde el teléfono y se reintenta una vez.
    if (!retried && /no existe o ya caducó|No perteneces/.test(e.message)) {
      var r = await restoreRoom();
      if (r) { startQuiz(true); return; }
    }
    setRoomMsg(e.message);
  });
}

function buildQuiz() {
  var quizEl = document.getElementById("quiz");
  quizEl.innerHTML = "";
  state.questions.forEach(function (item, qi) {
    var card = document.createElement("article");
    card.className = "qcard";
    card.id = "qcard-" + qi;
    var head = document.createElement("div");
    head.className = "qhead";
    head.innerHTML = '<span class="qnum">' + (qi + 1) + '</span><h3></h3><span class="qdone">Listo ✓</span>';
    head.querySelector("h3").textContent = item.q;
    card.appendChild(head);
    var opts = document.createElement("div");
    opts.className = "opts";
    item.o.forEach(function (label, oi) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.setAttribute("aria-pressed", "false");
      b.dataset.q = qi; b.dataset.bit = (1 << oi);
      b.innerHTML = '<span class="box">✓</span><span class="opt-label"></span>';
      b.querySelector(".opt-label").textContent = label;
      b.addEventListener("click", function () { toggleOption(qi, 1 << oi); });
      opts.appendChild(b);
    });
    var dep = document.createElement("button");
    dep.type = "button";
    dep.className = "opt depends";
    dep.setAttribute("aria-pressed", "false");
    dep.dataset.q = qi; dep.dataset.bit = "depends";
    dep.innerHTML = '<span class="box">✓</span><span class="opt-label">Depende</span>';
    dep.addEventListener("click", function () { toggleDepends(qi); });
    opts.appendChild(dep);
    var cus = document.createElement("button");
    cus.type = "button"; cus.className = "opt custom";
    cus.setAttribute("aria-pressed", "false");
    cus.dataset.q = qi; cus.dataset.bit = "custom";
    cus.innerHTML = '<span class="box">✓</span><span class="opt-label">Otra respuesta…</span>';
    cus.addEventListener("click", function () { toggleCustom(qi); });
    opts.appendChild(cus);
    var cusInput = document.createElement("input");
    cusInput.type = "text"; cusInput.maxLength = 80;
    cusInput.className = "text-input hidden"; cusInput.id = "custom-" + qi;
    cusInput.placeholder = "Escribe tu respuesta…";
    cusInput.value = (state.custom && state.custom[qi]) || "";
    cusInput.addEventListener("input", function () {
      state.custom[qi] = cusInput.value;
      if (cusInput.value.trim()) state.answers[qi] = CUSTOM;
      refreshCard(qi); saveDraft();
    });
    card.appendChild(cusInput);
    card.appendChild(opts);
    var hint = document.createElement("p");
    hint.className = "qhint";
    hint.id = "hint-" + qi;
    card.appendChild(hint);
    quizEl.appendChild(card);
  });
  updateProgress();
}

function setHint(qi, text) { document.getElementById("hint-" + qi).textContent = text; }

function refreshCard(qi) {
  var card = document.getElementById("qcard-" + qi);
  var val = state.answers[qi];
  card.querySelectorAll(".opt").forEach(function (b) {
    var on;
    if (b.dataset.bit === "depends") on = (val === DEPENDS);
    else if (b.dataset.bit === "custom") on = (val === CUSTOM);
    else on = (val !== DEPENDS) && ((val & parseInt(b.dataset.bit, 10)) !== 0);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  card.classList.toggle("answered", val !== 0);
  var ci = document.getElementById("custom-" + qi);
  if (ci) ci.classList.toggle("hidden", val !== CUSTOM);
  updateProgress();
}

function toggleOption(qi, bit) {
  var val = state.answers[qi];
  if (val === DEPENDS) val = 0;
  if (val & bit) {
    state.answers[qi] = val & ~bit;
    setHint(qi, "");
  } else {
    var count = 0, v = val;
    while (v) { count += v & 1; v >>= 1; }
    if (count >= 2) {
      setHint(qi, "Máximo 2 respuestas por pregunta. Quita una o elige «Depende».");
      return;
    }
    state.answers[qi] = val | bit;
    setHint(qi, "");
  }
  refreshCard(qi);
  saveDraft();
}

function toggleCustom(qi) {
  if (state.answers[qi] === CUSTOM) { state.answers[qi] = 0; }
  else {
    state.answers[qi] = CUSTOM;
    setTimeout(function () { var i = document.getElementById("custom-" + qi); if (i) i.focus(); }, 50);
  }
  setHint(qi, ""); refreshCard(qi); saveDraft();
}
function toggleDepends(qi) {
  state.answers[qi] = (state.answers[qi] === DEPENDS) ? 0 : DEPENDS;
  setHint(qi, "");
  refreshCard(qi);
  saveDraft();
}

function answeredCount() {
  return state.answers.filter(function (a, i) {
    return a !== 0 && (a !== CUSTOM || String((state.custom || [])[i] || "").trim());
  }).length;
}

var finishBtn = document.getElementById("finishBtn");
var finishNote = document.getElementById("finishNote");
function updateProgress() {
  var n = answeredCount();
  document.getElementById("progressCount").textContent = n + " de 10";
  document.getElementById("progressBar").style.width = (n * 10) + "%";
  finishBtn.disabled = n !== 10;
  finishNote.textContent = n === 10
    ? "Ya puedes enviar tus respuestas."
    : "Te falta" + (10 - n === 1 ? "" : "n") + " " + (10 - n) + " pregunta" + (10 - n === 1 ? "" : "s") + " por responder.";
}

document.getElementById("finishBtn").addEventListener("click", async function () {
  var sendMsg = document.getElementById("sendMsg");
  sendMsg.textContent = "Enviando tus respuestas…";
  sendMsg.className = "msg";
  try {
    // Las respuestas se cifran en el teléfono antes de enviarse.
    const packed = encryptAnswers(state.answers);
    // Se guardan cifradas en el teléfono: si el servicio se
    // reinicia, la sala se recupera con ellas tal cual.
    try {
      localStorage.setItem("cq-my-answers", packed);
      localStorage.setItem("cq-submitted", "1");
    } catch (e2) {}
    try {
      await api("/api/rooms/" + encodeURIComponent(state.code) + "/answers", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: state.playerId, themeIndex: state.themeIndex, answers: packed })
      });
    } catch (e) {
      // La sala desapareció (reinicio del servicio): se
      // reconstruye desde el teléfono, con las respuestas.
      if (!/no existe o ya caducó|No perteneces/.test(e.message)) throw e;
      var r = await restoreRoom();
      if (!r) throw e;
    }
    sendMsg.textContent = "";
    clearDraft(); // ya enviadas: el avance guardado sobra
    show("waitScreen");
    startPolling();
  } catch (e) {
    sendMsg.textContent = e.message;
    sendMsg.className = "msg err";
  }
});

/* ---------- Espera y comparativa automática ---------- */
function startPolling() {
  stopPolling();
  pollOnce();
  state.pollTimer = setInterval(pollOnce, 5000);
}
function stopPolling() {
  if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; }
}

async function finishWait() {
  stopPolling();
  justFinished = true;
  notifyPartnerDone();
  try { await loadComparisonAndRender(); }
  catch (e) {
    var waitMsg = document.getElementById("waitMsg");
    waitMsg.textContent = e.message;
    waitMsg.className = "msg err";
    show("waitScreen");
    startPolling();
  }
}
async function pollOnce() {
  var waitMsg = document.getElementById("waitMsg");
  try {
    // Se consulta con resume: dice si sigo en la sala y si ya
    // respondí, sin contar como intento fallido.
    const st = await api("/api/rooms/" + encodeURIComponent(state.code) + "/resume", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: state.playerId })
    });
    if (!st.done && localStorage.getItem("cq-submitted")) {
      // El servicio se reinició y mis respuestas se perdieron
      // del servidor: me re-registro y las reenvío desde lo
      // guardado en el teléfono.
      var r0 = await restoreRoom();
      if (r0) {
        renderWait({ players: r0.players });
        if (r0.bothDone) await finishWait();
        return;
      }
    }
    renderWait({ players: st.players });
    if (st.bothDone) await finishWait();
  } catch (e) {
    if (/no existe o ya caducó|Ya no estás/.test(e.message)) {
      // La sala desapareció (reinicio o sueño del servicio):
      // se reconstruye desde el teléfono y se sigue esperando.
      var r = await restoreRoom();
      if (r) {
        renderWait({ players: r.players });
        waitMsg.textContent = "Se recuperó tu sala; tus respuestas siguen guardadas.";
        waitMsg.className = "msg ok";
        if (r.bothDone) await finishWait();
        return;
      }
      waitMsg.textContent = "La sala se está reconstruyendo tras un reinicio del servidor; espera unos segundos…";
      waitMsg.className = "msg";
      return; // se sigue sondeando: al volver la sala, se recupera sola
    }
    waitMsg.textContent = e.message;
    waitMsg.className = "msg err";
  }
}

function renderWait(st) {
  var list = document.getElementById("waitList");
  list.innerHTML = "";
  st.players.forEach(function (p, i) {
    var displayName = decryptName(p.nameCipher, i === 0 ? (state.myName || "Tú") : "Tu pareja");
    var row = document.createElement("div");
    row.className = "wait-row";
    var av = document.createElement("span");
    av.className = "avatar " + (i === 0 ? "me" : "partner");
    av.textContent = displayName.slice(0, 1).toUpperCase();
    var mid = document.createElement("div");
    var nm = document.createElement("div"); nm.className = "w-name"; nm.textContent = displayName;
    var stt = document.createElement("div");
    stt.className = "w-state" + (p.done ? " done" : "");
    stt.textContent = p.done ? "Ya respondió ✓" : "Todavía respondiendo…";
    mid.appendChild(nm); mid.appendChild(stt);
    row.appendChild(av); row.appendChild(mid);
    list.appendChild(row);
  });
  if (st.players.length < 2) {
    var row = document.createElement("div");
    row.className = "wait-row";
    var av = document.createElement("span");
    av.className = "avatar partner"; av.textContent = "?";
    var mid = document.createElement("div");
    var nm = document.createElement("div"); nm.className = "w-name"; nm.textContent = "Tu pareja";
    var stt = document.createElement("div"); stt.className = "w-state";
    stt.textContent = "Aún no entró. Cuando tu pareja toque «Responder cuestionario», aparecerá aquí.";
    mid.appendChild(nm); mid.appendChild(stt);
    row.appendChild(av); row.appendChild(mid);
    list.appendChild(row);
  }
}

function renderResults(cmp) {
  stopPolling(); // el resultado se queda en pantalla; nada lo quita solo
  var resultsEl = document.getElementById("results");
  resultsEl.innerHTML = "";
  // Aviso visible solo si la comparativa acaba de aparecer.
  document.getElementById("finishBanner").classList.toggle("hidden", !justFinished);
  justFinished = false;
  // Racha e historial: se guarda en este teléfono.
  recordResult(cmp);
  // Compartir la puntuación, sin revelar las respuestas.
  lastCmp = cmp;
  var shareMsg = "Hoy sacamos " + cmp.score + " de 10 en «" + cmp.themeName + "» en nuestro cuestionario en pareja.";
  document.getElementById("shareScoreBtn").href = "https://wa.me/?text=" + encodeURIComponent(shareMsg);
  // Pregunta destacada del día, arriba del todo.
  var feat = pickFeatured(cmp.results);
  var fc = document.createElement("article");
  fc.className = "featured-card";
  var fl = document.createElement("div"); fl.className = "featured-label"; fl.textContent = feat.label;
  var fq = document.createElement("div"); fq.className = "featured-q"; fq.textContent = feat.r.q;
  var fa = document.createElement("div"); fa.className = "featured-a";
  fa.textContent = feat.r.kind === "perfect"
    ? feat.r.mine.join(" · ")
    : "Tú: " + feat.r.mine.join(" · ") + "  ·  " + cmp.partner + ": " + feat.r.theirs.join(" · ");
  var fm = document.createElement("p"); fm.className = "featured-msg"; fm.textContent = feat.msg;
  fc.appendChild(fl); fc.appendChild(fq); fc.appendChild(fa); fc.appendChild(fm);
  resultsEl.appendChild(fc);
  cmp.results.forEach(function (r) {
    var card = document.createElement("article");
    card.className = "rcard";
    var head = document.createElement("div");
    head.className = "qhead";
    head.innerHTML = '<span class="qnum">' + r.n + '</span><h3></h3>';
    head.querySelector("h3").textContent = r.q;
    card.appendChild(head);
    if (r.kind === "perfect") {
      var pc = document.createElement("div");
      pc.className = "perfect-card";
      pc.innerHTML = '<div class="pc-label"><span>Coincidencia perfecta</span><span class="avatars"><span class="avatar me">Tú</span><span class="avatar partner">♥</span></span></div><div class="pc-answer"></div>' + heartsSvg;
      pc.querySelector(".pc-answer").textContent = r.mine.join(" · ");
      card.appendChild(pc);
    } else {
      [[("Tu respuesta"), r.mine, "me", "Tú"], [("La respuesta de " + cmp.partner), r.theirs, "partner", "♥"]].forEach(function (row) {
        var div = document.createElement("div");
        div.className = "ans-row";
        var left = document.createElement("div");
        var lab = document.createElement("div"); lab.className = "a-label"; lab.textContent = row[0];
        var txt = document.createElement("div"); txt.className = "a-text"; txt.textContent = row[1].join(" · ");
        left.appendChild(lab); left.appendChild(txt);
        var av = document.createElement("span"); av.className = "avatar " + row[2]; av.textContent = row[3];
        div.appendChild(left); div.appendChild(av);
        card.appendChild(div);
      });
      if (r.kind === "partial") {
        var badge = document.createElement("span");
        badge.className = "partial-badge";
        badge.textContent = "Coincidencia parcial";
        card.appendChild(badge);
        var note = document.createElement("p");
        note.className = "shared-note";
        note.textContent = "Coinciden en: " + r.shared.join(" · ");
        card.appendChild(note);
      }
    }
    resultsEl.appendChild(card);
  });
  document.getElementById("scoreNum").textContent = cmp.score;
  document.getElementById("tagPerfect").textContent = cmp.perfect + (cmp.perfect === 1 ? " perfecta" : " perfectas");
  document.getElementById("tagPartial").textContent = cmp.partial + (cmp.partial === 1 ? " parcial" : " parciales");
  document.getElementById("tagNone").textContent = cmp.none + " sin coincidencia";
  var st = document.getElementById("scoreText");
  if (cmp.score >= 8) st.textContent = "coincidencias en total. Están en la misma sintonía.";
  else if (cmp.score >= 5) st.textContent = "coincidencias en total. Se conocen muy bien.";
  else if (cmp.score >= 3) st.textContent = "coincidencias en total. Y las diferencias también cuentan.";
  else st.textContent = "coincidencias en total. Hoy tocó descubrirse de nuevo.";
  show("resultsSection");
}

/* ---------- Fase 3: avance, aviso, racha, compartir, destacada ----------
 * Todo vive en el teléfono (localStorage), sin cuentas ni
 * servidor: el avance mientras se responde, la racha y el
 * historial de resultados. El servidor sigue sin guardar nada
 * después de que la sala termina. */
var justFinished = false;
var lastCmp = null;

/* Imagen de resultados: tema, total y desglose, sin revelar
   respuestas. Se dibuja en un canvas en el teléfono. */
function scoreImageBlob(cb) {
  var cmp = lastCmp;
  if (!cmp) return;
  var c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  drawScoreImage(c.getContext("2d"), cmp);
  c.toBlob(cb, "image/png");
}
var scoreLogo = new Image();
scoreLogo.src = "icon-512.png";
function drawScoreImage(x, cmp) {
  x.fillStyle = "#120e1f"; x.fillRect(0, 0, 1080, 1350);
  x.textAlign = "center";
  // Logo propio de la app, fundido con el fondo.
  if (scoreLogo.complete && scoreLogo.naturalWidth) {
    x.drawImage(scoreLogo, 390, 40, 300, 300);
  }
  x.fillStyle = "#f3effc";
  x.font = "800 64px 'Baloo 2', sans-serif";
  x.fillText("Cuestionario en pareja", 540, 360);
  x.fillStyle = "#b6aad6";
  x.font = "600 48px 'Nunito', sans-serif";
  x.fillText("«" + cmp.themeName + "»", 540, 450);
  x.fillStyle = "#f3effc";
  x.font = "800 220px 'Baloo 2', sans-serif";
  x.fillText(cmp.score + " de 10", 540, 730);
  x.font = "700 52px 'Nunito', sans-serif";
  x.fillStyle = "#7be0b8";
  x.fillText(cmp.perfect + (cmp.perfect === 1 ? " perfecta" : " perfectas"), 540, 860);
  x.fillStyle = "#ffc46b";
  x.fillText(cmp.partial + (cmp.partial === 1 ? " parcial" : " parciales"), 540, 950);
  x.fillStyle = "#ff8f8f";
  x.fillText(cmp.none + " sin coincidencia", 540, 1040);
  x.fillStyle = "#8d81b3";
  x.font = "600 40px 'Nunito', sans-serif";
  var season = chosenSeason();
        x.fillText(season ? SEASON_TEXT[season] : "Un cuestionario nuevo cada día", 540, 1220);
}
function scoreImageDataUrl() {
  var cmp = lastCmp;
  if (!cmp) return null;
  var c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  drawScoreImage(c.getContext("2d"), cmp);
  return c.toDataURL("image/png");
}
function scoreDataJson() {
  var cmp = lastCmp;
  if (!cmp) return null;
  return JSON.stringify({
    themeName: cmp.themeName, score: cmp.score,
    perfect: cmp.perfect, partial: cmp.partial, none: cmp.none
  });
}
document.getElementById("shareImageBtn").addEventListener("click", function () {
  if (window.EnPareja && window.EnPareja.shareScoreImage) {
    var json = scoreDataJson();
    if (json) window.EnPareja.shareScoreImage(json);
    return;
  }
  if (window.EnPareja && window.EnPareja.shareImage) {
    var url = scoreImageDataUrl();
    if (url) window.EnPareja.shareImage(url);
    return;
  }
  scoreImageBlob(function (blob) {
    if (!blob) return;
    var file = new File([blob], "resultados-en-pareja.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: "Cuestionario en pareja" }).catch(function () {});
    } else {
      downloadBlob(blob);
    }
  });
});
document.getElementById("saveImageBtn").addEventListener("click", function () {
  if (window.EnPareja && window.EnPareja.saveScoreImage) {
    var json = scoreDataJson();
    if (json) window.EnPareja.saveScoreImage(json);
    return;
  }
  if (window.EnPareja && window.EnPareja.saveImage) {
    var url = scoreImageDataUrl();
    if (url) window.EnPareja.saveImage(url);
    return;
  }
  scoreImageBlob(function (blob) { if (blob) downloadBlob(blob); });
});
function downloadBlob(blob) {
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "resultados-en-pareja.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
}

// Avance: las respuestas marcadas se guardan pregunta a
// pregunta; si se cierra la pestaña, al volver están ahí.
function saveDraft() {
  try {
    localStorage.setItem("cq-draft", JSON.stringify({
      code: state.code, date: state.date, answers: state.answers, custom: state.custom
    }));
  } catch (e) {}
}
function loadDraft() {
  try {
    var d = JSON.parse(localStorage.getItem("cq-draft") || "null");
    if (d && d.code === state.code && d.date === state.date &&
        Array.isArray(d.answers) && d.answers.length === 10 &&
        d.answers.every(function (v) { return Number.isInteger(v) && v >= 0 && v <= 32; })) {
      state.custom = Array.isArray(d.custom) ? d.custom : [];
      return d.answers;
    }
  } catch (e) {}
  return null;
}
function clearDraft() { try { localStorage.removeItem("cq-draft"); } catch (e) {} }

// Aviso cuando la pareja termina: vibración y un sonido suave.
function notifyPartnerDone() {
  try { if (navigator.vibrate) navigator.vibrate([140, 70, 140]); } catch (e) {}
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    if (ctx.state === "suspended") ctx.resume();
    [880, 1174.66].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      var t0 = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + 0.4);
    });
  } catch (e) {}
}

// Racha e historial propio, guardados en cada teléfono.
function loadHistory() {
  try {
    var h = JSON.parse(localStorage.getItem("cq-history") || "[]");
    return Array.isArray(h) ? h : [];
  } catch (e) { return []; }
}
function recordResult(cmp) {
  try {
    var h = loadHistory().filter(function (e) { return e.date !== cmp.date; });
    var entry = { date: cmp.date, theme: cmp.themeName, score: cmp.score };
    if (cmp.results) entry.answers = cmp.results.map(function (r) {
      return { q: r.q, mine: r.mine, theirs: r.theirs, kind: r.kind };
    });
    if (cmp.partner) entry.partner = cmp.partner;
    h.push(entry);
    h.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (h.length > 60) h = h.slice(h.length - 60);
    localStorage.setItem("cq-history", JSON.stringify(h));
  } catch (e) {}
}
function dateStrOf(d) {
  return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}
function computeStreak(dates, todayStr) {
  // Solo fechas válidas hasta hoy, sin duplicados; aritmética
  // en UTC para que el cambio de hora local no repita un día.
  var set = {};
  dates.forEach(function (d) {
    if (/^\d{8}$/.test(d) && d <= todayStr) set[d] = true;
  });
  function key(ms) {
    var d = new Date(ms);
    return "" + d.getUTCFullYear() +
      String(d.getUTCMonth() + 1).padStart(2, "0") +
      String(d.getUTCDate()).padStart(2, "0");
  }
  var cursor = Date.UTC(
    parseInt(todayStr.slice(0, 4), 10),
    parseInt(todayStr.slice(4, 6), 10) - 1,
    parseInt(todayStr.slice(6, 8), 10));
  if (!set[key(cursor)]) cursor -= 86400000;
  var streak = 0;
  while (set[key(cursor)]) {
    streak++;
    cursor -= 86400000;
  }
  return streak;
}
/* Racha viva estilo Aural (debug143z), adaptada al
   cuestionario: odómetro que cuenta al asomarse la tarjeta,
   semana marcada según el historial local. Todo sale de cq-history en este teléfono
   y del día de Cuba del servidor; nada nuevo viaja. */
var streakOdometerArmed = null;
function armStreakOdometer(panel, target) {
  var el = document.getElementById("streakCount");
  if (!el) return;
  var reduced = false;
  try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function run() {
    if (reduced || target <= 0) { el.textContent = String(target); return; }
    var start = null, dur = 900;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }
  if (streakOdometerArmed) { streakOdometerArmed.disconnect(); streakOdometerArmed = null; }
  if (!("IntersectionObserver" in window)) { run(); return; }
  streakOdometerArmed = new IntersectionObserver(function (entries) {
    if (entries.some(function (en) { return en.isIntersecting; })) {
      streakOdometerArmed.disconnect(); streakOdometerArmed = null;
      run();
    }
  }, { threshold: 0.35 });
  streakOdometerArmed.observe(panel);
}
function renderStreakWeek(h, todayStr) {
  var weekEl = document.getElementById("streakWeek");
  if (!weekEl) return;
  var byDate = {};
  h.forEach(function (e) { byDate[e.date] = e; });
  var today = new Date(parseInt(todayStr.slice(0, 4), 10),
    parseInt(todayStr.slice(4, 6), 10) - 1, parseInt(todayStr.slice(6, 8), 10));
  var monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  var names = ["L", "M", "X", "J", "V", "S", "D"];
  var full = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
  weekEl.innerHTML = "";
  for (var i = 0; i < 7; i++) {
    var d = new Date(monday); d.setDate(monday.getDate() + i);
    var ds = dateStrOf(d);
    var entry = byDate[ds];
    var isToday = ds === todayStr;
    var future = ds > todayStr;
    var cell = document.createElement("div");
    cell.className = "streak-day" + (entry ? " done" : "") + (isToday ? " today" : "") + (future ? " future" : "");
    cell.title = full[i] + (entry ? ": jugado, " + entry.score + " de 10" : future ? ": aún no llega" : ": sin jugar");
    cell.innerHTML = "<span class='streak-day-name'>" + names[i] + "</span>" +
      "<span class='streak-day-dot'>" + (entry ? "✓" : d.getDate()) + "</span>";
    weekEl.appendChild(cell);
  }
}
function renderStreak() {
  var panel = document.getElementById("streakPanel");
  var h = loadHistory();
  if (!h.length) { panel.classList.add("hidden"); return; }
  var todayStr = cubaTodayStrLocal();
  var streak = computeStreak(h.map(function (e) { return e.date; }), todayStr);
  var line = document.getElementById("streakLine");
  if (streak >= 2) line.textContent = "seguidos jugando en pareja";
  else if (streak === 1) line.textContent = "de racha. ¡A por el siguiente!";
  else line.textContent = "Su historial en este teléfono";
  var unit = document.getElementById("streakUnit");
  if (unit) unit.textContent = streak === 1 ? "día" : "días";
  renderStreakWeek(h, todayStr);
  armStreakOdometer(panel, streak);
  var list = document.getElementById("historyList");
  list.innerHTML = "";
  h.slice(-5).reverse().forEach(function (e) {
    var row = document.createElement("div");
    row.className = "hist-row";
    var left = document.createElement("div");
    var th = document.createElement("div"); th.className = "h-theme"; th.textContent = e.theme;
    var dt = document.createElement("div"); dt.className = "h-date";
    dt.textContent = parseInt(e.date.slice(6, 8), 10) + " de " + MESES[parseInt(e.date.slice(4, 6), 10) - 1];
    left.appendChild(th); left.appendChild(dt);
    var sc = document.createElement("div"); sc.className = "h-score"; sc.textContent = e.score + " de 10";
    row.appendChild(left); row.appendChild(sc);
    if (e.answers && e.answers.length) {
      row.style.cursor = "pointer";
      row.title = "Ver respuestas";
      row.addEventListener("click", function () { showHistoryAnswers(e); });
    }
    list.appendChild(row);
  });
  panel.classList.remove("hidden");
}

/* Borrar el historial de este teléfono (racha y resultados).
 * Dos toques para confirmar, sin diálogos del navegador:
 * funciona igual en la web y dentro de la app. Solo borra
 * lo de este teléfono; el de la pareja queda intacto. */
var clearHistoryArmed = false;
var clearHistoryTimer = null;
document.getElementById("clearHistoryBtn").addEventListener("click", function () {
  var btn = document.getElementById("clearHistoryBtn");
  if (!clearHistoryArmed) {
    clearHistoryArmed = true;
    btn.textContent = "¿Seguro? Toca de nuevo para borrar";
    clearTimeout(clearHistoryTimer);
    clearHistoryTimer = setTimeout(function () {
      clearHistoryArmed = false;
      btn.textContent = "Borrar historial";
    }, 4000);
    return;
  }
  clearTimeout(clearHistoryTimer);
  clearHistoryArmed = false;
  btn.textContent = "Borrar historial";
  try { localStorage.removeItem("cq-history"); } catch (e) {}
  renderStreak(); // sin historial, el panel desaparece
});

// Pregunta destacada: la primera perfecta; si no hay, la
// primera parcial; si no, la primera, para conversar.
function pickFeatured(results) {
  var i;
  for (i = 0; i < results.length; i++) if (results[i].kind === "perfect") return { r: results[i], label: "Pregunta destacada · Coincidencia perfecta", msg: "En esto piensan igual. Que no se les olvide." };
  for (i = 0; i < results.length; i++) if (results[i].kind === "partial") return { r: results[i], label: "Pregunta destacada · Casi coinciden", msg: "Estuvieron a un paso de coincidir del todo." };
  return { r: results[0], label: "Pregunta destacada · Para conversar", msg: "Hoy se descubrieron algo nuevo el uno del otro." };
}

/* ---------- Terminar: solo al pulsar el botón se sale del resultado ---------- */
document.getElementById("doneBtn").addEventListener("click", function () {
  stopPolling();
  // Avisar al servidor: cuando los dos pulsan Terminar, la sala
  // se cierra y no se puede recrear desde la caché. Si falla,
  // igual se sale y la marca local impide recrearla.
  if (state.code && state.playerId) {
    fetch("/api/rooms/" + encodeURIComponent(state.code) + "/finish", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: state.playerId })
    }).catch(function () {});
  }
  try { localStorage.setItem("cq-done-date", state.date || cubaTodayStrLocal()); } catch (e) {}
  clearRoomLocal();
  state.code = null; state.playerId = null; state.answers = [];
  document.getElementById("results").innerHTML = "";
  document.getElementById("quiz").innerHTML = "";
  document.getElementById("waitList").innerHTML = "";
  document.getElementById("roomMsg").textContent = "";
  renderStreak();
  show("roomScreen");
});

/* ---------- Recuperar el día en la racha ----------
 * Si hoy se completó (marca de Terminar) pero el resultado no
 * quedó en el historial de este teléfono —por ejemplo, la
 * comparativa nunca se mostró aquí—, se ofrece añadirlo a mano. */
function checkRecoverStreak() {
  var panel = document.getElementById("recoverStreakPanel");
  if (!panel) return;
  var today = cubaTodayStrLocal();
  var done = localStorage.getItem("cq-done-date") === today
    || (localStorage.getItem("cq-date") === today
        && !!localStorage.getItem("cq-submitted"));
  var has = loadHistory().some(function (e) { return e.date === today; });
  panel.classList.toggle("hidden", !(done && !has));
}
document.getElementById("recoverStreakBtn").addEventListener("click", function () {
  var msg = document.getElementById("recoverStreakMsg");
  var score = parseInt(document.getElementById("recoverScoreInput").value, 10);
  if (!(score >= 0 && score <= 10)) {
    msg.textContent = "Escribe una puntuación entre 0 y 10.";
    msg.className = "msg err";
    return;
  }
  recordResult({ date: cubaTodayStrLocal(), themeName: state.themeName || "Cuestionario de hoy", score: score });
  renderStreak();
  checkRecoverStreak();
});

/* ---------- Vinculación de dispositivos (debug 1.4) ----------
 * Intercambio X25519 efímero: el servidor solo releva claves
 * públicas; el secreto compartido se deriva en cada teléfono y
 * nunca viaja. Se guarda cifrado en reposo con una clave local
 * del dispositivo (secretbox). Limitación honesta: en WebView/
 * localStorage esa clave local vive en el mismo almacenamiento,
 * así que el cifrado en reposo protege ante una copia suelta del
 * secreto, no ante quien tenga acceso completo a los datos de la
 * app; la protección fuerte requeriría Android Keystore nativo.
 * El secreto solo se descifra en memoria al usarlo. */
var LINK_CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function b64(bytes) { return sodium.to_base64(bytes, sodium.base64_variants.ORIGINAL); }
function unb64(text) { return sodium.from_base64(text, sodium.base64_variants.ORIGINAL); }
function linkDeviceKey() {
  var k = localStorage.getItem("cq-link-device-key");
  if (!k) {
    k = b64(sodium.randombytes_buf(32));
    localStorage.setItem("cq-link-device-key", k);
  }
  return unb64(k);
}
function storeLinkSecret(secret) {
  var nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  var ct = sodium.crypto_secretbox_easy(secret, nonce, linkDeviceKey());
  var packed = new Uint8Array(nonce.length + ct.length);
  packed.set(nonce, 0); packed.set(ct, nonce.length);
  localStorage.setItem("cq-link-secret", b64(packed));
  if (!localStorage.getItem("cq-link-device-id")) {
    localStorage.setItem("cq-link-device-id", b64(sodium.randombytes_buf(16)));
  }
}
function loadLinkSecret() {
  var packedB64 = localStorage.getItem("cq-link-secret");
  if (!packedB64) return null;
  try {
    var packed = unb64(packedB64);
    var nonce = packed.slice(0, sodium.crypto_secretbox_NONCEBYTES);
    var ct = packed.slice(sodium.crypto_secretbox_NONCEBYTES);
    return sodium.crypto_secretbox_open_easy(ct, nonce, linkDeviceKey());
  } catch (e) { return null; }
}
function deriveLinkSecret(myPrivateKey, partnerPublicKeyB64) {
  var shared = sodium.crypto_scalarmult(myPrivateKey, unb64(partnerPublicKeyB64));
  return sodium.crypto_generichash(32, shared, null);
}
function linkHash(secret, label) {
  return sodium.crypto_generichash(32, sodium.from_string(label), secret);
}
function dailyRoomData(secret) {
  var date = cubaTodayStrLocal();
  var codeBytes = linkHash(secret, "en-pareja-sala-" + date);
  var code = "";
  for (var i = 0; code.length < 8 && i < codeBytes.length; i++) {
    if (codeBytes[i] < 248) code += LINK_CODE_CHARS[codeBytes[i] % 62];
  }
  var salt = b64(linkHash(secret, "en-pareja-sal-" + date).slice(0, 16));
  var deviceId = localStorage.getItem("cq-link-device-id") || "";
  var playerId = b64(linkHash(secret, "en-pareja-jugador-" + date + "-" + deviceId).slice(0, 18))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return { code: code, salt: salt, playerId: playerId, date: date };
}
function doneTodayLocal() {
  var today = cubaTodayStrLocal();
  if (localStorage.getItem("cq-done-date") === today) return true;
  return loadHistory().some(function (e) { return e.date === today; });
}
function refreshLinkUI() {
  var linked = !!localStorage.getItem("cq-link-secret");
  // Sin vincular, «Vincular dispositivos» es lo primero de Inicio.
  // Vinculado: solo con quién está vinculado y desvincular, bajo la racha.
  var linkActions = document.getElementById("linkActionsRow");
  if (linkActions) linkActions.classList.toggle("hidden", linked);
  var playBtn = document.getElementById("playBtn");
  var playNote = document.getElementById("playNote");
  document.getElementById("unlinkRow").classList.toggle("hidden", !linked);
  document.getElementById("linkStatus").textContent = linked
    ? "Vinculado con tu pareja."
    : "Vincula este teléfono con el de tu pareja una sola vez y la sala de cada día se abrirá sola, sin teclear códigos.";
  if (!linked) {
    playBtn.disabled = true;
    playNote.textContent = "Vincula los dispositivos en Configuración para poder responder el cuestionario.";
    setQuizStatus("Sin vincular");
  } else if (doneTodayLocal()) {
    playBtn.disabled = true;
    playNote.textContent = "Ya respondieron el cuestionario de hoy.";
    setQuizStatus("Completado hoy");
  } else {
    playBtn.disabled = false;
    playNote.textContent = "";
    setQuizStatus("Pendiente de responder");
  }
  var pc = document.getElementById("playCountdown");
  if (pc) pc.classList.toggle("hidden", !(linked && doneTodayLocal()));
  renderStreak();
}
function setLinkMsg(text, ok) {
  var m = document.getElementById("linkMsg");
  m.textContent = text;
  m.className = "msg " + (ok ? "ok" : "err");
}
var linkPollTimer = null;
document.getElementById("linkCreateBtn").addEventListener("click", async function () {
  try {
    await ensureSodium();
    var sk = sodium.randombytes_buf(32);
    var pk = sodium.crypto_scalarmult_base(sk);
    var r = await api("/api/link", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicKey: b64(pk) })
    });
    document.getElementById("linkCode").textContent = r.code;
    document.getElementById("linkCodeBox").classList.remove("hidden");
    document.getElementById("linkWaBtn").href =
      "https://wa.me/?text=" + encodeURIComponent(
        "Vincula tu teléfono con el mío en En pareja: abre la app, toca «Ingresar código» y escribe " + r.code + " (caduca en 10 minutos).");
    setLinkMsg("Dile este código a tu pareja; caduca en 10 minutos.", true);
    var deadline = Date.now() + 10 * 60 * 1000;
    var createBtn = document.getElementById("linkCreateBtn");
    createBtn.disabled = true;
    var tickBtn = function () {
      var left = Math.max(0, deadline - Date.now());
      var mm = String(Math.floor(left / 60000)).padStart(2, "0");
      var ss = String(Math.floor(left % 60000 / 1000)).padStart(2, "0");
      createBtn.textContent = "Crear código (" + mm + ":" + ss + ")";
    };
    tickBtn();
    var btnTimer = setInterval(tickBtn, 1000);
    clearInterval(linkPollTimer);
    linkPollTimer = setInterval(async function () {
      if (Date.now() > deadline) {
        clearInterval(linkPollTimer);
        clearInterval(btnTimer);
        createBtn.disabled = false;
        createBtn.textContent = "Crear código";
        document.getElementById("linkCodeBox").classList.add("hidden");
        setLinkMsg("El código caducó. Genera uno nuevo cuando tu pareja esté lista.");
        return;
      }
      try {
        var st = await api("/api/link/" + encodeURIComponent(r.code) + "/status", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorToken: r.creatorToken })
        });
        if (st.linked) {
          clearInterval(linkPollTimer);
          clearInterval(btnTimer);
          createBtn.disabled = false;
          createBtn.textContent = "Crear código";
          storeLinkSecret(deriveLinkSecret(sk, st.partnerPublicKey));
          document.getElementById("linkCodeBox").classList.add("hidden");
          setLinkMsg("¡Dispositivos vinculados!", true);
          refreshLinkUI();
        }
      } catch (e) { /* caducado o red: se sigue hasta el plazo */ }
    }, 3000);
  } catch (e) { setLinkMsg(e.message); }
});
document.getElementById("linkRedeemToggleBtn").addEventListener("click", function () {
  document.getElementById("linkRedeemBox").classList.toggle("hidden");
});
document.getElementById("linkRedeemBtn").addEventListener("click", async function () {
  var code = document.getElementById("linkCodeInput").value.trim();
  if (code.length !== 8) { setLinkMsg("El código tiene 8 caracteres."); return; }
  try {
    await ensureSodium();
    var sk = sodium.randombytes_buf(32);
    var pk = sodium.crypto_scalarmult_base(sk);
    var r = await api("/api/link/" + encodeURIComponent(code) + "/redeem", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicKey: b64(pk) })
    });
    storeLinkSecret(deriveLinkSecret(sk, r.partnerPublicKey));
    setLinkMsg("¡Dispositivos vinculados!", true);
    refreshLinkUI();
  } catch (e) { setLinkMsg(e.message); }
});
document.getElementById("unlinkBtn").addEventListener("click", function () {
  ["cq-link-secret", "cq-link-device-key", "cq-link-device-id"].forEach(function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  });
  setLinkMsg("Este teléfono quedó desvinculado.", true);
  refreshLinkUI();
});
document.getElementById("playBtn").addEventListener("click", async function () {
  var name = document.getElementById("nameInput").value.trim()
    || localStorage.getItem("cq-name") || "";
  if (!name) { goToName(setRoomMsg); return; }
  if (doneTodayLocal()) { refreshLinkUI(); return; }
  try {
    await ensureSodium();
    var secret = loadLinkSecret();
    if (!secret) { setRoomMsg("No se pudo leer el vínculo. Vuelve a vincular los dispositivos en Inicio."); return; }
    var daily = dailyRoomData(secret);
    secret = null; // descifrado solo al usarlo
    var r = await api("/api/rooms/auto", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: daily.code, salt: daily.salt, playerId: daily.playerId })
    });
    state.code = r.code; state.playerId = r.playerId; state.myName = name;
    await ensureRoomKey(r.code, r.salt);
    var nameCipher = r.nameCipher || await sendNameCipher(r.code, r.playerId, name);
    saveRoomLocal({ code: r.code, playerId: r.playerId, name: name, nameCipher: nameCipher,
                    salt: r.salt, date: r.date, themeIndex: r.themeIndex });
    await enterRoom(Object.assign({}, r, { nameCipher: nameCipher }));
  } catch (e) { setRoomMsg(e.message); refreshLinkUI(); }
});
refreshLinkUI();

/* ---------- Notificación: nuevo cuestionario disponible ----------
 * En la app debug, puente nativo: notificación local programada
 * a medianoche de Cuba, aunque la app esté cerrada. En navegador/
 * PWA: Notification API + service worker, programada mientras la
 * página o la PWA sigan vivas; no hay servidor push. El permiso
 * solo se pide desde Configuración, sin acosar. */
var notifyTimer = null;
function notifyQuestionAvailable() {
  if (!localStorage.getItem("cq-link-secret") || doneTodayLocal()) return;
  var title = "Nuevo cuestionario disponible";
  var opts = { body: "Ya pueden responder el cuestionario de hoy en pareja.",
               icon: "icon-192.png", tag: "cuestionario-diario" };
  if (window.EnPareja && EnPareja.scheduleDailyNotification) return; // lo hace la app
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready.then(function (reg) {
      reg.showNotification(title, opts);
    }).catch(function () { try { new Notification(title, opts); } catch (e) {} });
  } else {
    try { new Notification(title, opts); } catch (e) {}
  }
}
function scheduleWebNotification() {
  clearTimeout(notifyTimer);
  if (window.EnPareja && EnPareja.scheduleDailyNotification) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  notifyTimer = setTimeout(function () {
    notifyQuestionAvailable();
    scheduleWebNotification();
  }, Math.min(msToNextCubaMidnight() + 1000, 2147483647));
}
function setNotifyMsg(text, ok) {
  var m = document.getElementById("notifyMsg");
  if (m) { m.textContent = text; m.className = "msg " + (ok ? "ok" : "err"); }
}
var notifySwitch = document.getElementById("notifySwitch");
function refreshNotifySwitch() {
  if (notifySwitch) notifySwitch.checked = localStorage.getItem("cq-notify") === "1";
}
refreshNotifySwitch();
notifySwitch.addEventListener("change", async function () {
  if (!notifySwitch.checked) {
    try { localStorage.removeItem("cq-notify"); } catch (e) {}
    clearTimeout(notifyTimer);
    if (window.EnPareja && EnPareja.cancelDailyNotification) EnPareja.cancelDailyNotification();
    setNotifyMsg("Notificaciones desactivadas.", true);
    return;
  }
  if (window.EnPareja && EnPareja.scheduleDailyNotification) {
    EnPareja.scheduleDailyNotification();
    try { localStorage.setItem("cq-notify", "1"); } catch (e) {}
    setNotifyMsg("Notificaciones activadas: la app avisará a medianoche cuando el nuevo cuestionario esté disponible.", true);
    return;
  }
  if (!("Notification" in window)) {
    notifySwitch.checked = false;
    setNotifyMsg("Este navegador no soporta notificaciones. En la app sí se puede activar.");
    return;
  }
  var perm = Notification.permission;
  if (perm === "default") perm = await Notification.requestPermission();
  if (perm === "granted") {
    try { localStorage.setItem("cq-notify", "1"); } catch (e) {}
    scheduleWebNotification();
    setNotifyMsg("Notificaciones activadas: avisaremos a medianoche mientras la página o la app instalada sigan abiertas.", true);
  } else {
    notifySwitch.checked = false;
    setNotifyMsg("Notificaciones no permitidas. Puedes permitirlas en los ajustes del navegador.");
  }
});
if (localStorage.getItem("cq-notify") === "1") {
  if (window.EnPareja && EnPareja.scheduleDailyNotification) {
    EnPareja.scheduleDailyNotification();
  } else scheduleWebNotification();
}

/* ---------- Configuración ---------- */
// Nombre: se precarga el guardado y se guarda al escribirlo.
(function () {
  var nameInput = document.getElementById("nameInput");
  var saved = "";
  try { saved = localStorage.getItem("cq-name") || ""; } catch (e) {}
  if (saved && !nameInput.value) nameInput.value = saved;
  nameInput.addEventListener("input", function () {
    try { localStorage.setItem("cq-name", nameInput.value.trim()); } catch (e) {}
  });
})();
document.getElementById("updateBtn").addEventListener("click", function () {
  var msg = document.getElementById("updateMsg");
  var bridge = window.EnPareja;
  var fn = bridge && (bridge.checkUpdates || bridge.checkForUpdates || bridge.buscarActualizaciones);
  if (fn) {
    fn.call(bridge);
    msg.textContent = "Buscando actualizaciones…";
    msg.className = "msg ok";
    setTimeout(function () {
      if (msg.textContent === "Buscando actualizaciones…") {
        msg.textContent = "Si hay una versión nueva, la app mostrará el aviso; si no, ya tienes la última.";
        msg.className = "msg";
      }
    }, 10000);
  }
  else {
    msg.textContent = "En el navegador no hay actualizaciones que buscar; en la app, este botón las busca.";
    msg.className = "msg";
  }
});
document.getElementById("infoConfigBtn").addEventListener("click", function () {
  if (window.EnPareja && window.EnPareja.showInfo) { window.EnPareja.showInfo(); return; }
  var msg = document.getElementById("infoMsg");
  msg.textContent = "Novedades de esta debug: sin modo manual, «Responder cuestionario» en Dinámicas con cuenta regresiva tras responder, y notificación a medianoche."
    + "Dinámicas inhabilitado tras completar, desvincular e interfaz por pestañas "
    + "(Inicio, Dinámicas, Configuración). Seguridad: respuestas y nombres cifrados de "
    + "extremo a extremo con ChaCha20-Poly1305; código de sala de 8 caracteres; sin cuentas.";
  msg.className = "msg ok";
});
if (!tabsLocked) activateTab("inicio");

// Respuestas guardadas en este teléfono, desde racha (1.4.1).
function showHistoryAnswers(e) {
  var old = document.getElementById("histAnswersOverlay");
  if (old) old.remove();
  var ov = document.createElement("div");
  ov.id = "histAnswersOverlay"; ov.className = "guide-overlay";
  var card = document.createElement("div"); card.className = "guide-card";
  var h = document.createElement("h2"); h.textContent = e.theme + " · " + e.score + " de 10";
  card.appendChild(h);
  e.answers.forEach(function (r, i) {
    var p = document.createElement("p");
    p.textContent = (i + 1) + ". " + r.q + " — Tú: " + r.mine.join(" · ") +
      " | " + (e.partner || "Tu pareja") + ": " + r.theirs.join(" · ");
    card.appendChild(p);
  });
  var b = document.createElement("button"); b.className = "btn"; b.textContent = "Cerrar";
  b.addEventListener("click", function () { ov.remove(); });
  card.appendChild(b);
  ov.appendChild(card);
  ov.addEventListener("click", function (ev) { if (ev.target === ov) ov.remove(); });
  document.body.appendChild(ov);
}

/* ---------- Tiempo juntos y fechas destacadas (1.4.2) ----------
 * Solo en este teléfono: fecha de inicio, contador, aniversario
 * anual y fechas propias con aviso el día. Reloj del servidor. */
function loadSpecial() {
  try { return JSON.parse(localStorage.getItem("cq-special-dates") || "[]"); } catch (e) { return []; }
}
function saveSpecial(list) { try { localStorage.setItem("cq-special-dates", JSON.stringify(list)); } catch (e) {} }
function cubaDateParts() {
  var d = new Date(serverNowMs() - 4 * 3600 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}
function daysBetween(a, b) {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}
function parseDateStr(str) {
  var p = String(str || "").split("-"); if (p.length !== 3) return null;
  return { y: +p[0], m: +p[1], d: +p[2] };
}
function fmtYearsMonths(days, from, to) {
  var y, mo, d;
  if (from && to) {
    y = to.y - from.y; mo = to.m - from.m; d = to.d - from.d;
    if (d < 0) { mo--; d += new Date(Date.UTC(to.y, to.m - 1, 0)).getUTCDate(); }
    if (mo < 0) { y--; mo += 12; }
  } else {
    y = Math.floor(days / 365); var rest = days % 365;
    mo = Math.floor(rest / 30); d = rest % 30;
  }
  var parts = [];
  if (y) parts.push(y + (y === 1 ? " año" : " años"));
  if (mo) parts.push(mo + (mo === 1 ? " mes" : " meses"));
  if (d || !parts.length) parts.push(d + (d === 1 ? " día" : " días"));
  return parts.join(", ");
}
function renderTogether() {
  var line = document.getElementById("togetherLine"), note = document.getElementById("togetherNote");
  var list = document.getElementById("specialDatesList");
  if (!line || !list) return;
  var today = cubaDateParts(), start = parseDateStr(localStorage.getItem("cq-together-since"));
  if (start) {
    var days = daysBetween(start, today);
    line.innerHTML = "<span>" + fmtYearsMonths(days, start, today) + "</span> juntos";
    note.textContent = (today.m === start.m && today.d === start.d && days > 0)
      ? "¡Feliz aniversario! Hoy cumplen " + Math.round(days / 365) + " año(s) juntos."
      : days + " días desde el " + start.d + "/" + start.m + "/" + start.y + ".";
  }
  list.innerHTML = "";
  loadSpecial().forEach(function (e, i) {
    var dt = parseDateStr(e.date); if (!dt) return;
    var isToday = today.m === dt.m && today.d === dt.d;
    var row = document.createElement("div"); row.className = "hist-row";
    row.innerHTML = "<div><strong></strong><div class='h-date'></div></div>";
    row.querySelector("strong").textContent = e.name + (isToday ? " — ¡hoy!" : "");
    row.querySelector(".h-date").textContent = dt.d + "/" + dt.m + "/" + dt.y +
      " · " + fmtYearsMonths(Math.max(0, daysBetween(dt, today)), dt, today);
    var del = document.createElement("button"); del.className = "btn ghost"; del.textContent = "Quitar";
    del.addEventListener("click", function () { var l = loadSpecial(); l.splice(i, 1); saveSpecial(l); renderTogether(); });
    row.appendChild(del); list.appendChild(row);
  });
}
var specialMode = "special";
document.getElementById("togetherSetBtn").addEventListener("click", function () {
  specialMode = "together";
  document.getElementById("specialForm").classList.remove("hidden");
  document.getElementById("specialNameInput").value = "Nuestra fecha";
  document.getElementById("specialDateInput").value = localStorage.getItem("cq-together-since") || "";
});
document.getElementById("specialAddBtn").addEventListener("click", function () {
  specialMode = "special";
  document.getElementById("specialForm").classList.remove("hidden");
  document.getElementById("specialNameInput").value = "";
  document.getElementById("specialDateInput").value = "";
});
document.getElementById("specialSaveBtn").addEventListener("click", function () {
  var date = document.getElementById("specialDateInput").value;
  var name = document.getElementById("specialNameInput").value.trim();
  var msg = document.getElementById("specialMsg");
  if (!parseDateStr(date)) { msg.textContent = "Elige una fecha."; msg.className = "msg err"; return; }
  if (specialMode === "together") {
    try { localStorage.setItem("cq-together-since", date); } catch (e) {}
  } else {
    if (!name) { msg.textContent = "Ponle un nombre."; msg.className = "msg err"; return; }
    var l = loadSpecial(); l.push({ name: name, date: date }); saveSpecial(l);
  }
  document.getElementById("specialForm").classList.add("hidden");
  msg.textContent = "Guardado en este teléfono."; msg.className = "msg ok";
  renderTogether();
function scheduleSpecialNotifications() {
  var today = cubaDateParts(), items = [];
  var start = parseDateStr(localStorage.getItem("cq-together-since"));
  if (start) items.push({ name: "¡Feliz aniversario!", date: start, body: "Hoy cumplen un año más juntos." });
  loadSpecial().forEach(function (e) { var d = parseDateStr(e.date); if (d) items.push({ name: e.name, date: d, body: "Hoy es su fecha destacada: " + e.name + "." }); });
  items.forEach(function (it) {
    var year = today.y;
    var when = Date.UTC(year, it.date.m - 1, it.date.d, 4, 0, 5);
    if (when <= serverNowMs()) when = Date.UTC(year + 1, it.date.m - 1, it.date.d, 4, 0, 5);
    if (window.EnPareja && EnPareja.scheduleSpecialNotification) {
      EnPareja.scheduleSpecialNotification(it.name, it.body, String(when));
    } else if ("Notification" in window && Notification.permission === "granted"
        && today.m === it.date.m && today.d === it.date.d
        && localStorage.getItem("cq-special-notified") !== cubaTodayStrLocal() + it.name) {
      try { new Notification(it.name, { body: it.body, icon: "icon-192.png" }); } catch (e) {}
      try { localStorage.setItem("cq-special-notified", cubaTodayStrLocal() + it.name); } catch (e) {}
    }
  });
}
scheduleSpecialNotifications();
});
renderTogether();

/* ---------- Gratitud y cupones semanales (debug 1.4.3) ----------
 * Todo viaja cifrado E2E (ChaCha20-Poly1305, clave derivada del
 * secreto vinculado + semana) y solo se almacena en los
 * dispositivos. El servidor solo releva texto cifrado en un
 * buzón temporal en memoria (máx. 7 días, borrado al recogerse).
 * Aviso de entrega guardado localmente; reenvío automático solo
 * si tras abrir la app no consta entrega (p. ej. reinicio del
 * servidor). Duplicados descartados por identificador de semana. */
var COUPONS = [
  { t: "Un masaje de 15 minutos", p: 2 }, { t: "Prepararle su cena favorita", p: 3 },
  { t: "Un desayuno en la cama", p: 2 }, { t: "Una carta escrita a mano", p: 1 },
  { t: "Bailar juntos una canción", p: 1 }, { t: "Un paseo de la mano al atardecer", p: 2 },
  { t: "Ver su película favorita juntos", p: 2 }, { t: "Un abrazo largo sin prisa", p: 1 },
  { t: "Prepararle un café o té especial", p: 1 }, { t: "Una noche de juegos en pareja", p: 2 },
  { t: "Cocinar juntos algo nuevo", p: 3 }, { t: "Decirle tres cosas que admiras de tu pareja", p: 1 }
];
function weekId() {
  var t = cubaDateParts(), d = new Date(Date.UTC(t.y, t.m - 1, t.d));
  var dow = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
function weeklyLoad(key, def) { try { return JSON.parse(localStorage.getItem(key)) || def; } catch (e) { return def; } }
function weeklySave(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function myCoupon(secret) {
  var h = linkHash(secret, "en-pareja-cupon-" + weekId() + "-" + localStorage.getItem("cq-link-device-id"));
  return COUPONS[h[0] % COUPONS.length];
}
async function weeklyBox(secret) {
  return b64(linkHash(secret, "en-pareja-buzon").slice(0, 24)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function weeklyKey(secret, week) { return linkHash(secret, "en-pareja-clave-semana-" + week); }
function weeklyEncrypt(secret, obj) {
  var nonce = sodium.randombytes_buf(12);
  var ct = sodium.crypto_aead_chacha20poly1305_ietf_encrypt(
    sodium.from_string(JSON.stringify(obj)), null, null, nonce, weeklyKey(secret, obj.week));
  var packed = new Uint8Array(12 + ct.length); packed.set(nonce); packed.set(ct, 12);
  return b64(packed);
}
function weeklyDecrypt(secret, cipher, week) {
  var packed = unb64(cipher);
  var pt = sodium.crypto_aead_chacha20poly1305_ietf_decrypt(
    null, packed.slice(12), null, packed.slice(0, 12), weeklyKey(secret, week));
  return JSON.parse(sodium.to_string(pt));
}
async function weeklySend(obj) {
  await ensureSodium();
  var secret = loadLinkSecret(); if (!secret) return false;
  var box = await weeklyBox(secret);
  var id = obj.kind + "-" + obj.week + "-" +
    b64(linkHash(secret, "id-" + localStorage.getItem("cq-link-device-id")).slice(0, 9))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  var cipher = weeklyEncrypt(secret, obj); secret = null;
  await api("/api/mailbox/" + box, { method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: id, cipher: cipher }) });
  var pending = weeklyLoad("cq-weekly-pending", {});
  pending[id] = obj; weeklySave("cq-weekly-pending", pending);
  return true;
}
async function weeklySync() {
  if (!localStorage.getItem("cq-link-secret")) return;
  await ensureSodium();
  var secret = loadLinkSecret(); if (!secret) return;
  var box = await weeklyBox(secret);
  var data = await api("/api/mailbox/" + box);
  var delivered = weeklyLoad("cq-weekly-delivered", {});
  (data.acks || []).forEach(function (id) { delivered[id] = true; });
  weeklySave("cq-weekly-delivered", delivered);
  var pending = weeklyLoad("cq-weekly-pending", {});
  Object.keys(pending).forEach(function (id) { if (delivered[id]) delete pending[id]; });
  weeklySave("cq-weekly-pending", pending);
  var mine = localStorage.getItem("cq-link-device-id");
  for (var i = 0; i < (data.items || []).length; i++) {
    var item = data.items[i], obj = null;
    try { obj = weeklyDecrypt(secret, item.cipher, weekId()); }
    catch (e) {
      var prev = new Date(Date.parse(weekId()) - 7 * 86400000).toISOString().slice(0, 10);
      try { obj = weeklyDecrypt(secret, item.cipher, prev); } catch (e2) { continue; }
    }
    if (!obj || obj.from === mine) continue;
    if (obj.kind === "gratitude") {
      var hist = weeklyLoad("cq-gratitude-history", []);
      if (!hist.some(function (h) { return h.week === obj.week && h.from === obj.from; })) {
        hist.unshift({ week: obj.week, from: obj.from, text: obj.text });
        weeklySave("cq-gratitude-history", hist.slice(0, 104));
        var notified = weeklyLoad("cq-gratitude-notified", {});
        if (!notified[obj.week]) {
          notified[obj.week] = true;
          weeklySave("cq-gratitude-notified", notified);
          if (window.EnPareja && EnPareja.notifyNow)
            EnPareja.notifyNow("Gratitud recibida",
              "Tu pareja te dejó una gratitud esta semana. Ábrela en Dinámicas.", "1431");
        }
      }
    } else if (obj.kind === "reaction") {
      var rec = weeklyLoad("cq-gratitude-reaction-received", {});
      var isNew = rec[obj.week] !== obj.emoji;
      rec[obj.week] = obj.emoji;
      weeklySave("cq-gratitude-reaction-received", rec);
      if (isNew && window.EnPareja && EnPareja.notifyNow)
        EnPareja.notifyNow("Reacción a tu gratitud",
          "Tu pareja reaccionó " + obj.emoji + " a tu gratitud.", "1432");
    } else if (obj.kind === "coupon") {
      weeklySave("cq-partner-coupon", { week: obj.week, coupon: obj.coupon });
    } else if (obj.kind === "redeem") {
      var red = weeklyLoad("cq-partner-redeemed", {});
      red[obj.week] = obj.points; weeklySave("cq-partner-redeemed", red);
    }
    await api("/api/mailbox/" + box + "/ack", { method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }) });
  }
  secret = null;
  // Reenvío automático solo tras reinicio del servidor y sin
  // aviso de entrega: el arranque se detecta por health/uptime.
  try {
    var health = await api("/api/health");
    var boot = String(Math.round((Date.parse(health.time) - health.uptimeSec * 1000) / 60000));
    var lastBoot = localStorage.getItem("cq-server-boot");
    localStorage.setItem("cq-server-boot", boot);
    if (lastBoot && lastBoot !== boot) {
      var pend = weeklyLoad("cq-weekly-pending", {});
      for (var id in pend) { if (!delivered[id]) await weeklySend(pend[id]); }
    }
  } catch (e) {}
  // Avisos pendientes aunque se recogieran antes de esta versión:
  // cada parte recibe el suyo al sincronizar, una vez por semana.
  try {
    var histNow = weeklyLoad("cq-gratitude-history", []);
    var notifiedNow = weeklyLoad("cq-gratitude-notified", {});
    if (histNow.some(function (h) { return h.week === weekId(); }) && !notifiedNow[weekId()]) {
      notifiedNow[weekId()] = true;
      weeklySave("cq-gratitude-notified", notifiedNow);
      if (window.EnPareja && EnPareja.notifyNow)
        EnPareja.notifyNow("Gratitud recibida",
          "Tu pareja te dejó una gratitud esta semana. Ábrela en Dinámicas.", "1431");
    }
    var recNow = weeklyLoad("cq-gratitude-reaction-received", {})[weekId()];
    var recNotified = weeklyLoad("cq-reaction-notified", {});
    if (recNow && recNotified[weekId()] !== recNow) {
      recNotified[weekId()] = recNow;
      weeklySave("cq-reaction-notified", recNotified);
      if (window.EnPareja && EnPareja.notifyNow)
        EnPareja.notifyNow("Reacción a tu gratitud",
          "Tu pareja reaccionó " + recNow + " a tu gratitud.", "1432");
    }
  } catch (e) {}
  renderWeekly();
}
function weeklyExpiryText() {
  var months = ["enero","febrero","marzo","abril","mayo","junio","julio",
    "agosto","septiembre","octubre","noviembre","diciembre"];
  var end = new Date(Date.parse(weekId()) + 6 * 86400000);
  return "Caduca el domingo " + end.getUTCDate() + " de " + months[end.getUTCMonth()];
}
function renderWeekly() {
  if (!document.getElementById("weeklyPanel")) return;
  var hist = weeklyLoad("cq-gratitude-history", []);
  var line = document.getElementById("gratitudeLine");
  var thisWeek = hist.filter(function (h) { return h.week === weekId(); })[0];
  if (line && thisWeek) line.textContent = "«" + thisWeek.text + "»";
  var histEl = document.getElementById("gratitudeHistory");
  if (histEl) {
    histEl.innerHTML = "";
    hist.slice(0, 8).forEach(function (h) {
      var row = document.createElement("div"); row.className = "hist-row";
      row.textContent = h.week + " · " + h.text; histEl.appendChild(row);
    });
  }
  var partner = weeklyLoad("cq-partner-coupon", null);
  var theirs = document.getElementById("couponTheirs");
  if (theirs) theirs.textContent = partner && partner.week === weekId()
    ? "Para ti: " + partner.coupon.t + " (" + partner.coupon.p + " pts)"
    : "El cupón de tu pareja llegará al abrir su app.";
  var myRed = weeklyLoad("cq-my-redeemed", {}), theirRed = weeklyLoad("cq-partner-redeemed", {});
  var btn = document.getElementById("couponRedeemBtn");
  if (btn) btn.disabled = !!myRed[weekId()];
  // Estados y caducidad de cada tarjeta semanal (debug143y).
  var pending = weeklyLoad("cq-weekly-pending", {});
  var delivered = weeklyLoad("cq-weekly-delivered", {});
  var sentPrefix = "gratitude-" + weekId() + "-";
  var sentPending = Object.keys(pending).some(function (id) { return id.indexOf(sentPrefix) === 0; });
  var sentDelivered = Object.keys(delivered).some(function (id) { return id.indexOf(sentPrefix) === 0; });
  var recReceived = weeklyLoad("cq-gratitude-reaction-received", {})[weekId()];
  var gStatus = document.getElementById("gratitudeStatus");
  if (gStatus) gStatus.textContent =
    "La tuya: " + (sentDelivered ? "enviada y recibida por tu pareja"
      : sentPending ? "enviada" : "pendiente de enviar") +
    " · La de tu pareja: " + (thisWeek ? "recibida" : "pendiente") +
    (recReceived ? " · Su reacción: " + recReceived : "");
  var cStatus = document.getElementById("couponStatus");
  if (cStatus) cStatus.textContent =
    "El tuyo: " + (myRed[weekId()] ? "canjeado" : "pendiente de canjear") +
    " · El de tu pareja: " + (theirRed[weekId()] ? "canjeado" : "pendiente");
  var gMenuStatus = document.getElementById("dynGratitudeMenuStatus");
  if (gMenuStatus && gStatus) gMenuStatus.textContent = gStatus.textContent;
  var cMenuStatus = document.getElementById("dynCouponMenuStatus");
  if (cMenuStatus && cStatus) cMenuStatus.textContent = cStatus.textContent;
  ["gratitudeExpiry", "couponExpiry"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.textContent = weeklyExpiryText() + " a medianoche, hora de Cuba.";
  });
  // Orden por urgencia dentro de Esta semana: primero la fila de menú
  // con algo pendiente de hacer en este teléfono. No se reordena
  // mientras se escribe la gratitud, para no mover el texto.
  var gPanel = document.getElementById("dynMenuGratitud");
  var cPanel = document.getElementById("dynMenuCupones");
  var gInput = document.getElementById("gratitudeInput");
  if (gPanel && cPanel && gPanel.parentNode === cPanel.parentNode &&
      document.activeElement !== gInput && !(gInput && gInput.value.trim())) {
    var gUrgent = !(sentPending || sentDelivered);
    var cUrgent = !myRed[weekId()];
    var first = (cUrgent && !gUrgent) ? cPanel : gPanel;
    var second = first === gPanel ? cPanel : gPanel;
    if (first.nextElementSibling !== second) {
      first.parentNode.insertBefore(first, second);
    }
  }
}
async function initWeekly() {
  var panel = document.getElementById("weeklyPanel"); if (!panel) return;
  if (window.EnPareja && EnPareja.scheduleWeeklyNotification) EnPareja.scheduleWeeklyNotification();
  document.getElementById("heartBoxBtn").addEventListener("click", async function () {
    this.classList.toggle("open");
    await weeklySync().catch(function () {});
    var hist = weeklyLoad("cq-gratitude-history", []);
    var cur = hist.filter(function (h) { return h.week === weekId(); })[0] || hist[0];
    document.getElementById("envelopeText").textContent = cur ? cur.text
      : "Tu pareja aún no ha enviado la gratitud de esta semana.";
    document.getElementById("envelopeCard").classList.remove("open");
    var rBox = document.getElementById("gratitudeReactions");
    if (rBox) {
      rBox.innerHTML = "";
      var myReaction = weeklyLoad("cq-gratitude-reaction-sent", {})[weekId()];
      ["❤️", "🥹", "😂", "🙏", "🔥", "🥰"].forEach(function (emoji) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = emoji;
        b.style.cssText = "font-size:26px;background:none;border:2px solid " +
          (myReaction === emoji ? "#c9a227" : "transparent") +
          ";border-radius:50%;width:48px;height:48px;cursor:pointer";
        b.addEventListener("click", async function (ev) {
          ev.stopPropagation();
          var sent = weeklyLoad("cq-gratitude-reaction-sent", {});
          sent[weekId()] = emoji;
          weeklySave("cq-gratitude-reaction-sent", sent);
          rBox.querySelectorAll("button").forEach(function (x) {
            x.style.borderColor = x.textContent === emoji ? "#c9a227" : "transparent";
          });
          weeklySend({ kind: "reaction", week: weekId(),
            from: localStorage.getItem("cq-link-device-id"), emoji: emoji })
            .catch(function () {});
        });
        rBox.appendChild(b);
      });
    }
    document.getElementById("envelopeOverlay").classList.remove("hidden");
  });
  document.getElementById("envelopeCard").addEventListener("click", function () {
    this.classList.add("open");
  });
  document.getElementById("envelopeCloseBtn").addEventListener("click", function (ev) {
    ev.stopPropagation();
    document.getElementById("envelopeOverlay").classList.add("hidden");
    document.getElementById("envelopeCard").classList.remove("open");
  });
  document.getElementById("gratitudeHistoryBtn").addEventListener("click", function () {
    renderWeekly();
    document.getElementById("gratitudeHistoryOverlay").classList.remove("hidden");
  });
  document.getElementById("gratitudeHistoryClose").addEventListener("click", function () {
    document.getElementById("gratitudeHistoryOverlay").classList.add("hidden");
  });
  document.getElementById("couponCard").addEventListener("click", function () {
    this.classList.toggle("flipped");
  });
  document.getElementById("gratitudeSendBtn").addEventListener("click", async function () {
    var text = document.getElementById("gratitudeInput").value.trim();
    var msg = document.getElementById("weeklyMsg");
    if (!text) { msg.textContent = "Escribe tu gratitud de esta semana."; return; }
    try {
      var ok = await weeklySend({ kind: "gratitude", week: weekId(),
        from: localStorage.getItem("cq-link-device-id"), text: "Esta semana te agradezco por " + text });
      msg.textContent = ok ? "Gratitud enviada cifrada." : "Vincula los dispositivos primero.";
      if (ok) { document.getElementById("gratitudeInput").value = ""; renderWeekly(); }
    } catch (e) { msg.textContent = "No se pudo enviar. Revisa tu conexión."; }
  });
  document.getElementById("couponRedeemBtn").addEventListener("click", async function () {
    await ensureSodium();
    var secret = loadLinkSecret(); if (!secret) return;
    var coupon = myCoupon(secret); secret = null;
    var red = weeklyLoad("cq-my-redeemed", {}); red[weekId()] = coupon.p;
    weeklySave("cq-my-redeemed", red); renderWeekly();
    weeklySend({ kind: "redeem", week: weekId(),
      from: localStorage.getItem("cq-link-device-id"), points: coupon.p }).catch(function () {});
  });
  try {
    await ensureSodium();
    var secret = loadLinkSecret();
    if (secret) {
      var coupon = myCoupon(secret); secret = null;
      document.getElementById("couponMine").textContent =
        "Para tu pareja: " + coupon.t + " (" + coupon.p + " pts)";
      weeklySend({ kind: "coupon", week: weekId(),
        from: localStorage.getItem("cq-link-device-id"), coupon: coupon }).catch(function () {});
    }
  } catch (e) {}
  renderWeekly();
  weeklySync().catch(function () {});
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) weeklySync().catch(function () {});
  });
}
initWeekly();

document.querySelectorAll("[data-cfg-open]").forEach(function(b){b.addEventListener("click",function(){document.getElementById("cfgMenu").classList.add("hidden");document.querySelectorAll(".cfg-view").forEach(function(v){v.classList.add("hidden");});document.getElementById("cfgView-"+b.dataset.cfgOpen).classList.remove("hidden");});});
document.querySelectorAll("[data-dyn-open]").forEach(function(b){b.addEventListener("click",function(){openDynView(b.dataset.dynOpen);});});
document.querySelectorAll("[data-dyn-back]").forEach(function(b){b.addEventListener("click",function(){closeDynViews();renderWeekly();var inGame=["quizScreen","waitScreen","resultsSection"].some(function(id){return !document.getElementById(id).classList.contains("hidden");});if(!inGame)refreshLinkUI();});});
document.querySelectorAll("[data-cfg-back]").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".cfg-view").forEach(function(v){v.classList.add("hidden");});document.getElementById("cfgMenu").classList.remove("hidden");});});
