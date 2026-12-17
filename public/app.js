"use strict";
var serverOffsetMs = 0;
function serverNowMs() { return Date.now() + serverOffsetMs; }

      /* Apariencia temporal de temporada (hora de Cuba, UTC-4):
         Navidad 14–25 dic 2026, Fin de año 26–31 dic 2026 hasta
         las 23:59:49, Año Nuevo desde el 31 dic 23:59:50 hasta
         el 2 ene 2027. Fuera de plazo, apariencia normal. */
      function currentSeason() {
        var cuba = new Date(serverNowMs() - 4 * 3600 * 1000);
        var t = Date.UTC(cuba.getUTCFullYear(), cuba.getUTCMonth(),
          cuba.getUTCDate(), cuba.getUTCHours(), cuba.getUTCMinutes(),
          cuba.getUTCSeconds());
        var navidad = Date.UTC(2026, 11, 14), fin = Date.UTC(2026, 11, 26);
        var nuevo = Date.UTC(2026, 11, 31, 23, 59, 50);
        var vuelta = Date.UTC(2027, 0, 3);
        if (t >= navidad && t < fin) return "navidad";
        if (t >= fin && t < nuevo) return "fin";
        if (t >= nuevo && t < vuelta) return "nuevo";
        return null;
      }
      var SEASON_TEXT = {
        navidad: "¡Feliz Navidad, en pareja!",
        fin: "Fin de año, en pareja",
        nuevo: "¡Feliz Año Nuevo, en pareja!"
      };

      /* Copos de nieve cayendo (solo Navidad): lienzo ligero,
         sin tocar los botones, pausa si la pestaña se oculta. */
      function startSnow() {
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
        var running = true;
        document.addEventListener("visibilitychange", function () {
          running = !document.hidden;
          if (running) requestAnimationFrame(tick);
        });
        function tick() {
          if (!running) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "rgba(255,255,255,.85)";
          flakes.forEach(function (f) {
            f.y += f.speed;
            f.sway += .01;
            if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
            var x = (f.x + Math.sin(f.sway) * .008) * canvas.width;
            ctx.beginPath();
            ctx.arc(x, f.y * canvas.height, f.r, 0, Math.PI * 2);
            ctx.fill();
          });
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
      function applySeason() {
        var season = currentSeason();
        if (!season) return;
        document.body.setAttribute("data-season", season);
        var banner = document.createElement("p");
        banner.className = "season-banner";
        banner.textContent = SEASON_TEXT[season];
        var wrap = document.querySelector(".wrap");
        if (wrap) wrap.insertBefore(banner, wrap.firstChild);
      }
      applySeason();
      var infoBtn = document.getElementById("infoBtn");
      if (infoBtn) infoBtn.addEventListener("click", function () {
        if (window.EnPareja && window.EnPareja.showInfo) window.EnPareja.showInfo();
      });
      if (currentSeason() === "navidad") startSnow();
var DEPENDS = 16;
var state = {
  code: null, playerId: null, myName: "", date: "", themeName: "", themeIndex: null,
  questions: [], answers: [], pollTimer: null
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

/* ---------- Pestañas: Inicio · Jugar · Configuración ---------- */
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
// Deslizar a izquierda/derecha cambia de pestaña.
(function () {
  var order = ["inicio", "jugar", "config"];
  var startX = null, startY = null;
  document.addEventListener("touchstart", function (e) {
    var t = e.changedTouches[0];
    startX = t.clientX; startY = t.clientY;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (startX === null || tabsLocked) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - startX, dy = t.clientY - startY;
    startX = startY = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var i = order.indexOf(currentTab);
    var next = dx < 0 ? i + 1 : i - 1;
    if (next >= 0 && next < order.length) activateTab(order[next]);
  }, { passive: true });
})();
function goToName(msgSetter) {
  msgSetter("Escribe tu nombre primero, en Configuración.");
  activateTab("config");
  document.getElementById("nameInput").focus();
}

function show(id) {
  ["roomScreen", "quizScreen", "waitScreen", "resultsSection"].forEach(function (s) {
    document.getElementById(s).classList.toggle("hidden", s !== id);
  });
  if (id === "roomScreen") {
    setTabsLocked(false);
    activateTab("inicio");
  } else if (id) {
    // En partida las pestañas quedan libres (1.4.2): el borrador
    // se guarda y volver a Jugar no pierde el avance.
    activateTab("jugar");
    setTabsLocked(false);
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
  if (data && data.serverNow) serverOffsetMs = data.serverNow - Date.now();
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
function encryptAnswers(answers) { return encryptText(JSON.stringify(answers)); }
function decryptAnswers(packedB64) { return JSON.parse(decryptText(packedB64)); }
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
  return values.every(function (v) { return Number.isInteger(v) && v >= 1 && v <= 16; });
}

/* ---------- Comparativa en local ----------
 * El servidor ya no calcula la comparativa (no puede: no
 * descifra las respuestas). Cada teléfono descifra las dos
 * respuestas con la clave de la sala y compara aquí, con la
 * misma lógica de siempre: igual = perfecta; comparten al
 * menos una respuesta y ninguna es «Depende» = parcial. */
function compareValuesLocal(a, b) {
  if (a === b) return "perfect";
  if (a !== DEPENDS && b !== DEPENDS && (a & b) !== 0) return "partial";
  return "none";
}
function labelsForLocal(qi, val) {
  if (val === DEPENDS) return ["Depende"];
  var out = [];
  state.questions[qi].o.forEach(function (label, oi) {
    if (val & (1 << oi)) out.push(label);
  });
  return out;
}
function buildComparisonLocal(cmp, myAnswers, partnerAnswers) {
  var counts = { perfect: 0, partial: 0, none: 0 };
  var results = state.questions.map(function (item, qi) {
    var mine = myAnswers[qi], theirs = partnerAnswers[qi];
    var kind = compareValuesLocal(mine, theirs);
    counts[kind]++;
    return {
      n: qi + 1, q: item.q, kind: kind,
      mine: labelsForLocal(qi, mine),
      theirs: labelsForLocal(qi, theirs),
      shared: kind === "partial" ? labelsForLocal(qi, mine & theirs) : []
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
    myAnswers = decryptAnswers(cmp.myCipher);
    partnerAnswers = decryptAnswers(cmp.partnerCipher);
    cmp.me = decryptName(cmp.meNameCipher, state.myName || "Tú");
    cmp.partner = decryptName(cmp.partnerNameCipher, "Tu pareja");
  } catch (e) {
    throw new Error("No se pudieron descifrar las respuestas. Vuelve a entrar a la sala con el código.");
  }
  if (!validAnswersLocal(myAnswers) || !validAnswersLocal(partnerAnswers)) {
    throw new Error("No se pudieron descifrar las respuestas. Vuelve a entrar a la sala con el código.");
  }
  renderResults(buildComparisonLocal(cmp, myAnswers, partnerAnswers));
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
  var playBtn = document.getElementById("playBtn");
  var playNote = document.getElementById("playNote");
  document.getElementById("unlinkRow").classList.toggle("hidden", !linked);
  document.getElementById("linkStatus").textContent = linked
    ? "Vinculado con tu pareja."
    : "Vincula este teléfono con el de tu pareja una sola vez y la sala de cada día se abrirá sola, sin teclear códigos.";
  if (!linked) {
    playBtn.disabled = true;
    playNote.textContent = "Vincula los dispositivos en Configuración para poder responder el cuestionario.";
  } else if (doneTodayLocal()) {
    playBtn.disabled = true;
    playNote.textContent = "Ya respondieron el cuestionario de hoy.";
  } else {
    playBtn.disabled = false;
    playNote.textContent = "";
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
  msg.textContent = "Novedades de esta debug: sin modo manual, «Responder cuestionario» en Jugar con cuenta regresiva tras responder, y notificación a medianoche."
    + "Jugar inhabilitado tras completar, desvincular e interfaz por pestañas "
    + "(Inicio, Guía, Jugar, Configuración). Seguridad: respuestas y nombres cifrados de "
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
