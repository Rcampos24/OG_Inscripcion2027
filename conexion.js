// Reemplaza google.script.run para que index.html funcione fuera de Apps Script
const API_URL = "PEGA_AQUI_LA_URL_QUE_TERMINA_EN_/exec";

(function () {
  function crearRunner(ok, error) {
    return new Proxy({}, {
      get(_, nombre) {
        if (nombre === "withSuccessHandler") return fn => crearRunner(fn, error);
        if (nombre === "withFailureHandler") return fn => crearRunner(ok, fn);
        return (...args) => {
          // text/plain evita el bloqueo CORS con Apps Script
          fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ accion: nombre, args })
          })
            .then(r => r.json())
            .then(r => {
              if (!r.ok) throw new Error(r.error);
              if (ok) ok(r.data);
            })
            .catch(e => error ? error(e) : console.error(e));
        };
      }
    });
  }
  window.google = { script: { get run() { return crearRunner(); } } };
})();
