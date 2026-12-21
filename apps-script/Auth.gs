/**
 * Autenticación y autorización para el Web App (Google Apps Script).
 * Pegar en el proyecto de Apps Script como archivo nuevo "Auth.gs" y seguir los pasos de SECURITY.md.
 *
 * Propiedades del script (Configuración del proyecto > Propiedades del script):
 *   SHEET_ID = <ID de tu Google Sheet>     <- el servidor IGNORA el sheetId que envía el navegador
 */

var SESSION_TTL_SEC = 6 * 60 * 60;   // 6 h (máximo de CacheService)
var MAX_FAILS = 5;
var LOCK_SEC = 15 * 60;
var HASH_ROUNDS = 3000;

// Acción -> roles autorizados (null = pública). Ajusta a los nombres de tus acciones.
var ACTION_ROLES = {
  login: null,
  readUsers: ['admin'],
  seedSample: ['admin'],             // recomendado: eliminar esta acción en producción
  readAll: ['admin', 'manager', 'professor'],
  writeAttendance: ['admin', 'manager', 'professor'],
  writePlayer: ['admin', 'manager'],
  writeRegistration: ['admin', 'manager'],
  writeReport: ['admin', 'manager']
};

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('SHEET_ID no configurado');
  return SpreadsheetApp.openById(id);
}

/** Llamar al inicio de doPost, después de parsear el body. Devuelve la sesión (null en login). */
function authorize_(body) {
  var action = body && body.action;
  if (!(action in ACTION_ROLES)) throw authError_('Acción no permitida', 'forbidden');
  var roles = ACTION_ROLES[action];
  if (roles === null) return null;
  var session = getSession_(body.token);
  if (!session) throw authError_('Sesión no válida o expirada', 'unauthorized');
  if (roles.indexOf(session.role) === -1) throw authError_('Sin permiso', 'forbidden');
  return session;
}

function authError_(msg, code) {
  var e = new Error(msg);
  e.code = code;
  return e;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Login ----------
function handleLogin_(data) {
  var id = String((data && data.identifier) || '').trim().toLowerCase().slice(0, 120);
  var password = String((data && data.password) || '').slice(0, 200);
  if (!id || !password) throw authError_('Credenciales incorrectas', 'bad_credentials');

  var cache = CacheService.getScriptCache();
  var failKey = 'fail_' + hash_(id, 'k', 1);
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= MAX_FAILS) throw authError_('Demasiados intentos. Espera unos minutos.', 'locked');

  var rows = readUsersTable_();
  var row = null;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].username).toLowerCase() === id || String(rows[i].email).toLowerCase() === id) {
      row = rows[i];
      break;
    }
  }
  // Mismo trabajo y mismo mensaje exista o no el usuario (evita enumeración de cuentas)
  var salt = row ? String(row.salt) : 'sal-falsa';
  var expected = row ? String(row.passwordhash) : 'x';
  var ok = row && safeEqual_(hash_(password, salt, HASH_ROUNDS), expected);

  if (!ok) {
    cache.put(failKey, String(fails + 1), LOCK_SEC);
    throw authError_('Credenciales incorrectas', 'bad_credentials');
  }
  cache.remove(failKey);

  var user = {
    id: row.id, username: row.username, email: row.email,
    role: row.role, fullName: row.fullname, category: row.category || undefined
  };
  var token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('sess_' + token, JSON.stringify({ id: user.id, role: user.role, category: user.category }), SESSION_TTL_SEC);
  return { user: user, token: token };
}

function getSession_(token) {
  if (!token || typeof token !== 'string' || token.length < 40) return null;
  var raw = CacheService.getScriptCache().get('sess_' + token);
  return raw ? JSON.parse(raw) : null;
}

// ---------- Usuarios (sin credenciales) ----------
/** Usar en la acción readUsers en lugar de devolver las filas crudas. */
function readUsersPublic_() {
  return readUsersTable_().map(function (r) {
    return { id: r.id, username: r.username, email: r.email, role: r.role, fullName: r.fullname, category: r.category || undefined };
  });
}

/** Lee la hoja Users con claves en minúscula según el encabezado. */
function readUsersTable_() {
  var sh = getSpreadsheet_().getSheetByName('Users');
  var values = sh.getDataRange().getValues();
  var head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  return values.slice(1).filter(function (r) { return r[0] !== ''; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
}

// ---------- Hash ----------
function hash_(text, salt, rounds) {
  var h = salt + ':' + text;
  for (var i = 0; i < rounds; i++) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8);
    h = bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  }
  return h;
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var r = 0;
  for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/**
 * EJECUTAR UNA SOLA VEZ desde el editor de Apps Script.
 * Convierte la columna "Password" (texto plano) en PasswordHash + Salt y borra las claves en claro.
 * Antes: haz una copia de la hoja Users.
 */
function migratePasswords() {
  var sh = getSpreadsheet_().getSheetByName('Users');
  var values = sh.getDataRange().getValues();
  var head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var pw = head.indexOf('password');
  if (pw === -1) throw new Error('No hay columna Password (¿ya migraste?)');
  var hashCol = head.indexOf('passwordhash'), saltCol = head.indexOf('salt');
  if (hashCol === -1) { hashCol = head.length; sh.getRange(1, hashCol + 1).setValue('PasswordHash'); head.push('passwordhash'); }
  if (saltCol === -1) { saltCol = head.length; sh.getRange(1, saltCol + 1).setValue('Salt'); head.push('salt'); }
  for (var r = 1; r < values.length; r++) {
    var plain = String(values[r][pw]);
    if (!plain) continue;
    var salt = Utilities.getUuid();
    sh.getRange(r + 1, hashCol + 1).setValue(hash_(plain, salt, HASH_ROUNDS));
    sh.getRange(r + 1, saltCol + 1).setValue(salt);
    sh.getRange(r + 1, pw + 1).setValue('');
  }
  sh.deleteColumn(pw + 1);
}

/** Crear/cambiar una contraseña: ejecútala desde el editor (no desde la web). */
function setPassword(username, newPassword) {
  if (!newPassword || newPassword.length < 10) throw new Error('Mínimo 10 caracteres');
  var sh = getSpreadsheet_().getSheetByName('Users');
  var values = sh.getDataRange().getValues();
  var head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var u = head.indexOf('username'), h = head.indexOf('passwordhash'), s = head.indexOf('salt');
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][u]).toLowerCase() === String(username).toLowerCase()) {
      var salt = Utilities.getUuid();
      sh.getRange(r + 1, h + 1).setValue(hash_(newPassword, salt, HASH_ROUNDS));
      sh.getRange(r + 1, s + 1).setValue(salt);
      return 'OK';
    }
  }
  throw new Error('Usuario no encontrado');
}
