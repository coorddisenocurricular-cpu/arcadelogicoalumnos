/* =====================================================================
   ARCADE LÓGICO UVP · Apps Script (la hoja de cálculo es la base de datos)
   ---------------------------------------------------------------------
   Pestañas que crea solo:
     Config       clave_admin y ajustes
     Juegos       cambios al catálogo hechos desde el panel (o a mano)
     Autores      perfiles de autor
     Borrados     juegos/autores quitados del catálogo
     Usuarios     cuentas de jugadores (el PIN se guarda cifrado)
     Eventos      cada partida y valoración
     Solicitudes  perfiles de autor enviados por estudiantes

   Cómo viaja la información (sin CORS):
     - El sitio ESCRIBE con POST (modo no-cors) → doPost
     - El sitio LEE y CONFIRMA con JSONP (<script>) → doGet
   Cada cambio a este archivo exige: Implementar → Gestionar implementaciones
   → Editar → Versión: Nueva versión → Implementar.
   ===================================================================== */

const HOJAS = {
  Config: ['clave', 'valor', 'nota'],
  Juegos: ['id', 'titulo', 'autores', 'tema', 'nivel', 'genero', 'visible', 'destacado', 'actualizado', 'datos'],
  Autores: ['id', 'nombre', 'rol', 'carrera', 'visible', 'usuarioId', 'actualizado', 'datos'],
  Borrados: ['tipo', 'id', 'fecha'],
  Usuarios: ['id', 'fecha', 'nombre', 'correo', 'carrera', 'avatar', 'pinHash', 'token', 'ultimoAcceso'],
  Eventos: ['id', 'fecha', 'usuarioId', 'juegoId', 'tipo', 'segundos', 'completado', 'estrellas', 'puntaje', 'clave', 'xp'],
  Solicitudes: ['id', 'fecha', 'estado', 'usuarioId', 'correo', 'nombre', 'carrera', 'semestre', 'bio', 'avatar', 'enlace', 'juegos', 'juegoNuevo', 'autorId']
};
const CLAVE_INICIAL = 'cambia-esta-clave';

/* ---------------- menú y preparación ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎮 Arcade')
    .addItem('Preparar / reparar pestañas', 'prepararHoja')
    .addItem('Cambiar clave de administración', 'cambiarClave')
    .addToUi();
}
function prepararHoja() {
  Object.keys(HOJAS).forEach(hoja);
  const cfg = hoja('Config');
  if (!valorConfig('clave_admin')) cfg.appendRow(['clave_admin', CLAVE_INICIAL, 'Cámbiala. Es la clave del panel admin.html']);
  try { SpreadsheetApp.getUi().alert('Listo. Pestañas preparadas. Recuerda cambiar la clave_admin en la pestaña Config.'); } catch (e) {}
}
function cambiarClave() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Nueva clave de administración', 'Escríbela (mínimo 6 caracteres):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const v = r.getResponseText().trim();
  if (v.length < 6) return ui.alert('Muy corta.');
  ponerConfig('clave_admin', v);
  ui.alert('Clave actualizada.');
}

/* ---------------- entradas ---------------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  let r;
  try {
    switch (p.accion) {
      case 'verificar': r = verificar(p.envioId); break;
      case 'catalogo': r = catalogo(); break;
      case 'login': r = login(p.correo, p.pinHash); break;
      case 'perfil': r = perfil(p.token); break;
      case 'ranking': r = ranking(); break;
      case 'adminDatos': r = esAdmin(p.firma) ? adminDatos() : { ok: false, error: 'clave' }; break;
      default: r = { ok: true, servicio: 'Arcade Lógico UVP', hora: new Date().toISOString() };
    }
  } catch (err) { r = { ok: false, error: String(err && err.message || err) }; }
  return responder(r, p.callback);
}

function doPost(e) {
  let d = {}, r;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return responder({ ok: false, error: 'json' }); }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    switch (d.accion) {
      case 'registro': r = registro(d); break;
      case 'eventos': r = guardarEventos(d); break;
      case 'solicitudAutor': r = solicitudAutor(d); break;
      case 'admin': r = esAdmin(d.firma) ? admin(d) : { ok: false, error: 'clave' }; break;
      default: r = { ok: false, error: 'accion desconocida' };
    }
  } catch (err) { r = { ok: false, error: String(err && err.message || err) }; }
  finally { lock.releaseLock(); }
  if (d.envioId) CacheService.getScriptCache().put('envio_' + d.envioId, JSON.stringify(r), 21600);
  return responder(r);
}

function responder(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback && /^[\w.$]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function verificar(envioId) {
  if (!envioId) return { ok: false, listo: false };
  const v = CacheService.getScriptCache().get('envio_' + envioId);
  return v ? { ok: true, listo: true, resultado: JSON.parse(v) } : { ok: true, listo: false };
}

/* ---------------- catálogo ---------------- */
function catalogo() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('catalogo');
  if (c) return JSON.parse(c);
  const juegos = filas('Juegos').map(function (f) {
    const o = parse(f.datos, {});
    o.id = f.id;
    if (f.titulo !== '') o.titulo = String(f.titulo);
    if (f.autores !== '') o.autores = String(f.autores).split(',').map(function (s) { return s.trim(); }).filter(String);
    if (f.tema !== '') o.tema = String(f.tema);
    if (f.nivel !== '') o.nivel = String(f.nivel);
    if (f.genero !== '') o.genero = String(f.genero);
    if (f.visible !== '') o.visible = bool(f.visible);
    if (f.destacado !== '') o.destacado = bool(f.destacado);
    return o;
  });
  const autores = filas('Autores').map(function (f) {
    const o = parse(f.datos, {});
    o.id = f.id;
    if (f.nombre !== '') o.nombre = String(f.nombre);
    if (f.rol !== '') o.rol = String(f.rol);
    if (f.carrera !== '') o.carrera = String(f.carrera);
    if (f.visible !== '') o.visible = bool(f.visible);
    if (f.usuarioId !== '') o.usuarioId = String(f.usuarioId);
    return o;
  });
  const b = filas('Borrados');
  const r = {
    ok: true, juegos: juegos, autores: autores,
    borrados: { juegos: b.filter(function (x) { return x.tipo === 'juego'; }).map(function (x) { return x.id; }), autores: b.filter(function (x) { return x.tipo === 'autor'; }).map(function (x) { return x.id; }) },
    stats: estadisticas()
  };
  try { cache.put('catalogo', JSON.stringify(r), 60); } catch (e) { /* demasiado grande para caché: no pasa nada */ }
  return r;
}
function estadisticas() {
  const st = {}, jug = {}, votos = {};
  filas('Eventos').forEach(function (e) {
    if (!e.juegoId || e.juegoId === '_arcade') return;
    const s = st[e.juegoId] || (st[e.juegoId] = { partidas: 0, jugadores: 0, valoracion: 0, votos: 0, minutos: 0 });
    if (e.tipo === 'sesion') {
      s.partidas++; s.minutos += Number(e.segundos || 0) / 60;
      const k = e.juegoId + '|' + e.usuarioId; if (!jug[k]) { jug[k] = 1; s.jugadores++; }
    } else if (e.tipo === 'valoracion' && Number(e.estrellas) > 0) {
      votos[e.juegoId + '|' + e.usuarioId] = Number(e.estrellas); // cuenta solo la última de cada persona
    }
  });
  const suma = {};
  Object.keys(votos).forEach(function (k) { const id = k.split('|')[0]; const s = suma[id] || (suma[id] = [0, 0]); s[0] += votos[k]; s[1]++; });
  Object.keys(suma).forEach(function (id) { const s = st[id] || (st[id] = { partidas: 0, jugadores: 0, valoracion: 0, votos: 0, minutos: 0 }); s.votos = suma[id][1]; s.valoracion = Math.round((suma[id][0] / suma[id][1]) * 10) / 10; });
  Object.keys(st).forEach(function (id) { st[id].minutos = Math.round(st[id].minutos); });
  return st;
}

/* ---------------- cuentas ---------------- */
function registro(d) {
  const correo = String(d.correo || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { ok: false, error: 'Correo inválido.' };
  if (!d.pinHash || String(d.pinHash).length < 16) return { ok: false, error: 'PIN inválido.' };
  if (filas('Usuarios').some(function (u) { return String(u.correo).toLowerCase() === correo; })) return { ok: false, error: 'Ese correo ya tiene cuenta. Inicia sesión.' };
  const u = { id: 'u-' + Utilities.getUuid().slice(0, 8), fecha: new Date(), nombre: limpiar(d.nombre, 80), correo: correo, carrera: limpiar(d.carrera, 80), avatar: limpiar(d.avatar, 8) || '🐆', pinHash: String(d.pinHash), token: Utilities.getUuid(), ultimoAcceso: new Date() };
  agregar('Usuarios', u);
  return { ok: true, token: u.token, usuario: publico(u) };
}
function login(correo, pinHash) {
  correo = String(correo || '').trim().toLowerCase();
  const sh = hoja('Usuarios'), datos = sh.getDataRange().getValues(), h = datos[0];
  const ic = h.indexOf('correo'), ip = h.indexOf('pinHash'), it = h.indexOf('token'), iu = h.indexOf('ultimoAcceso');
  for (let i = 1; i < datos.length; i++) {
    if (String(datos[i][ic]).toLowerCase() === correo) {
      if (String(datos[i][ip]) !== String(pinHash)) return { ok: false, error: 'Correo o PIN incorrectos.' };
      let token = datos[i][it];
      if (!token) { token = Utilities.getUuid(); sh.getRange(i + 1, it + 1).setValue(token); }
      sh.getRange(i + 1, iu + 1).setValue(new Date());
      const u = {}; h.forEach(function (k, j) { u[k] = datos[i][j]; });
      return { ok: true, token: token, usuario: publico(u) };
    }
  }
  return { ok: false, error: 'Correo o PIN incorrectos.' };
}
function usuarioPorToken(token) {
  if (!token) return null;
  return filas('Usuarios').filter(function (u) { return String(u.token) === String(token); })[0] || null;
}
function publico(u) { return { id: u.id, nombre: u.nombre, correo: u.correo, carrera: u.carrera, avatar: u.avatar }; }

/* ---------------- progreso ---------------- */
function guardarEventos(d) {
  const u = usuarioPorToken(d.token);
  if (!u) return { ok: false, error: 'sesion' };
  const sh = hoja('Eventos');
  const ids = {};
  const n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, 1).getValues().forEach(function (r) { ids[r[0]] = 1; });
  const nuevas = (d.eventos || []).slice(0, 200).filter(function (e) { return e && e.id && !ids[e.id]; }).map(function (e) {
    return [String(e.id), new Date(e.fecha || new Date()), u.id, limpiar(e.juegoId, 80), limpiar(e.tipo, 20), Math.max(0, Math.min(36000, Number(e.segundos || 0))),
      e.completado === true || e.completado === 'true', Math.max(0, Math.min(5, Number(e.estrellas || 0))), e.puntaje === '' || e.puntaje == null ? '' : Number(e.puntaje) || 0,
      limpiar(e.clave, 30), Math.max(0, Math.min(100, Number(e.xp || 0)))];
  });
  if (nuevas.length) sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, nuevas[0].length).setValues(nuevas);
  CacheService.getScriptCache().remove('catalogo');
  return { ok: true, guardados: nuevas.length };
}
function eventoPublico(e) {
  return { id: e.id, fecha: e.fecha instanceof Date ? e.fecha.toISOString() : e.fecha, juegoId: e.juegoId, tipo: e.tipo, segundos: Number(e.segundos || 0),
    completado: bool(e.completado), estrellas: Number(e.estrellas || 0), puntaje: e.puntaje, clave: e.clave, xp: Number(e.xp || 0) };
}
function perfil(token) {
  const u = usuarioPorToken(token);
  if (!u) return { ok: false, error: 'sesion' };
  const ev = filas('Eventos').filter(function (e) { return e.usuarioId === u.id; }).map(eventoPublico);
  return { ok: true, usuario: publico(u), eventos: ev };
}
/* Misma fórmula que assets/nucleo.js → calcular() */
function xpDe(eventos) {
  eventos.sort(function (a, b) { return String(a.fecha).localeCompare(String(b.fecha)); });
  const por = {}; let xp = 0;
  eventos.forEach(function (e) {
    const j = por[e.juegoId] || (por[e.juegoId] = { c: false, v: false, p: 0 });
    if (e.tipo === 'sesion') {
      j.p++;
      if (e.segundos >= 30) xp += 10 + Math.min(15, Math.floor(e.segundos / 60));
      if (e.completado) { xp += j.c ? 20 : 100; j.c = true; }
    } else if (e.tipo === 'valoracion') { if (!j.v) { xp += 5; j.v = true; } }
    else if (e.tipo === 'secreto') xp += Number(e.xp || 0);
  });
  return { xp: xp, juegos: Object.keys(por).filter(function (k) { return por[k].p > 0; }).length };
}
const NIVELES_XP = [0, 100, 250, 500, 900, 1400, 2000, 2800, 3800, 5000];
function ranking() {
  const cache = CacheService.getScriptCache(); const c = cache.get('ranking'); if (c) return JSON.parse(c);
  const porUsuario = {};
  filas('Eventos').forEach(function (e) { (porUsuario[e.usuarioId] = porUsuario[e.usuarioId] || []).push(eventoPublico(e)); });
  const lista = filas('Usuarios').map(function (u) {
    const r = xpDe(porUsuario[u.id] || []);
    let nivel = 1; NIVELES_XP.forEach(function (t, i) { if (r.xp >= t) nivel = i + 1; });
    const p = String(u.nombre || '').trim().split(/\s+/);
    return { id: u.id, alias: p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''), avatar: u.avatar, xp: r.xp, nivel: nivel, juegos: r.juegos };
  }).filter(function (x) { return x.xp > 0; }).sort(function (a, b) { return b.xp - a.xp; }).slice(0, 100);
  const r = { ok: true, ranking: lista };
  cache.put('ranking', JSON.stringify(r), 120);
  return r;
}

/* ---------------- autores ---------------- */
function solicitudAutor(d) {
  const u = usuarioPorToken(d.token);
  if (!u) return { ok: false, error: 'Tu sesión expiró. Vuelve a entrar.' };
  const x = d.datos || {};
  agregar('Solicitudes', { id: 's-' + Utilities.getUuid().slice(0, 8), fecha: new Date(), estado: 'pendiente', usuarioId: u.id, correo: u.correo,
    nombre: limpiar(x.nombre, 80), carrera: limpiar(x.carrera, 80), semestre: limpiar(x.semestre, 40), bio: limpiar(x.bio, 400), avatar: limpiar(x.avatar, 8),
    enlace: limpiar(x.enlace, 300), juegos: (x.juegos || []).slice(0, 40).join(','), juegoNuevo: x.juegoNuevo ? JSON.stringify(x.juegoNuevo).slice(0, 2000) : '', autorId: '' });
  return { ok: true };
}

/* ---------------- administración ---------------- */
function esAdmin(firma) {
  const clave = valorConfig('clave_admin') || CLAVE_INICIAL;
  return !!firma && firma === sha256('arcade-admin|' + clave);
}
function admin(d) {
  if (d.op === 'guardar') {
    (d.juegos || []).forEach(function (j) {
      upsert('Juegos', j.id, { id: j.id, titulo: j.titulo || '', autores: (j.autores || []).join(','), tema: j.tema || '', nivel: j.nivel || '', genero: j.genero || '',
        visible: j.visible !== false, destacado: !!j.destacado, actualizado: new Date(), datos: JSON.stringify(j) });
      quitarBorrado('juego', j.id);
    });
    (d.autores || []).forEach(function (a) {
      upsert('Autores', a.id, { id: a.id, nombre: a.nombre || '', rol: a.rol || '', carrera: a.carrera || '', visible: a.visible !== false, usuarioId: a.usuarioId || '', actualizado: new Date(), datos: JSON.stringify(a) });
      quitarBorrado('autor', a.id);
    });
    const b = d.borrar || {};
    (b.juegos || []).forEach(function (id) { borrarFila('Juegos', id); agregar('Borrados', { tipo: 'juego', id: id, fecha: new Date() }); });
    (b.autores || []).forEach(function (id) { borrarFila('Autores', id); agregar('Borrados', { tipo: 'autor', id: id, fecha: new Date() }); });
    CacheService.getScriptCache().remove('catalogo');
    return { ok: true };
  }
  if (d.op === 'resolverSolicitud') {
    const sh = hoja('Solicitudes'), v = sh.getDataRange().getValues(), h = v[0];
    for (let i = 1; i < v.length; i++) if (v[i][0] === d.id) {
      sh.getRange(i + 1, h.indexOf('estado') + 1).setValue(d.estado === 'aprobada' ? 'aprobada' : 'rechazada');
      sh.getRange(i + 1, h.indexOf('autorId') + 1).setValue(d.autorId || '');
      return { ok: true };
    }
    return { ok: false, error: 'Solicitud no encontrada.' };
  }
  return { ok: false, error: 'operación desconocida' };
}
function adminDatos() {
  const ev = filas('Eventos');
  const hoy = new Date(); const dias = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(hoy); d.setDate(d.getDate() - i); dias.push({ k: Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'), dia: Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM'), partidas: 0 }); }
  const idx = {}; dias.forEach(function (d, i) { idx[d.k] = i; });
  ev.forEach(function (e) { if (e.tipo !== 'sesion' || !(e.fecha instanceof Date)) return; const k = Utilities.formatDate(e.fecha, Session.getScriptTimeZone(), 'yyyy-MM-dd'); if (idx[k] != null) dias[idx[k]].partidas++; });
  const sol = filas('Solicitudes').map(function (s) {
    return { id: s.id, fecha: s.fecha instanceof Date ? s.fecha.toISOString() : s.fecha, estado: s.estado, usuarioId: s.usuarioId, correo: s.correo, nombre: s.nombre, carrera: s.carrera, semestre: s.semestre,
      bio: s.bio, avatar: s.avatar, enlace: s.enlace, juegos: String(s.juegos || '').split(',').filter(String), juegoNuevo: parse(s.juegoNuevo, null), autorId: s.autorId };
  });
  return { ok: true, solicitudes: sol, usuarios: Math.max(0, hoja('Usuarios').getLastRow() - 1), eventos: ev.length, porDia: dias.map(function (d) { return { dia: d.dia, partidas: d.partidas }; }) };
}

/* ---------------- utilidades de hoja ---------------- */
function hoja(nombre) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, HOJAS[nombre].length).setValues([HOJAS[nombre]]).setFontWeight('bold').setBackground('#4a176d').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    if (nombre === 'Config') sh.appendRow(['clave_admin', CLAVE_INICIAL, 'Cámbiala. Es la clave del panel admin.html']);
  }
  return sh;
}
function filas(nombre) {
  const sh = hoja(nombre), v = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  const h = v[0];
  return v.slice(1).filter(function (r) { return r[0] !== ''; }).map(function (r) { const o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); return o; });
}
function agregar(nombre, obj) { hoja(nombre).appendRow(HOJAS[nombre].map(function (k) { return obj[k] == null ? '' : obj[k]; })); }
function upsert(nombre, id, obj) {
  const sh = hoja(nombre), v = sh.getDataRange().getValues();
  const fila = HOJAS[nombre].map(function (k) { return obj[k] == null ? '' : obj[k]; });
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) { sh.getRange(i + 1, 1, 1, fila.length).setValues([fila]); return; }
  sh.appendRow(fila);
}
function borrarFila(nombre, id) {
  const sh = hoja(nombre), v = sh.getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === String(id)) sh.deleteRow(i + 1);
}
function quitarBorrado(tipo, id) {
  const sh = hoja('Borrados'), v = sh.getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) if (v[i][0] === tipo && String(v[i][1]) === String(id)) sh.deleteRow(i + 1);
}
function valorConfig(clave) { const f = filas('Config').filter(function (r) { return r.clave === clave; })[0]; return f ? String(f.valor) : ''; }
function ponerConfig(clave, valor) {
  const sh = hoja('Config'), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === clave) { sh.getRange(i + 1, 2).setValue(valor); return; }
  sh.appendRow([clave, valor, '']);
}
function sha256(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function parse(t, d) { try { return t ? JSON.parse(t) : d; } catch (e) { return d; } }
function bool(v) { return v === true || String(v).toLowerCase() === 'true' || String(v).toLowerCase() === 'sí' || String(v).toLowerCase() === 'si' || v === 1; }
function limpiar(v, max) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, max || 200); }
