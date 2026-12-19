/* Aplica la apariencia guardada antes del primer pintado.
   Script externo propio: la CSP no permite scripts en línea. */
(function () {
  var choice = "clasico";
  try { choice = localStorage.getItem("cq-appearance") || "clasico"; } catch (e) {}
  var valid = ["clasico", "claro", "oscuro", "sistema", "navidad", "fin", "nuevo"];
  if (valid.indexOf(choice) < 0) choice = "clasico";
  var resolved = choice;
  if (choice === "sistema") {
    resolved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "claro" : "oscuro";
  }
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-choice", choice);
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
