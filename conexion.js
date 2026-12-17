// Reemplaza google.script.run para que index.html funcione fuera de Apps Script
const API_URL = "https://script.google.com/macros/s/AKfycby7O8oeISaHZkj1AP12FYopvHQTSSXZJOLfoJKjy1D2GOzD0LaGOHLf_2jSwN9WAB3Z/exec";

(function () {
  function crearRunner(ok, error) {
    return new Proxy({}, {
      get(_, nombre) {
        if (nombre === "withSuccessHandler") {
          return fn => crearRunner(typeof fn === "function" ? fn : ok, error);
        }
        if (nombre === "withFailureHandler") {
          return fn => crearRunner(ok, typeof fn === "function" ? fn : error);
        }

        return (...args) => {
          // text/plain evita el preflight CORS en peticiones POST hacia Google Apps Script
          fetch(API_URL, {
            method: "POST",
            redirect: "follow",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ accion: nombre, args })
          })
            .then(async response => {
              const texto = await response.text();
              let dataJson;

              try {
                dataJson = JSON.parse(texto);
              } catch {
                throw new Error(
                  `Respuesta no-JSON del servidor (HTTP ${response.status}): ${texto.slice(0, 200)}`
                );
              }

              if (!response.ok) {
                throw new Error(
                  dataJson?.error || `Error HTTP ${response.status} al ejecutar "${nombre}"`
                );
              }

              if (!dataJson || dataJson.ok !== true) {
                throw new Error(
                  dataJson?.error || `La acción "${nombre}" devolvió una respuesta inválida`
                );
              }

              return dataJson.data;
            })
            .then(datos => {
              if (typeof ok === "function") {
                ok(datos);
              }
            })
            .catch(err => {
              const errorFinal = err instanceof Error ? err : new Error(String(err));
              if (typeof error === "function") {
                error(errorFinal);
              } else {
                console.error(`[conexion.js -> ${nombre}]:`, errorFinal);
              }
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = {
    get run() {
      return crearRunner();
    }
  };
})();
