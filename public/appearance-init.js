/* Aplica la apariencia guardada antes del primer pintado.
   Script externo propio: la CSP no permite scripts en línea. */
(function () {
  var choice = "clasico";
  try { choice = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
  var valid = ["clasico", "claro", "oscuro", "sistema", "navidad", "fin", "nuevo"];
  if (valid.indexOf(choice) < 0) choice = "clasico";
  /* Temporada automática en sus fechas (hora de Cuba, UTC-4;
     con el último desfase del servidor guardado, si lo hay).
     app.js lo corrige al sincronizar con el servidor. */
  var offset = 0;
  try { offset = Number(localStorage.getItem("cq-server-offset")) || 0; } catch (e) {}
  var cuba = new Date(Date.now() + offset - 4 * 3600 * 1000);
  var m = cuba.getUTCMonth() + 1, d = cuba.getUTCDate();
  var secs = cuba.getUTCHours() * 3600 + cuba.getUTCMinutes() * 60 + cuba.getUTCSeconds();
  var auto = null;
  if (m === 12 && d >= 14 && d <= 25) auto = "navidad";
  else if (m === 12 && d >= 26 && d <= 30) auto = "fin";
  else if (m === 12 && d === 31) auto = secs < 23 * 3600 + 59 * 60 + 50 ? "fin" : "nuevo";
  else if (m === 1 && d <= 2) auto = "nuevo";
  var resolved = auto || choice;
  if (!auto && choice === "sistema") {
    resolved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "claro" : "oscuro";
  }
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-choice", choice);
  if (auto) document.documentElement.setAttribute("data-theme-auto", auto);
  var dark = resolved !== "claro";
  var colors = {
    clasico: "#120e1f", claro: "#f6f2fb", oscuro: "#09090e",
    navidad: "#0d1a14", fin: "#171208", nuevo: "#0a1226"
  };
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", colors[resolved] || colors.clasico);
  var scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) scheme.setAttribute("content", dark ? "dark" : "light");
})();
