/* =====================================================================
   ARCADE LÓGICO UVP · núcleo compartido (sitio, reproductor y admin)
   - Conexión con Apps Script sin CORS: POST no-cors + verificación JSONP
   - Catálogo: semilla (catalogo.js) + cambios guardados en la hoja
   - Sesión, progreso, XP, niveles e insignias
   ===================================================================== */
(function () {
  "use strict";
  const CFG = window.ARCADE_CONFIG || {};
  const URL_API = String(CFG.APPS_SCRIPT_URL || "");
  const DEMO = !/^https:\/\/script\.google(usercontent)?\.com\//.test(URL_API);
  const P = "alu_";

  /* ---------------- utilidades ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmtMin = (seg) => { seg = Math.round(seg || 0); if (seg < 60) return seg + " s"; const m = Math.round(seg / 60); return m < 60 ? m + " min" : (m / 60).toFixed(1).replace(".0", "") + " h"; };
  const fmtFecha = (iso) => { try { return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } };

  const store = {
    get(k, d) { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* almacenamiento lleno o bloqueado */ } },
    del(k) { try { localStorage.removeItem(P + k); } catch (e) {} }
  };

  async function sha256(texto) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Respaldo (archivo abierto sin https): solo sirve en modo demo.
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < texto.length; i++) { h1 = Math.imul(h1 ^ texto.charCodeAt(i), 16777619); h2 = Math.imul(h2 + texto.charCodeAt(i), 2246822519); }
    return "x" + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }
  const hashPin = (correo, pin) => sha256("arcade-uvp|" + norm(correo) + "|" + String(pin).trim());

  /* ---------------- Apps Script ---------------- */
  function jsonp(params, timeout = 15000) {
    return new Promise((resolve, reject) => {
      if (DEMO) return reject(new Error("demo"));
      const cb = "__arcade" + Date.now().toString(36) + Math.floor(Math.random() * 1e6);
      const q = new URLSearchParams(Object.assign({}, params, { callback: cb, _: Date.now() }));
      const s = document.createElement("script");
      const t = setTimeout(() => { limpiar(); reject(new Error("tiempo")); }, timeout);
      function limpiar() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = (data) => { limpiar(); resolve(data); };
      s.onerror = () => { limpiar(); reject(new Error("red")); };
      s.src = URL_API + (URL_API.includes("?") ? "&" : "?") + q.toString();
      document.head.appendChild(s);
    });
  }
  async function post(payload) {
    if (DEMO) throw new Error("demo");
    const body = JSON.stringify(payload);
    await fetch(URL_API, { method: "POST", mode: "no-cors", keepalive: body.length < 60000, headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
  }
  /* Envía y confirma de verdad: el servidor guarda el resultado de cada envioId. */
  async function enviar(payload, intentos = 6) {
    payload.envioId = payload.envioId || uid();
    await post(payload);
    for (let i = 0; i < intentos; i++) {
      await sleep(i === 0 ? 900 : 1200 + i * 400);
      try {
        const r = await jsonp({ accion: "verificar", envioId: payload.envioId }, 10000);
        if (r && r.listo) return r.resultado || { ok: true };
      } catch (e) { /* reintenta */ }
    }
    throw new Error("No se pudo confirmar el envío. Revisa tu conexión e inténtalo de nuevo.");
  }

  /* ---------------- catálogo ---------------- */
  let CAT = null;
  const base = () => JSON.parse(JSON.stringify(window.ARCADE_CATALOGO || { juegos: [], autores: [] }));
  function aplicarCambios(cat, cambios) {
    if (!cambios) return cat;
    const porId = (lista) => new Map(lista.map((x) => [x.id, x]));
    const J = porId(cat.juegos), A = porId(cat.autores);
    (cambios.juegos || []).forEach((j) => { if (j && j.id) J.set(j.id, Object.assign({}, J.get(j.id) || {}, j)); });
    (cambios.autores || []).forEach((a) => { if (a && a.id) A.set(a.id, Object.assign({}, A.get(a.id) || {}, a)); });
    (cambios.borrados && cambios.borrados.juegos || []).forEach((id) => J.delete(id));
    (cambios.borrados && cambios.borrados.autores || []).forEach((id) => A.delete(id));
    cat.juegos = Array.from(J.values());
    cat.autores = Array.from(A.values());
    return cat;
  }
  function completar(cat) {
    cat.juegos.forEach((j, i) => {
      j.autores = Array.isArray(j.autores) ? j.autores : String(j.autores || "").split(",").map((s) => s.trim()).filter(Boolean);
      j.conceptos = Array.isArray(j.conceptos) ? j.conceptos : String(j.conceptos || "").split(/[\s,]+/).filter(Boolean);
      j.visible = j.visible !== false && j.visible !== "false";
      j.destacado = j.destacado === true || j.destacado === "true";
      j.orden = Number(j.orden || i + 1);
      j.stats = (cat.stats && cat.stats[j.id]) || j.stats || { partidas: 0, jugadores: 0, valoracion: 0, votos: 0, minutos: 0 };
    });
    cat.autores.forEach((a) => { a.visible = a.visible !== false && a.visible !== "false"; });
    cat.juegos.sort((a, b) => a.orden - b.orden);
    cat.autorPorId = new Map(cat.autores.map((a) => [a.id, a]));
    cat.juegoPorId = new Map(cat.juegos.map((j) => [j.id, j]));
    cat.juegosDe = (autorId) => cat.juegos.filter((j) => j.visible && j.autores.includes(autorId));
    cat.visibles = () => cat.juegos.filter((j) => j.visible);
    return cat;
  }
  async function cargarCatalogo(opts = {}) {
    if (CAT && !opts.fresco) return CAT;
    let cat = base();
    if (DEMO) {
      cat = aplicarCambios(cat, store.get("demo_cambios", null));
      cat.stats = demoStats();
      cat.fuente = "demo";
    } else {
      try {
        const r = await jsonp({ accion: "catalogo" });
        if (r && r.ok) { cat = aplicarCambios(cat, r); cat.stats = r.stats || {}; cat.fuente = "hoja"; store.set("cache_cat", r); }
      } catch (e) {
        const c = store.get("cache_cat", null);
        if (c) { cat = aplicarCambios(cat, c); cat.stats = c.stats || {}; }
        cat.fuente = "sin-conexion";
      }
    }
    CAT = completar(cat);
    return CAT;
  }
  function demoStats() {
    // En demo, las estadísticas salen del progreso de las cuentas de este navegador.
    const st = {};
    const usuarios = store.get("demo_usuarios", []);
    const listas = usuarios.map((u) => store.get("eventos_" + u.id, [])).concat([store.get("eventos_invitado", [])]);
    listas.forEach((evs, ui) => {
      const vistos = new Set();
      evs.forEach((e) => {
        const s = st[e.juegoId] || (st[e.juegoId] = { partidas: 0, jugadores: 0, valoracion: 0, votos: 0, minutos: 0, _suma: 0 });
        if (e.tipo === "sesion") { s.partidas++; s.minutos += (e.segundos || 0) / 60; if (!vistos.has(e.juegoId)) { vistos.add(e.juegoId); s.jugadores++; } }
        if (e.tipo === "valoracion" && e.estrellas) { s.votos++; s._suma += Number(e.estrellas); s.valoracion = s._suma / s.votos; }
      });
    });
    return st;
  }

  /* ---------------- sesión ---------------- */
  const sesion = () => store.get("sesion", null);
  const usuario = () => (sesion() || {}).usuario || null;
  const claveEventos = () => "eventos_" + ((usuario() || {}).id || "invitado");

  async function registrar({ nombre, correo, pin, carrera, avatar }) {
    correo = norm(correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error("Escribe un correo válido.");
    if (!/^\d{4,6}$/.test(String(pin))) throw new Error("El PIN debe tener de 4 a 6 números.");
    if (String(nombre).trim().length < 3) throw new Error("Escribe tu nombre.");
    const pinHash = await hashPin(correo, pin);
    let r;
    if (DEMO) {
      const us = store.get("demo_usuarios", []);
      if (us.some((u) => u.correo === correo)) throw new Error("Ese correo ya tiene cuenta. Inicia sesión.");
      const u = { id: "u-" + uid().slice(0, 8), nombre: String(nombre).trim(), correo, carrera: carrera || "", avatar: avatar || "🐆", pinHash, creado: new Date().toISOString() };
      us.push(u); store.set("demo_usuarios", us);
      r = { ok: true, token: "demo-" + u.id, usuario: u };
    } else {
      r = await enviar({ accion: "registro", nombre: String(nombre).trim(), correo, pinHash, carrera: carrera || "", avatar: avatar || "🐆" });
    }
    if (!r.ok) throw new Error(r.error || "No se pudo crear la cuenta.");
    iniciar(r);
    return r.usuario;
  }
  async function entrar({ correo, pin }) {
    correo = norm(correo);
    const pinHash = await hashPin(correo, pin);
    let r;
    if (DEMO) {
      const u = store.get("demo_usuarios", []).find((x) => x.correo === correo);
      r = u && u.pinHash === pinHash ? { ok: true, token: "demo-" + u.id, usuario: u } : { ok: false, error: "Correo o PIN incorrectos." };
    } else {
      r = await jsonp({ accion: "login", correo, pinHash });
    }
    if (!r || !r.ok) throw new Error((r && r.error) || "Correo o PIN incorrectos.");
    iniciar(r);
    if (!DEMO) await sincronizarPerfil();
    return r.usuario;
  }
  function iniciar(r) {
    const u = Object.assign({}, r.usuario); delete u.pinHash;
    // El progreso jugado como invitado se transfiere a la cuenta nueva.
    const inv = store.get("eventos_invitado", []);
    store.set("sesion", { token: r.token, usuario: u });
    if (inv.length) {
      const mios = store.get("eventos_" + u.id, []);
      const ids = new Set(mios.map((e) => e.id));
      const nuevos = inv.filter((e) => !ids.has(e.id));
      store.set("eventos_" + u.id, mios.concat(nuevos));
      store.del("eventos_invitado");
      if (!DEMO) nuevos.forEach((e) => pendientes.agregar(e));
    }
    document.dispatchEvent(new CustomEvent("arcade:sesion"));
  }
  function salir() { store.del("sesion"); document.dispatchEvent(new CustomEvent("arcade:sesion")); }
  async function sincronizarPerfil() {
    const s = sesion(); if (!s || DEMO) return;
    try {
      const r = await jsonp({ accion: "perfil", token: s.token });
      if (r && r.ok) {
        const locales = store.get(claveEventos(), []);
        const ids = new Set((r.eventos || []).map((e) => e.id));
        const sinSubir = locales.filter((e) => !ids.has(e.id));
        store.set(claveEventos(), (r.eventos || []).concat(sinSubir));
        if (r.usuario) store.set("sesion", { token: s.token, usuario: Object.assign({}, s.usuario, r.usuario) });
        sinSubir.forEach((e) => pendientes.agregar(e));
        pendientes.vaciar();
      } else if (r && r.error === "sesion") { salir(); }
    } catch (e) { /* sin conexión: seguimos con lo local */ }
  }

  /* ---------------- progreso ---------------- */
  const pendientes = {
    agregar(e) { const l = store.get("pendientes", []); if (!l.some((x) => x.id === e.id)) { l.push(e); store.set("pendientes", l); } },
    async vaciar() {
      const s = sesion(); if (!s || DEMO) return;
      const l = store.get("pendientes", []); if (!l.length) return;
      try { await post({ accion: "eventos", token: s.token, eventos: l, envioId: uid() }); store.set("pendientes", []); } catch (e) { /* se intenta después */ }
    }
  };
  function registrarEvento(ev) {
    const e = Object.assign({ id: uid(), fecha: new Date().toISOString() }, ev);
    const l = store.get(claveEventos(), []); l.push(e); store.set(claveEventos(), l);
    if (!DEMO && sesion()) { pendientes.agregar(e); pendientes.vaciar(); }
    return e;
  }
  const eventos = () => store.get(claveEventos(), []);

  const NIVELES = [
    [0, "Novato", "🥚"], [100, "Aprendiz de ¬", "🐣"], [250, "Explorador ∧", "🧭"], [500, "Viajero ∨", "🚀"], [900, "Condicional →", "⚙️"],
    [1400, "Bicondicional ↔", "🔁"], [2000, "Tablista", "📊"], [2800, "Lógico", "🧠"], [3800, "Maestro Booleano", "🎓"], [5000, "Leyenda UVP", "🐆"]
  ];
  function calcular(evs, cat) {
    evs = (evs || []).slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    const por = {}; let xp = 0, segundos = 0, valoraciones = 0, completados = 0, sesiones = 0;
    const dias = new Set(); let nocturno = false; const log = [];
    evs.forEach((e) => {
      const j = por[e.juegoId] || (por[e.juegoId] = { partidas: 0, segundos: 0, completado: false, estrellas: 0, mejor: null, ultima: null });
      let gana = 0;
      if (e.tipo === "sesion") {
        sesiones++; j.partidas++; j.segundos += Number(e.segundos || 0); segundos += Number(e.segundos || 0); j.ultima = e.fecha;
        if (e.segundos >= 30) gana += 10 + Math.min(15, Math.floor(e.segundos / 60));
        if (e.completado === true || e.completado === "true") { gana += j.completado ? 20 : 100; if (!j.completado) completados++; j.completado = true; }
        if (e.puntaje != null && e.puntaje !== "" && !isNaN(e.puntaje)) j.mejor = Math.max(j.mejor == null ? -Infinity : j.mejor, Number(e.puntaje));
        const d = new Date(e.fecha); if (!isNaN(d)) { dias.add(d.toISOString().slice(0, 10)); if (d.getHours() >= 22 || d.getHours() < 5) nocturno = true; }
      } else if (e.tipo === "valoracion") {
        if (!j.estrellas) { gana += 5; valoraciones++; }
        j.estrellas = Number(e.estrellas || 0);
      } else if (e.tipo === "secreto") { gana += Number(e.xp || 0); }
      xp += gana;
      if (gana) log.push({ e, gana });
    });
    let nivel = 0; NIVELES.forEach((n, i) => { if (xp >= n[0]) nivel = i; });
    const sig = NIVELES[nivel + 1];
    const actual = NIVELES[nivel];
    const prog = sig ? (xp - actual[0]) / (sig[0] - actual[0]) : 1;
    const jugados = Object.keys(por).filter((id) => por[id].partidas > 0);
    let racha = 0; { let d = new Date(); for (let i = 0; i < 400; i++) { const k = d.toISOString().slice(0, 10); if (dias.has(k)) { racha++; d.setDate(d.getDate() - 1); } else if (i === 0) { d.setDate(d.getDate() - 1); } else break; } }
    const res = { xp, nivel: nivel + 1, nombreNivel: actual[1], iconoNivel: actual[2], siguiente: sig ? sig[0] : null, progreso: Math.max(0, Math.min(1, prog)),
      porJuego: por, jugados, segundos, valoraciones, completados, sesiones, racha, nocturno, log: log.reverse(), secretos: evs.filter((e) => e.tipo === "secreto").map((e) => e.clave) };
    res.insignias = INSIGNIAS.map((b) => Object.assign({}, b, { ok: !!b.si(res, cat) }));
    return res;
  }
  const temasDe = (r, cat) => new Set(r.jugados.map((id) => (cat.juegoPorId.get(id) || {}).tema).filter(Boolean));
  const conceptosDe = (r, cat) => { const s = new Set(); r.jugados.forEach((id) => ((cat.juegoPorId.get(id) || {}).conceptos || []).forEach((c) => s.add(c))); return s; };
  const INSIGNIAS = [
    { id: "primer", icono: "🕹️", nombre: "Primer cartucho", desc: "Juega tu primer juego.", si: (r) => r.jugados.length >= 1 },
    { id: "explorador", icono: "🧭", nombre: "Explorador", desc: "Prueba 5 juegos distintos.", si: (r) => r.jugados.length >= 5 },
    { id: "coleccionista", icono: "💾", nombre: "Coleccionista", desc: "Prueba 15 juegos distintos.", si: (r) => r.jugados.length >= 15 },
    { id: "todos", icono: "🏛️", nombre: "Biblioteca completa", desc: "Prueba todos los juegos del arcade.", si: (r, c) => c && r.jugados.length >= c.visibles().length && c.visibles().length > 0 },
    { id: "completista", icono: "🏁", nombre: "Completista", desc: "Termina 5 juegos.", si: (r) => r.completados >= 5 },
    { id: "maraton", icono: "⏱️", nombre: "Maratón lógico", desc: "Acumula 60 minutos de juego.", si: (r) => r.segundos >= 3600 },
    { id: "critico", icono: "⭐", nombre: "Crítico", desc: "Valora 5 juegos.", si: (r) => r.valoraciones >= 5 },
    { id: "multitema", icono: "🗺️", nombre: "Multitemático", desc: "Juega en 4 temas diferentes.", si: (r, c) => c && temasDe(r, c).size >= 4 },
    { id: "conectivos", icono: "🔣", nombre: "Domador de conectivos", desc: "Juega con ¬ ∧ ∨ → ↔ y ⊕.", si: (r, c) => c && ["¬", "∧", "∨", "→", "↔", "⊕"].every((s) => conceptosDe(r, c).has(s)) },
    { id: "conjuntos", icono: "⭕", nombre: "Conjuntista", desc: "Juega un juego de teoría de conjuntos.", si: (r, c) => c && temasDe(r, c).has("Teoría de conjuntos") },
    { id: "racha", icono: "🔥", nombre: "En racha", desc: "Juega 3 días seguidos.", si: (r) => r.racha >= 3 },
    { id: "buho", icono: "🦉", nombre: "Búho nocturno", desc: "Juega después de las 10 de la noche.", si: (r) => r.nocturno },
    { id: "fan", icono: "💜", nombre: "Fan de autor", desc: "Juega 3 juegos de una misma persona.", si: (r, c) => { if (!c) return false; const n = {}; r.jugados.forEach((id) => ((c.juegoPorId.get(id) || {}).autores || []).forEach((a) => (n[a] = (n[a] || 0) + 1))); return Object.values(n).some((v) => v >= 3); } },
    { id: "konami", icono: "👾", nombre: "Código secreto", desc: "Descubre el truco escondido del arcade.", si: (r) => r.secretos.includes("konami") }
  ];

  /* ---------------- interfaz compartida ---------------- */
  function toast(titulo, texto, icono = "✨", clase = "") {
    let box = $(".toasts"); if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    const t = document.createElement("div"); t.className = "toast " + clase;
    t.innerHTML = `<span class="t-ic">${icono}</span><div><b>${esc(titulo)}</b>${texto ? `<span>${esc(texto)}</span>` : ""}</div>`;
    box.appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, 3800);
  }
  function confeti(n = 90) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = document.createElement("div"); c.className = "confetti";
    const colores = ["#f6c646", "#f27b35", "#c41d65", "#7425a5", "#3ddc84", "#8fb8ff"];
    for (let i = 0; i < n; i++) { const p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = colores[i % colores.length]; p.style.animationDuration = 1.6 + Math.random() * 1.8 + "s"; p.style.animationDelay = Math.random() * .5 + "s"; p.style.transform = `rotate(${Math.random() * 360}deg)`; c.appendChild(p); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
  let AC = null;
  function bip(tipo = "tap") {
    if (!store.get("sonido", false)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const notas = { tap: [660], coin: [988, 1319], up: [523, 659, 784, 1047], err: [220, 180] }[tipo] || [660];
      notas.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.05, AC.currentTime + i * .08); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + i * .08 + .12); o.connect(g).connect(AC.destination); o.start(AC.currentTime + i * .08); o.stop(AC.currentTime + i * .08 + .13); });
    } catch (e) {}
  }
  const SIMBOLOS = "¬∧∨→↔⊕VFpqr";
  function cartucho(j, opts = {}) {
    const art = j.portada ? `<img class="art" src="${esc(j.portada)}" alt="" loading="lazy">` : `<div class="pattern" aria-hidden="true">${(j.conceptos.join("") || SIMBOLOS).repeat(14)}</div>`;
    const st = [];
    if (opts.sticker !== false) { if (j.destacado) st.push('<span class="gold">★ Top</span>'); st.push(`<span>${esc(j.nivel || "")}</span>`); }
    const tag = opts.href === false ? "div" : "a";
    const href = opts.href === false ? "" : ` href="${esc(opts.href || "#/juego/" + j.id)}"`;
    return `<${tag} class="cart${opts.locked ? " locked" : ""}"${href} style="--c1:${esc(j.color1 || "#7425a5")};--c2:${esc(j.color2 || "#f27b35")}" ${opts.label ? `aria-label="${esc(opts.label)}"` : 'aria-hidden="true" tabindex="-1"'}>
      <div class="cart-label">${art}<div class="glow"></div>${j.portada ? "" : `<span class="emoji">${esc(j.emoji || "🎮")}</span>`}
      <div class="sticker">${st.join("")}</div>${j.portada ? "" : `<p class="logo">${esc(j.titulo)}</p>`}<div class="shine"></div></div>
      <span class="screw l"></span><span class="screw r"></span>${opts.played ? '<span class="played-badge" title="Ya lo jugaste">✓</span>' : ""}</${tag}>`;
  }
  function avatar(a, cls = "") {
    const contenido = a && a.foto ? `<img src="${esc(a.foto)}" alt="" loading="lazy">` : esc((a && a.avatar) || "👤");
    return `<span class="avatar ${cls}" style="--ac:${esc((a && a.color) || "#7425a5")}">${contenido}</span>`;
  }

  window.Arcade = {
    CFG, DEMO, URL_API, $, $$, esc, uid, norm, slug, sleep, fmtMin, fmtFecha, store, sha256,
    api: { jsonp, post, enviar },
    cargarCatalogo, aplicarCambios, base,
    sesion, usuario, registrar, entrar, salir, sincronizarPerfil, pendientes,
    registrarEvento, eventos, calcular, NIVELES, INSIGNIAS,
    toast, confeti, bip, cartucho, avatar
  };
})();
