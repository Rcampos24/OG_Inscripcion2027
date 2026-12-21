# Seguridad — Club Deportivo

## Hallazgos y qué se corrigió

| # | Problema encontrado | Gravedad | Corrección |
|---|---|---|---|
| 1 | Contraseñas en texto plano en la hoja `Users`, descargadas al navegador y comparadas en el cliente. Cualquiera podía llamar `readUsers` y obtener todas las claves. | Crítica | El login lo valida el **servidor** (`login`), que devuelve un token de sesión. El cliente nunca recibe contraseñas ni hashes. `apps-script/Auth.gs` guarda hash + sal. |
| 2 | Cuentas `admin / admin123` y `profesor / profesor123` dentro del bundle de producción y un panel (oculto con CSS) que mostraba usuario y contraseña. | Crítica | Panel eliminado. Las claves de prueba solo existen con `npm run dev`. |
| 3 | Sesión en `localStorage` con el usuario completo (incluida la contraseña). | Alta | `sessionStorage`, sin contraseña, expira en 6 h y se cierra si el servidor rechaza el token. |
| 4 | Sin protección ante fuerza bruta; mensajes distintos para usuario/contraseña. | Media | Mensaje único, bloqueo 60 s tras 5 fallos (cliente) y 15 min (servidor). |
| 5 | El servidor aceptaba el `sheetId` enviado por el navegador. | Alta | `Auth.gs` usa `SHEET_ID` de las propiedades del script e ignora el del cliente. |
| 6 | URL de Apps Script y Sheet ID en el código; la URL de ajustes podía ser `http://` o cualquier dominio. | Media | Se leen de `.env`; solo HTTPS de `script.google.com`; lo guardado en `localStorage` se revalida. |
| 7 | Botón "Crear datos de ejemplo" (borra hojas) disponible en producción. | Alta | Solo en desarrollo; elimina también `seedSample` del servidor. |
| 8 | Sin HTTPS forzado ni cabeceras de seguridad. | Alta | HSTS, CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; redirección HTTP→HTTPS (servidor + respaldo en `main.tsx`); HTTPS en `dev`/`preview`. |
| 9 | `og:image` apuntando a `bolt.new`; sitio indexable. | Baja | Eliminado; `noindex`, `no-referrer`. |
| 10 | Peticiones sin timeout ni `credentials: 'omit'`. | Baja | Timeout 30 s, sin cookies, mensajes genéricos. |

## Pasos obligatorios para que funcione

El login llama a una acción `login` en Apps Script, así que **hay que actualizar el backend**:

1. Añade `apps-script/Auth.gs` como archivo nuevo en tu proyecto de Apps Script.
2. Propiedades del script → `SHEET_ID` = ID de tu hoja.
3. **Copia la hoja `Users`** y ejecuta `migratePasswords()` una vez.
4. En tu `doPost`, tras parsear el body:
   ```js
   var session;
   try {
     if (body.action === 'login') return jsonOut_({ ok: true, data: handleLogin_(body.data) });
     session = authorize_(body);
   } catch (e) {
     return jsonOut_({ ok: false, error: e.message, code: e.code });
   }
   ```
   En `readUsers` devuelve `readUsersPublic_()` y usa `getSpreadsheet_()` en vez de `openById(body.sheetId)`.
5. Ajusta `ACTION_ROLES` a tus acciones y elimina `seedSample`.
6. Cambia las contraseñas (las antiguas están comprometidas): `setPassword('admin', '...')`, mínimo 10 caracteres.
7. Crea un nuevo despliegue del Web App y actualiza `VITE_APPS_SCRIPT_URL` en `.env` si cambia.
8. `npm install && npm run build` (también actualiza `package-lock.json`).

## HTTPS

- **Desarrollo:** `npm run dev` / `npm run preview` sirven en `https://localhost` (certificado autofirmado).
- **Producción:** Netlify/Cloudflare Pages → `public/_headers`; Vercel → `vercel.json`; servidor propio → `deploy/nginx.conf` + `certbot`.
- Mantén la CSP sincronizada en `vite.config.ts`, `public/_headers`, `vercel.json` y `deploy/nginx.conf`. Si usas `externalApiUrl`, añade su dominio a `connect-src`.

## Limitaciones

- Es solo frontend: ocultar pestañas por rol **no es seguridad**; la protección real son las comprobaciones de `authorize_`. Falta (si lo necesitas) que `writeAttendance` verifique que un profesor solo escribe en su categoría (la sesión ya la incluye).
- El hash de `Auth.gs` es SHA-256 iterado con sal: mucho mejor que texto plano, pero no equivale a bcrypt/argon2.
- RUT y datos de salud de menores son datos sensibles: restringe quién puede editar la hoja.
- Ejecuta `npm run audit` periódicamente (no pude correrlo sin red).
- No pude ejecutar `npm install` ni `npm run build`; solo verifiqué tipos y sintaxis parcialmente. Prueba login y build en tu equipo.
