/* =====================================================================
   ARCADE LÓGICO UVP · sitio público (enrutador por #hash, sin servidor)
   Rutas: #/  #/explorar  #/juego/:id  #/autores  #/autor/:id
          #/perfil  #/ranking  #/crear
   ===================================================================== */
(function () {
  "use strict";
  const A = window.Arcade;
  const { $, $$, esc } = A;
  const view = $("#view");
  let CAT = null;

  const TEMAS = {
    "Valor de verdad": { sy: "V|F", g: "linear-gradient(135deg,#7425a5,#c41d65)" },
    "Tablas de verdad": { sy: "⊞", g: "linear-gradient(135deg,#c41d65,#f27b35)" },
    "Conectivos lógicos": { sy: "∧∨", g: "linear-gradient(135deg,#166534,#2a9d68 60%,#7425a5)" },
    "Formalización": { sy: "Aa→", g: "linear-gradient(135deg,#4a176d,#1d4ed8)" },
    "Validez de argumentos": { sy: "∴", g: "linear-gradient(135deg,#0f766e,#22d3ee)" },
    "Leyes lógicas": { sy: "¬∧", g: "linear-gradient(135deg,#1d4ed8,#93c5fd)" },
    "Compuertas lógicas": { sy: "1|0", g: "linear-gradient(135deg,#0f172a,#38bdf8)" },
    "Teoría de conjuntos": { sy: "∪∩", g: "linear-gradient(135deg,#7e22ce,#f0abfc)" }
  };
  const temaInfo = (t) => TEMAS[t] || { sy: "◆", g: "linear-gradient(135deg,#7425a5,#f27b35)" };
  const familia = (g) => { const f = String(g || "Otro").split("·")[0].trim(); return f === "Escape" ? "Escape room" : f; };
  const nombresAutores = (j) => j.autores.map((id) => (CAT.autorPorId.get(id) || {}).nombre).filter(Boolean);
  const porAutores = (j) => { const n = nombresAutores(j); return n.length ? n.join(", ") : "Autor por confirmar"; };
  const stars = (v) => v ? `<span class="rating" title="${v.toFixed(1)} de 5">★ ${v.toFixed(1)}</span>` : "";
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>'
  };

  /* ------------------------------------------------------------ */
  function progreso() { return A.calcular(A.eventos(), CAT); }
  function tarjeta(j, i, prog) {
    const jugado = prog && prog.porJuego[j.id] && prog.porJuego[j.id].partidas > 0;
    return `<a class="game-card" href="#/juego/${esc(j.id)}" style="--i:${i}" aria-label="${esc(j.titulo)}, de ${esc(porAutores(j))}">
      ${A.cartucho(j, { href: false, played: jugado })}
      <div><h3>${esc(j.titulo)}</h3><p class="by">${esc(porAutores(j))}</p>
      <div class="meta"><span class="tag lv-${esc(j.nivel)}">${esc(j.nivel)}</span><span class="tag">${esc(familia(j.genero))}</span>${stars(j.stats.valoracion)}</div></div></a>`;
  }
  function fila(j, i, prog) {
    const jugado = prog && prog.porJuego[j.id] && prog.porJuego[j.id].partidas > 0;
    return `<a class="row-card" href="#/juego/${esc(j.id)}" style="--i:${i}">
      ${A.cartucho(j, { href: false, sticker: false, played: jugado })}
      <div><h3>${esc(j.titulo)}</h3><p>${esc(porAutores(j))} · ${esc(j.resumen)}</p>
      <div class="game-card"><div class="meta"><span class="tag lv-${esc(j.nivel)}">${esc(j.nivel)}</span><span class="tag">${esc(j.tema)}</span><span class="tag">${esc(familia(j.genero))}</span><span class="tag">👥 ${esc(j.jugadores)}</span>${j.requiereInternet ? '<span class="tag net">🌐 Internet</span>' : ""}</div></div></div>
      <span class="button button-primary button-sm">${ICON.play} Jugar</span></a>`;
  }
  function seccion(kicker, titulo, lead, extra = "") {
    return `<div class="section-head"><div><span class="kicker">${kicker}</span><h2 class="title">${titulo}</h2>${lead ? `<p class="lead">${lead}</p>` : ""}</div>${extra}</div>`;
  }
  function aleatorio() { const v = CAT.visibles(); return v[Math.floor(Math.random() * v.length)]; }

  /* ---------------------------- INICIO ---------------------------- */
  function vInicio() {
    const v = CAT.visibles();
    const prog = progreso();
    const dest = v.filter((j) => j.destacado).concat(v.filter((j) => !j.destacado)).slice(0, 12);
    const stage = (dest.length ? dest : v).slice(0, 3);
    const totPartidas = Object.values(CAT.stats || {}).reduce((s, x) => s + (x.partidas || 0), 0);
    const autoresCon = CAT.autores.filter((a) => a.visible && CAT.juegosDe(a.id).length);
    const recientes = Object.entries(prog.porJuego).filter(([id, p]) => p.partidas && CAT.juegoPorId.get(id)).sort((a, b) => String(b[1].ultima).localeCompare(String(a[1].ultima))).slice(0, 6).map(([id]) => CAT.juegoPorId.get(id));
    const temasCount = {}; v.forEach((j) => (temasCount[j.tema] = (temasCount[j.tema] || 0) + 1));
    const sh = autoresCon.slice().sort(() => Math.random() - .5).slice(0, 8);
    const u = A.usuario();
    return `
    <section class="hero">
      <div class="aurora" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="wrap hero-grid">
        <div>
          <span class="eyebrow">${esc(A.CFG.materia || "Lógica")} · ${esc(A.CFG.generacion || "")}</span>
          <h1><span class="shine">Aprende lógica</span><br><span class="grad">jugando</span> lo que tus compañeros crearon.</h1>
          <p class="hero-lead">Una biblioteca de videojuegos educativos diseñados por estudiantes de la UVP: escapes, duelos, plataformas, juegos de mesa y RPG para dominar tablas de verdad, conectivos, conjuntos y argumentos. Inicia sesión, juega y sube de nivel.</p>
          <div class="hero-actions">
            <a class="button button-primary button-lg" href="#/explorar">${ICON.play} Explorar cartuchos</a>
            <button class="button button-ghost button-lg" type="button" data-random>${ICON.dice} Sorpréndeme</button>
          </div>
          <div class="hero-stats">
            <div class="stat"><strong data-count="${v.length}">0</strong><small>Juegos</small></div>
            <div class="stat"><strong data-count="${autoresCon.length}">0</strong><small>Autores</small></div>
            <div class="stat"><strong data-count="${Object.keys(temasCount).length}">0</strong><small>Temas</small></div>
            <div class="stat"><strong data-count="${totPartidas}">0</strong><small>Partidas</small></div>
          </div>
        </div>
        <div class="stage" aria-hidden="true" id="stage">
          ${stage.map((j) => A.cartucho(j, { href: "#/juego/" + j.id })).join("")}
          <div class="stage-glow"></div><div class="insert">▶ INSERT CARTRIDGE</div>
        </div>
      </div>
    </section>

    ${recientes.length ? `<section class="block" style="padding-top:20px"><div class="wrap">
      ${seccion("Tu partida guardada", u ? `Sigue jugando, ${esc(u.nombre.split(" ")[0])}` : "Sigue jugando", "", `<a class="link-more" href="#/perfil">Ver mi progreso <i>→</i></a>`)}
      <div class="shelf">${recientes.map((j, i) => tarjeta(j, i, prog)).join("")}</div><div class="shelf-floor"></div></div></section>` : ""}

    <section class="block bg-band"><div class="wrap">
      ${seccion("Destacados", "El estante de la semana", "Los cartuchos más completos del arcade: historia, niveles, tienda, multijugador… desliza y elige.", `<a class="link-more" href="#/explorar">Ver los ${v.length} juegos <i>→</i></a>`)}
      <div class="shelf">${dest.map((j, i) => tarjeta(j, i, prog)).join("")}</div><div class="shelf-floor"></div>
    </div></section>

    <section class="block"><div class="wrap">
      ${seccion("Explora por tema", "¿Qué quieres dominar hoy?", "Cada juego está clasificado por el contenido de lógica que practica. Toca un tema para ver sus juegos.")}
      <div class="topic-grid">${Object.keys(TEMAS).filter((t) => temasCount[t]).map((t) => `<a class="topic" style="--g:${temaInfo(t).g}" href="#/explorar?tema=${encodeURIComponent(t)}"><span class="sy">${esc(temaInfo(t).sy)}</span><b>${esc(t)}</b><small>${temasCount[t]} juego${temasCount[t] === 1 ? "" : "s"}</small></a>`).join("")}</div>
    </div></section>

    <section class="block light"><div class="wrap">
      ${seccion("Cómo funciona", "Juega, aprende, sube de nivel, crea", "El arcade es a la vez emulador y aula: cada partida cuenta para tu perfil y cada juego tiene detrás a un estudiante que lo diseñó.")}
      <div class="steps">
        <div class="step"><div class="ic" style="--g:linear-gradient(135deg,#f6c646,#f27b35)">🕹️</div><h3>Elige un cartucho</h3><p>Filtra por tema, nivel, género, número de jugadores o conectivo lógico.</p></div>
        <div class="step"><div class="ic" style="--g:linear-gradient(135deg,#c41d65,#7425a5)">🧠</div><h3>Juega y aprende</h3><p>Cada juego explica su dinámica y lo que practicas antes de empezar.</p></div>
        <div class="step"><div class="ic" style="--g:linear-gradient(135deg,#2a9d68,#0f766e)">🏆</div><h3>Sube de nivel</h3><p>Gana XP por jugar, terminar y valorar. Desbloquea insignias y escala el ranking.</p></div>
        <div class="step"><div class="ic" style="--g:linear-gradient(135deg,#1d4ed8,#7425a5)">✍️</div><h3>Crea el tuyo</h3><p>¿Hiciste un juego? Crea tu perfil de autor y vincúlalo a tus cartuchos.</p></div>
      </div>
    </div></section>

    <section class="block"><div class="wrap">
      ${seccion("Quiénes los crearon", "Estudio de desarrolladores UVP", "Detrás de cada cartucho hay una estudiante o un estudiante que diseñó la mecánica, escribió los prompts y probó cada nivel.", `<a class="link-more" href="#/autores">Conoce a los ${autoresCon.length} autores <i>→</i></a>`)}
      <div class="authors-grid">${sh.map((a, i) => tarjetaAutor(a, i)).join("")}</div>
    </div></section>

    <section class="block bg-band"><div class="wrap">
      ${seccion("Tu camino", "Del ¬ a Leyenda UVP", "Diez niveles de jugador. La XP se gana jugando (10 XP por partida + 1 por minuto), terminando juegos (100 XP la primera vez) y valorándolos (5 XP).")}
      <div class="chips" style="gap:10px">${A.NIVELES.map((n, i) => `<span class="tag" style="padding:9px 14px;font-size:13px${i < prog.nivel ? ";background:rgba(246,198,70,.18);border-color:rgba(246,198,70,.5);color:#ffe08a" : ""}">${n[2]} ${i + 1}. ${esc(n[1])} <span style="opacity:.6;font-family:var(--mono)">${n[0]} XP</span></span>`).join("")}</div>
      <div class="hero-actions"><a class="button button-primary" href="#/perfil">${u ? "Ver mi perfil" : "Crear mi cuenta de jugador"}</a><a class="button button-ghost" href="#/crear">Soy autor de un juego</a></div>
    </div></section>`;
  }
  function tarjetaAutor(a, i) {
    const js = CAT.juegosDe(a.id);
    return `<a class="author-card" href="#/autor/${esc(a.id)}" style="--ac:${esc(a.color || "#7425a5")};--i:${i}">
      ${A.avatar(a)}<h3>${esc(a.nombre)}</h3><p>${esc([a.rol, a.carrera].filter(Boolean).join(" · ") || "Estudiante")}</p>
      <div class="mini-carts">${js.slice(0, 6).map((j) => `<i style="--c1:${esc(j.color1)};--c2:${esc(j.color2)}" title="${esc(j.titulo)}"></i>`).join("")}</div>
      <p>${js.length} juego${js.length === 1 ? "" : "s"}</p></a>`;
  }
  function montarInicio() {
    $$("[data-count]").forEach((el) => contar(el, Number(el.dataset.count)));
    const stage = $("#stage");
    if (stage) {
      const v = CAT.visibles().filter((j) => j.destacado); const pool = v.length >= 4 ? v : CAT.visibles();
      let k = 3;
      clearInterval(window.__stageT);
      window.__stageT = setInterval(() => {
        if (!document.body.contains(stage) || document.hidden) return;
        const carts = $$(".cart", stage); if (carts.length < 3) return;
        const j = pool[k++ % pool.length];
        const tmp = document.createElement("div"); tmp.innerHTML = A.cartucho(j, { href: "#/juego/" + j.id });
        const nuevo = tmp.firstElementChild;
        carts[0].remove(); stage.insertBefore(nuevo, carts[2].nextSibling);
      }, 3800);
    }
  }
  function contar(el, fin) {
    if (!fin) { el.textContent = "0"; return; }
    const t0 = performance.now(), dur = 1100;
    const paso = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))).toLocaleString("es-MX"); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }

  /* ---------------------------- EXPLORAR ---------------------------- */
  const F = { q: "", tema: new Set(), nivel: new Set(), genero: new Set(), jug: "", con: new Set(), autor: "", estado: "", orden: "destacados", vista: A.store.get("vista", "cartuchos") };
  function leerFiltros(qs) {
    F.q = qs.get("q") || ""; F.autor = qs.get("autor") || ""; F.jug = qs.get("jug") || ""; F.estado = qs.get("estado") || ""; F.orden = qs.get("orden") || "destacados";
    ["tema", "nivel", "genero", "con"].forEach((k) => (F[k] = new Set((qs.get(k) || "").split("|").filter(Boolean))));
  }
  function escribirFiltros() {
    const qs = new URLSearchParams();
    if (F.q) qs.set("q", F.q); if (F.autor) qs.set("autor", F.autor); if (F.jug) qs.set("jug", F.jug); if (F.estado) qs.set("estado", F.estado);
    if (F.orden !== "destacados") qs.set("orden", F.orden);
    ["tema", "nivel", "genero", "con"].forEach((k) => F[k].size && qs.set(k, Array.from(F[k]).join("|")));
    const h = "#/explorar" + (qs.toString() ? "?" + qs.toString() : "");
    history.replaceState(null, "", h);
  }
  function vExplorar() {
    const v = CAT.visibles();
    const cuenta = (fn) => { const m = {}; v.forEach((j) => [].concat(fn(j)).forEach((x) => x && (m[x] = (m[x] || 0) + 1))); return m; };
    const temas = cuenta((j) => j.tema), niveles = cuenta((j) => j.nivel), generos = cuenta((j) => familia(j.genero));
    const cons = cuenta((j) => j.conceptos);
    const chips = (k, m, orden) => (orden || Object.keys(m).sort((a, b) => a.localeCompare(b, "es"))).filter((x) => m[x]).map((x) => `<button class="chip${k === "con" ? " sym" : ""}" type="button" data-f="${k}" data-v="${esc(x)}" aria-pressed="${F[k].has(x)}">${esc(x)}${k === "con" ? "" : `<span class="n">${m[x]}</span>`}</button>`).join("");
    const autores = CAT.autores.filter((a) => a.visible && CAT.juegosDe(a.id).length).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return `<section class="block" style="padding-top:46px"><div class="wrap">
      ${seccion("Biblioteca", "Explora los cartuchos", "Combina filtros: tema, nivel, género, jugadores, conectivo o autor. El enlace de esta página guarda tu búsqueda para compartirla.")}
      <div class="explorer">
        <aside class="filters" id="filters" aria-label="Filtros">
          <div class="search">${ICON.search}<input class="control" id="fq" type="search" placeholder="Buscar juego, autor, mecánica…" value="${esc(F.q)}" aria-label="Buscar"></div>
          <div><h4>Tema</h4><div class="chips">${chips("tema", temas, Object.keys(TEMAS))}</div></div>
          <div><h4>Nivel</h4><div class="chips">${chips("nivel", niveles, ["Básico", "Intermedio", "Avanzado"])}</div></div>
          <div><h4>Género</h4><div class="chips">${chips("genero", generos)}</div></div>
          <div><h4>Conectivo / operador</h4><div class="chips">${chips("con", cons, ["¬", "∧", "∨", "→", "↔", "⊕", "∪", "∩", "−", "△", "′", "∈"])}</div></div>
          <div class="field"><label for="fjug">Jugadores</label><select class="control" id="fjug">
            <option value="">Cualquiera</option><option value="1"${F.jug === "1" ? " selected" : ""}>Un jugador</option><option value="2"${F.jug === "2" ? " selected" : ""}>Dos o más (mismo dispositivo)</option><option value="linea"${F.jug === "linea" ? " selected" : ""}>En línea</option></select></div>
          <div class="field"><label for="faut">Autor</label><select class="control" id="faut"><option value="">Todos</option>${autores.map((a) => `<option value="${esc(a.id)}"${F.autor === a.id ? " selected" : ""}>${esc(a.nombre)}</option>`).join("")}</select></div>
          <div class="field"><label for="fest">Mi progreso</label><select class="control" id="fest"><option value="">Todos</option><option value="nuevo"${F.estado === "nuevo" ? " selected" : ""}>Aún no jugados</option><option value="jugado"${F.estado === "jugado" ? " selected" : ""}>Ya jugados</option></select></div>
          <button class="button button-ghost button-sm" type="button" id="fclear">Limpiar filtros</button>
        </aside>
        <div>
          <div class="toolbar">
            <span class="count" id="fcount"></span>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
              <button class="button button-ghost button-sm filters-toggle" type="button" id="ftoggle">Filtros</button>
              <select class="control" id="forden" style="min-height:40px;width:auto;font-size:13.5px" aria-label="Ordenar">
                ${[["destacados", "Destacados primero"], ["az", "A → Z"], ["populares", "Más jugados"], ["valorados", "Mejor valorados"], ["cortos", "Más cortos"], ["largos", "Más largos"]].map(([k, t]) => `<option value="${k}"${F.orden === k ? " selected" : ""}>${t}</option>`).join("")}
              </select>
              <div class="seg" role="group" aria-label="Vista"><button type="button" data-vista="cartuchos" aria-pressed="${F.vista === "cartuchos"}">${ICON.grid} Cartuchos</button><button type="button" data-vista="lista" aria-pressed="${F.vista === "lista"}">${ICON.list} Lista</button></div>
              <button class="button button-primary button-sm" type="button" data-random>${ICON.dice} Al azar</button>
            </div>
          </div>
          <div id="fres"></div>
        </div>
      </div></div></section>`;
  }
  function filtrar() {
    const prog = progreso();
    const q = A.norm(F.q);
    let r = CAT.visibles().filter((j) => {
      if (q) { const txt = A.norm([j.titulo, j.resumen, j.tema, j.genero, j.nivel, porAutores(j), (j.dinamica || []).join(" "), j.conceptos.join(" ")].join(" ")); if (!q.split(/\s+/).every((w) => txt.includes(w))) return false; }
      if (F.tema.size && !F.tema.has(j.tema)) return false;
      if (F.nivel.size && !F.nivel.has(j.nivel)) return false;
      if (F.genero.size && !F.genero.has(familia(j.genero))) return false;
      if (F.con.size && !Array.from(F.con).every((c) => j.conceptos.includes(c))) return false;
      if (F.autor && !j.autores.includes(F.autor)) return false;
      const jp = String(j.jugadores);
      if (F.jug === "1" && !/(^|\D)1(\D|$)/.test(jp)) return false;
      if (F.jug === "2" && !/[2-4]/.test(jp)) return false;
      if (F.jug === "linea" && !/l[ií]nea/i.test(jp)) return false;
      const jugado = prog.porJuego[j.id] && prog.porJuego[j.id].partidas > 0;
      if (F.estado === "nuevo" && jugado) return false;
      if (F.estado === "jugado" && !jugado) return false;
      return true;
    });
    const S = {
      destacados: (a, b) => (b.destacado - a.destacado) || a.orden - b.orden,
      az: (a, b) => a.titulo.localeCompare(b.titulo, "es"),
      populares: (a, b) => (b.stats.partidas || 0) - (a.stats.partidas || 0) || a.orden - b.orden,
      valorados: (a, b) => (b.stats.valoracion || 0) - (a.stats.valoracion || 0) || (b.stats.votos || 0) - (a.stats.votos || 0),
      cortos: (a, b) => (a.duracion || 0) - (b.duracion || 0),
      largos: (a, b) => (b.duracion || 0) - (a.duracion || 0)
    };
    r.sort(S[F.orden] || S.destacados);
    const n = r.length, tot = CAT.visibles().length;
    $("#fcount").innerHTML = `<b>${n}</b> de ${tot} juegos`;
    $("#fres").innerHTML = n
      ? (F.vista === "lista" ? `<div class="games-list">${r.map((j, i) => fila(j, i, prog)).join("")}</div>` : `<div class="games-grid">${r.map((j, i) => tarjeta(j, i, prog)).join("")}</div>`)
      : `<div class="empty"><b>👾</b>Ningún cartucho coincide con esos filtros.<br><button class="button button-ghost button-sm" type="button" id="fclear2" style="margin-top:14px">Limpiar filtros</button></div>`;
    const c2 = $("#fclear2"); if (c2) c2.onclick = limpiarFiltros;
    escribirFiltros();
  }
  function limpiarFiltros() { F.q = ""; F.autor = ""; F.jug = ""; F.estado = ""; F.orden = "destacados"; ["tema", "nivel", "genero", "con"].forEach((k) => F[k].clear()); render(); }
  function montarExplorar() {
    const t = { tm: 0 };
    $("#fq").addEventListener("input", (e) => { clearTimeout(t.tm); t.tm = setTimeout(() => { F.q = e.target.value; filtrar(); }, 160); });
    $$("[data-f]").forEach((b) => b.addEventListener("click", () => { const s = F[b.dataset.f]; s.has(b.dataset.v) ? s.delete(b.dataset.v) : s.add(b.dataset.v); b.setAttribute("aria-pressed", s.has(b.dataset.v)); A.bip(); filtrar(); }));
    $("#fjug").onchange = (e) => { F.jug = e.target.value; filtrar(); };
    $("#faut").onchange = (e) => { F.autor = e.target.value; filtrar(); };
    $("#fest").onchange = (e) => { F.estado = e.target.value; filtrar(); };
    $("#forden").onchange = (e) => { F.orden = e.target.value; filtrar(); };
    $("#fclear").onclick = limpiarFiltros;
    $("#ftoggle").onclick = () => $("#filters").classList.toggle("open");
    $$("[data-vista]").forEach((b) => b.addEventListener("click", () => { F.vista = b.dataset.vista; A.store.set("vista", F.vista); $$("[data-vista]").forEach((x) => x.setAttribute("aria-pressed", x === b)); filtrar(); }));
    filtrar();
  }

  /* ---------------------------- DETALLE ---------------------------- */
  function vJuego(id) {
    const j = CAT.juegoPorId.get(id);
    if (!j || !j.visible) return noEncontrado("Ese cartucho no está en la biblioteca.");
    const prog = progreso(); const mio = prog.porJuego[j.id] || {};
    const autores = j.autores.map((a) => CAT.autorPorId.get(a)).filter(Boolean);
    const rel = CAT.visibles().filter((x) => x.id !== j.id && (x.tema === j.tema || x.autores.some((a) => j.autores.includes(a)))).slice(0, 6);
    const ti = temaInfo(j.tema);
    return `<section class="detail-hero" style="--c1:${esc(j.color1)};--c2:${esc(j.color2)}"><div class="wrap">
      <nav class="crumbs" aria-label="Ruta"><a href="#/">Inicio</a>›<a href="#/explorar">Explorar</a>›<a href="#/explorar?tema=${encodeURIComponent(j.tema)}">${esc(j.tema)}</a>›<span>${esc(j.titulo)}</span></nav>
      <div class="detail-grid">
        ${A.cartucho(j, { href: "jugar.html?id=" + encodeURIComponent(j.id), label: "Jugar " + j.titulo, played: mio.partidas > 0 })}
        <div>
          <span class="eyebrow">${esc(ti.sy)} ${esc(j.tema)} · ${esc(j.genero)}</span>
          <h1 class="detail-title">${esc(j.titulo)}</h1>
          <div class="authors-row">${autores.length ? autores.map((a) => `<a class="author-chip" href="#/autor/${esc(a.id)}">${A.avatar(a)}${esc(a.nombre)}</a>`).join("") : '<span class="tag">Autor por confirmar</span>'}</div>
          <p class="detail-sum">${esc(j.resumen)}</p>
          <div class="meta" style="display:flex;flex-wrap:wrap;gap:8px"><span class="tag lv-${esc(j.nivel)}">${esc(j.nivel)}</span><span class="tag">👥 ${esc(j.jugadores)}</span><span class="tag">⏱ ~${esc(j.duracion)} min</span>${j.requiereInternet ? '<span class="tag net">🌐 Requiere internet</span>' : '<span class="tag">📴 Funciona sin internet</span>'}</div>
          <div class="detail-actions">
            <a class="button button-primary button-lg" href="jugar.html?id=${encodeURIComponent(j.id)}">${ICON.play} ${mio.partidas ? "Jugar otra vez" : "Jugar ahora"}</a>
            <a class="button button-ghost" href="${esc(j.archivo)}" target="_blank" rel="noopener">${ICON.ext} Pantalla completa</a>
            <button class="button button-ghost" type="button" id="shareBtn">${ICON.share} Compartir</button>
          </div>
          <div class="kpis">
            <div class="kpi"><b>${(j.stats.partidas || 0).toLocaleString("es-MX")}</b><small>Partidas</small></div>
            <div class="kpi"><b>${(j.stats.jugadores || 0).toLocaleString("es-MX")}</b><small>Jugadores</small></div>
            <div class="kpi"><b>${j.stats.valoracion ? "★ " + j.stats.valoracion.toFixed(1) : "—"}</b><small>${j.stats.votos || 0} valoraciones</small></div>
            ${mio.partidas ? `<div class="kpi" style="border-color:rgba(61,220,132,.5)"><b>${mio.partidas} · ${A.fmtMin(mio.segundos)}</b><small>Tu progreso${mio.completado ? " · ✓ terminado" : ""}</small></div>` : ""}
          </div>
        </div>
      </div></div></section>
    <section class="block light" style="padding-top:56px"><div class="wrap detail-body">
      <div>
        <div class="panel"><h3><span class="ic">🎮</span>Dinámica del juego</h3><ol class="dyn">${(j.dinamica || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ol></div>
        <div class="panel"><h3><span class="ic">🧠</span>Lo que practicas</h3><p style="margin-top:0">${esc(j.aprendes)}</p>${j.conceptos.length ? `<div class="symbols">${j.conceptos.map((c) => `<span title="${esc(c)}">${esc(c)}</span>`).join("")}</div>` : ""}</div>
        ${j.bitacora ? `<div class="panel"><h3><span class="ic">📝</span>Bitácora de creación</h3><p style="margin-top:0">Así le pidió el autor a la IA que construyera y mejorara el juego. Un ejemplo real de diseño iterativo con prompts.</p><div class="prompt-log">${esc(j.bitacora)}</div></div>` : ""}
      </div>
      <div>
        <div class="panel"><h3><span class="ic">📋</span>Ficha técnica</h3><dl class="facts">
          <div><dt>Tema</dt><dd>${esc(j.tema)}</dd></div><div><dt>Género</dt><dd>${esc(j.genero)}</dd></div><div><dt>Nivel</dt><dd>${esc(j.nivel)}</dd></div>
          <div><dt>Jugadores</dt><dd>${esc(j.jugadores)}</dd></div><div><dt>Duración</dt><dd>~${esc(j.duracion)} min</dd></div><div><dt>Controles</dt><dd style="max-width:60%">${esc(j.controles)}</dd></div>
          <div><dt>Versión</dt><dd>${esc(j.version || "1.0")}</dd></div></dl></div>
        <div class="panel" id="ratePanel"></div>
        ${(j.docs || []).length || (j.enlaces || []).length ? `<div class="panel"><h3><span class="ic">📎</span>Documentos del proyecto</h3><div class="docs-list">
          ${(j.docs || []).map((d) => `<a class="doc-link" href="${esc(d)}" target="_blank" rel="noopener">📄 ${esc(d.split("/").pop().replace(/[-_]/g, " ").replace(/\.pdf$/i, ""))}</a>`).join("")}
          ${(j.enlaces || []).map((e) => `<a class="doc-link" href="${esc(e.url)}" target="_blank" rel="noopener">🔗 ${esc(e.texto || e.url)}</a>`).join("")}</div></div>` : ""}
      </div>
    </div></section>
    ${rel.length ? `<section class="block"><div class="wrap">${seccion("Si te gustó", "Cartuchos parecidos", "")}<div class="shelf">${rel.map((x, i) => tarjeta(x, i, prog)).join("")}</div><div class="shelf-floor"></div></div></section>` : ""}`;
  }
  function montarJuego(id) {
    const j = CAT.juegoPorId.get(id); if (!j) return;
    $("#shareBtn").onclick = async () => {
      const url = location.href.split("#")[0] + "#/juego/" + j.id;
      try { if (navigator.share) await navigator.share({ title: j.titulo, text: j.resumen, url }); else { await navigator.clipboard.writeText(url); A.toast("Enlace copiado", "Pégalo donde quieras compartirlo.", "🔗"); } } catch (e) {}
    };
    const pintar = () => {
      const prog = progreso(); const mio = prog.porJuego[j.id] || {};
      const el = $("#ratePanel"); if (!el) return;
      el.innerHTML = `<h3><span class="ic">⭐</span>Tu valoración</h3>
        ${mio.partidas ? `<p style="margin-top:0">¿Qué tal estuvo? Tu opinión ayuda a otros jugadores y al autor (+5 XP la primera vez).</p>
        <div class="stars-input" role="radiogroup" aria-label="Valoración">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${mio.estrellas === n}" class="${n <= (mio.estrellas || 0) ? "on" : ""}" data-star="${n}" aria-label="${n} estrella${n > 1 ? "s" : ""}">★</button>`).join("")}</div>`
        : `<p style="margin-top:0">Juega al menos una partida para poder valorarlo.</p>`}`;
      $$("[data-star]", el).forEach((b) => b.onclick = () => {
        const n = Number(b.dataset.star); const primera = !mio.estrellas;
        A.registrarEvento({ tipo: "valoracion", juegoId: j.id, estrellas: n });
        A.bip("coin"); if (primera) A.toast("¡Gracias por valorar!", "+5 XP", "⭐", "xp"); else A.toast("Valoración actualizada", n + " de 5", "⭐");
        pintar();
      });
    };
    pintar();
  }

  /* ---------------------------- AUTORES ---------------------------- */
  function vAutores() {
    const lista = CAT.autores.filter((a) => a.visible).sort((a, b) => CAT.juegosDe(b.id).length - CAT.juegosDe(a.id).length || a.nombre.localeCompare(b.nombre, "es"));
    return `<section class="block" style="padding-top:46px"><div class="wrap">
      ${seccion("Comunidad", "Los autores del arcade", "Estudiantes y docentes que diseñaron, programaron con IA y probaron cada juego. Entra a su perfil para ver todos sus cartuchos.", `<a class="button button-primary" href="#/crear">✍️ Crear mi perfil de autor</a>`)}
      <div class="search" style="max-width:420px;margin-bottom:22px">${ICON.search}<input class="control" id="aq" type="search" placeholder="Buscar autor…" aria-label="Buscar autor"></div>
      <div class="authors-grid" id="agrid">${lista.map((a, i) => tarjetaAutor(a, i)).join("")}</div></div></section>`;
  }
  function montarAutores() {
    $("#aq").addEventListener("input", (e) => { const q = A.norm(e.target.value); $$("#agrid .author-card").forEach((c) => (c.hidden = q && !A.norm(c.textContent).includes(q))); });
  }
  function vAutor(id) {
    const a = CAT.autorPorId.get(id);
    if (!a || !a.visible) return noEncontrado("No encontramos ese perfil de autor.");
    const js = CAT.juegosDe(a.id); const prog = progreso();
    const part = js.reduce((s, j) => s + (j.stats.partidas || 0), 0);
    const val = js.filter((j) => j.stats.votos); const prom = val.length ? val.reduce((s, j) => s + j.stats.valoracion, 0) / val.length : 0;
    const temas = Array.from(new Set(js.map((j) => j.tema)));
    return `<section class="detail-hero" style="--c1:${esc(a.color || "#7425a5")};--c2:#f27b35"><div class="wrap">
      <nav class="crumbs"><a href="#/">Inicio</a>›<a href="#/autores">Autores</a>›<span>${esc(a.nombre)}</span></nav>
      <div class="profile-head">
        ${A.avatar(a, "xl")}
        <div><span class="eyebrow">${esc(a.rol || "Estudiante")}${a.carrera ? " · " + esc(a.carrera) : ""}${a.semestre ? " · " + esc(a.semestre) : ""}</span>
          <h1 class="detail-title" style="font-size:clamp(30px,4vw,48px)">${esc(a.nombre)}</h1>
          <p class="detail-sum" style="margin:0">${esc(a.bio || "Autor de juegos del Arcade Lógico UVP.")}</p>
          ${temas.length ? `<div class="chips" style="margin-top:14px">${temas.map((t) => `<span class="tag">${esc(temaInfo(t).sy)} ${esc(t)}</span>`).join("")}</div>` : ""}
          ${a.enlace ? `<p style="margin:14px 0 0"><a class="link-more" href="${esc(a.enlace)}" target="_blank" rel="noopener">Portafolio <i>→</i></a></p>` : ""}
        </div>
        <div class="kpis" style="flex-direction:column;margin:0"><div class="kpi"><b>${js.length}</b><small>Juegos</small></div><div class="kpi"><b>${part.toLocaleString("es-MX")}</b><small>Partidas</small></div><div class="kpi"><b>${prom ? "★ " + prom.toFixed(1) : "—"}</b><small>Valoración</small></div></div>
      </div></div></section>
    <section class="block" style="padding-top:30px"><div class="wrap">${seccion("Ludografía", `Juegos de ${esc(a.nombre.split(" ")[0])}`, "")}
      ${js.length ? `<div class="games-grid">${js.map((j, i) => tarjeta(j, i, prog)).join("")}</div>` : '<div class="empty"><b>💾</b>Aún no tiene juegos vinculados.</div>'}</div></section>`;
  }

  /* ---------------------------- PERFIL ---------------------------- */
  const AVATARES = ["🐆", "🦊", "🐱", "🐼", "🦉", "🐸", "🐙", "🦄", "🐲", "🤖", "👾", "🧙", "🦸", "🐹", "🐧", "🌵"];
  function vPerfil() {
    const u = A.usuario(); const prog = progreso();
    if (!u) return vAuth(prog);
    const pct = Math.round(prog.progreso * 100);
    const v = CAT.visibles();
    return `<section class="block" style="padding-top:46px"><div class="wrap">
      <div class="profile-head">
        <div class="level-ring" style="--v:${pct}"><div><b>${prog.nivel}</b><small>NIVEL</small></div></div>
        <div><span class="eyebrow">${prog.iconoNivel} ${esc(prog.nombreNivel)}</span>
          <h1 class="detail-title" style="font-size:clamp(30px,4vw,50px)">${esc(u.avatar || "🐆")} ${esc(u.nombre)}</h1>
          <div class="xp-bar"><i style="--w:${pct}%"></i></div>
          <p style="margin:0;color:#d9c7e6;font-size:14px"><b style="color:#fff">${prog.xp.toLocaleString("es-MX")} XP</b>${prog.siguiente ? ` · faltan ${(prog.siguiente - prog.xp).toLocaleString("es-MX")} para el nivel ${prog.nivel + 1}` : " · ¡nivel máximo!"}${prog.racha ? ` · 🔥 racha de ${prog.racha} día${prog.racha > 1 ? "s" : ""}` : ""}</p>
        </div>
        <div style="display:grid;gap:8px"><a class="button button-ghost button-sm" href="#/crear">✍️ Perfil de autor</a><button class="button button-ghost button-sm" type="button" id="logout">Cerrar sesión</button></div>
      </div>
      ${A.DEMO ? `<div class="notice dark-notice" style="margin-top:16px">🧪 Modo demo: tu cuenta y tu progreso se guardan solo en este navegador. Cuando el arcade se conecte a la hoja de cálculo, se guardarán en la nube.</div>` : ""}
      <div class="hero-stats">
        <div class="stat"><strong>${prog.jugados.length}/${v.length}</strong><small>Juegos probados</small></div>
        <div class="stat"><strong>${prog.completados}</strong><small>Terminados</small></div>
        <div class="stat"><strong>${prog.sesiones}</strong><small>Partidas</small></div>
        <div class="stat"><strong>${A.fmtMin(prog.segundos)}</strong><small>Tiempo jugado</small></div>
        <div class="stat"><strong>${prog.insignias.filter((b) => b.ok).length}/${prog.insignias.length}</strong><small>Insignias</small></div>
      </div>
    </div></section>
    <section class="block bg-band" style="padding-top:50px"><div class="wrap">
      ${seccion("Pasaporte", "Tu colección de cartuchos", "Cada juego que pruebas se desbloquea en tu colección. Los cartuchos con ? siguen esperándote.")}
      <div class="games-grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:22px 16px">${v.map((j) => { const p = prog.porJuego[j.id]; const ok = p && p.partidas; return `<a href="#/juego/${esc(j.id)}" title="${esc(j.titulo)}" style="text-decoration:none">${A.cartucho(j, { href: false, locked: !ok, played: p && p.completado, sticker: false })}<small style="display:block;margin-top:8px;color:${ok ? "#fff" : "#9f8bb0"};font-size:12px;font-weight:700;line-height:1.3">${esc(j.titulo)}</small></a>`; }).join("")}</div>
    </div></section>
    <section class="block"><div class="wrap">
      ${seccion("Logros", "Insignias", "")}
      <div class="badges">${prog.insignias.map((b) => `<div class="badge${b.ok ? "" : " off"}"><div class="medal">${b.icono}</div><b>${esc(b.nombre)}</b><small>${esc(b.desc)}</small></div>`).join("")}</div>
    </div></section>
    <section class="block bg-band"><div class="wrap">
      ${seccion("Historial", "Tu actividad reciente", "")}
      ${prog.log.length ? `<div class="history">${prog.log.slice(0, 20).map(({ e, gana }) => { const j = CAT.juegoPorId.get(e.juegoId) || { titulo: e.tipo === "secreto" ? "Código secreto" : e.juegoId, emoji: "👾" }; const que = e.tipo === "valoracion" ? `Valoraste con ${"★".repeat(e.estrellas || 0)}` : e.tipo === "secreto" ? "Descubriste un secreto" : `Jugaste ${A.fmtMin(e.segundos)}${e.completado === true || e.completado === "true" ? " · ✓ terminado" : ""}${e.puntaje != null && e.puntaje !== "" ? " · " + esc(e.puntaje) + " pts" : ""}`; return `<div class="history-row"><span class="e">${esc(j.emoji)}</span><div><b>${esc(j.titulo)}</b><br><small>${que} · ${A.fmtFecha(e.fecha)}</small></div><span class="xp">+${gana} XP</span></div>`; }).join("")}</div>` : '<div class="empty"><b>🕹️</b>Aún no hay partidas. ¡Elige tu primer cartucho!<br><a class="button button-primary button-sm" style="margin-top:14px" href="#/explorar">Explorar</a></div>'}
    </div></section>`;
  }
  function vAuth(prog) {
    const tieneInv = prog.sesiones > 0;
    return `<section class="block" style="padding-top:56px"><div class="wrap">
      <div class="auth-card">
        <div class="panel" style="padding:0;overflow:hidden">
          <div class="modal-head" style="--g:linear-gradient(120deg,#4a176d,#c41d65 60%,#f27b35)"><h3>Tu cuenta de jugador</h3><p>Guarda tu progreso, gana XP, desbloquea insignias y aparece en el ranking.</p></div>
          <div class="modal-body">
            <div class="seg" role="tablist" style="width:100%;margin-bottom:18px;background:#f3ebf8;border-color:#e6dcec">
              <button type="button" data-tab="entrar" aria-pressed="true" style="flex:1">Entrar</button><button type="button" data-tab="registro" aria-pressed="false" style="flex:1">Crear cuenta</button>
            </div>
            ${tieneInv ? `<div class="notice info" style="margin-bottom:14px">🎮 Tienes ${prog.sesiones} partida${prog.sesiones > 1 ? "s" : ""} como invitado (${prog.xp} XP). Al entrar o crear tu cuenta se transfieren a tu perfil.</div>` : ""}
            <form class="form-grid" id="fEntrar" novalidate>
              <div class="field"><label for="eCorreo">Correo</label><input class="control" id="eCorreo" type="email" autocomplete="email" required placeholder="tu.correo@uvp.edu.mx"></div>
              <div class="field"><label for="ePin">PIN</label><input class="control" id="ePin" type="password" inputmode="numeric" autocomplete="current-password" pattern="\\d{4,6}" maxlength="6" required placeholder="4 a 6 números"></div>
              <div id="eMsg"></div>
              <button class="button button-primary button-block" type="submit">Entrar al arcade</button>
            </form>
            <form class="form-grid" id="fRegistro" novalidate hidden>
              <div class="field"><label for="rNombre">Nombre completo</label><input class="control" id="rNombre" autocomplete="name" required></div>
              <div class="field"><label for="rCorreo">Correo</label><input class="control" id="rCorreo" type="email" autocomplete="email" required></div>
              <div class="form-grid two">
                <div class="field"><label for="rPin">Crea un PIN</label><input class="control" id="rPin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" required placeholder="4 a 6 números"></div>
                <div class="field"><label for="rCarrera">Carrera</label><input class="control" id="rCarrera" placeholder="Opcional"></div>
              </div>
              <div class="field"><span class="lbl">Tu avatar</span><div class="emoji-pick" id="rAv">${AVATARES.map((e, i) => `<button type="button" aria-pressed="${i === 0}" data-av="${e}">${e}</button>`).join("")}</div></div>
              <p class="hint">Usamos tu correo solo para identificar tu progreso. El PIN no se guarda en texto plano. En el ranking solo aparece tu nombre y apellido inicial.</p>
              <div id="rMsg"></div>
              <button class="button button-primary button-block" type="submit">Crear cuenta y jugar</button>
            </form>
          </div>
        </div>
        <p style="text-align:center;color:#cdb8dc;font-size:13.5px;margin-top:18px">¿Solo quieres jugar? <a href="#/explorar" style="color:#ffe08a;font-weight:800">Entra como invitado</a>: tu progreso se queda en este navegador.</p>
      </div></div></section>`;
  }
  function montarPerfil() {
    const lo = $("#logout"); if (lo) lo.onclick = () => { A.salir(); A.toast("Sesión cerrada", "", "👋"); render(); };
    $$("[data-tab]").forEach((b) => b.onclick = () => { $$("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#fEntrar").hidden = b.dataset.tab !== "entrar"; $("#fRegistro").hidden = b.dataset.tab !== "registro"; });
    let av = AVATARES[0];
    $$("#rAv [data-av]").forEach((b) => b.onclick = () => { av = b.dataset.av; $$("#rAv [data-av]").forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    const msg = (el, t, c = "err") => (el.innerHTML = t ? `<div class="notice ${c}">${esc(t)}</div>` : "");
    const fe = $("#fEntrar");
    if (fe) fe.onsubmit = async (e) => {
      e.preventDefault(); const btn = fe.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Entrando…"; msg($("#eMsg"), "");
      try { const u = await A.entrar({ correo: $("#eCorreo").value, pin: $("#ePin").value }); A.bip("up"); A.toast("¡Hola de nuevo, " + u.nombre.split(" ")[0] + "!", "", u.avatar || "🐆"); render(); }
      catch (err) { msg($("#eMsg"), err.message); btn.disabled = false; btn.textContent = "Entrar al arcade"; A.bip("err"); }
    };
    const fr = $("#fRegistro");
    if (fr) fr.onsubmit = async (e) => {
      e.preventDefault(); const btn = fr.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Creando tu cuenta…"; msg($("#rMsg"), "");
      try { const u = await A.registrar({ nombre: $("#rNombre").value, correo: $("#rCorreo").value, pin: $("#rPin").value, carrera: $("#rCarrera").value, avatar: av }); A.confeti(); A.bip("up"); A.toast("¡Bienvenida/o al arcade, " + u.nombre.split(" ")[0] + "!", "Tu progreso ya se guarda.", u.avatar); render(); }
      catch (err) { msg($("#rMsg"), err.message); btn.disabled = false; btn.textContent = "Crear cuenta y jugar"; A.bip("err"); }
    };
  }

  /* ---------------------------- RANKING ---------------------------- */
  function vRanking() {
    return `<section class="block" style="padding-top:46px"><div class="wrap">
      ${seccion("Salón de la fama", "Ranking de jugadores", "La XP se gana jugando, terminando y valorando juegos. Solo se muestra el nombre y la inicial del apellido.")}
      <div id="rank"><div class="loading" style="min-height:240px"><div class="loader"></div>CALCULANDO…</div></div>
      <div style="margin-top:60px">${seccion("Más jugados", "Top de cartuchos", "")}<div id="topJuegos"></div></div>
    </div></section>`;
  }
  async function montarRanking() {
    let lista = [];
    const u = A.usuario();
    if (A.DEMO) {
      const us = A.store.get("demo_usuarios", []);
      lista = us.map((x) => { const r = A.calcular(A.store.get("eventos_" + x.id, []), CAT); return { id: x.id, alias: alias(x.nombre), avatar: x.avatar, xp: r.xp, nivel: r.nivel, juegos: r.jugados.length }; });
    } else {
      try { const r = await A.api.jsonp({ accion: "ranking" }); lista = (r && r.ranking) || []; } catch (e) { $("#rank").innerHTML = '<div class="empty"><b>📡</b>No se pudo cargar el ranking. Intenta más tarde.</div>'; }
    }
    lista.sort((a, b) => b.xp - a.xp);
    const el = $("#rank"); if (!el) return;
    if (!lista.length) el.innerHTML = '<div class="empty"><b>🏆</b>Aún no hay jugadores registrados. ¡Sé la primera persona en el ranking!<br><a class="button button-primary button-sm" style="margin-top:14px" href="#/perfil">Crear cuenta</a></div>';
    else {
      const top = lista.slice(0, 3); const orden = [top[1], top[0], top[2]].filter(Boolean);
      el.innerHTML = `<div class="podium">${orden.map((p) => `<div class="p${p === top[0] ? " first" : ""}"><div class="crown">${p === top[0] ? "👑" : p === top[1] ? "🥈" : "🥉"}</div><div style="font-size:36px">${esc(p.avatar || "🐆")}</div><b>${esc(p.alias)}</b><small>${p.xp.toLocaleString("es-MX")} XP · Nv ${p.nivel}</small></div>`).join("")}</div>
        <table class="rank-table"><tbody>${lista.slice(0, 50).map((p, i) => `<tr class="${u && p.id === u.id ? "me" : ""}"><td>${i + 1}</td><td><span style="font-size:20px;margin-right:10px">${esc(p.avatar || "🐆")}</span><b>${esc(p.alias)}</b> <small style="color:#cdb8dc">· Nivel ${p.nivel} · ${p.juegos} juegos</small></td><td>${p.xp.toLocaleString("es-MX")} XP</td></tr>`).join("")}</tbody></table>`;
    }
    const tj = CAT.visibles().slice().sort((a, b) => (b.stats.partidas || 0) - (a.stats.partidas || 0)).slice(0, 8);
    const max = Math.max(1, ...tj.map((j) => j.stats.partidas || 0));
    $("#topJuegos").innerHTML = `<div class="history">${tj.map((j, i) => `<a class="history-row" style="text-decoration:none" href="#/juego/${esc(j.id)}"><span class="e">${esc(j.emoji)}</span><div><b>${i + 1}. ${esc(j.titulo)}</b><div class="xp-bar" style="height:7px;margin:7px 0 0"><i style="--w:${Math.round(((j.stats.partidas || 0) / max) * 100)}%"></i></div></div><span class="xp">${j.stats.partidas || 0} partidas</span></a>`).join("")}</div>`;
  }
  const alias = (n) => { const p = String(n || "").trim().split(/\s+/); return p[0] + (p[1] ? " " + p[1][0] + "." : ""); };

  /* ---------------------------- SOY AUTOR ---------------------------- */
  function vCrear() {
    const u = A.usuario();
    const v = CAT.juegos.slice().sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
    return `<section class="block" style="padding-top:46px"><div class="wrap">
      ${seccion("Estudio de autores", "Crea tu perfil de autor", "¿Diseñaste uno de estos juegos o tienes uno nuevo? Llena tu ficha: el equipo docente la revisa, la aprueba y tu perfil aparece en el arcade vinculado a tus cartuchos.")}
      <div class="detail-body" style="grid-template-columns:minmax(0,1.3fr) minmax(260px,.7fr)">
        <div class="panel">
          ${!u ? `<div class="notice warn" style="margin-bottom:16px">Primero <a href="#/perfil" style="font-weight:800;color:inherit">inicia sesión o crea tu cuenta</a> para que tu perfil quede ligado a ti.</div>` : ""}
          <form class="form-grid" id="fAutor" novalidate>
            <div class="form-grid two">
              <div class="field"><label for="aNombre">Nombre público</label><input class="control" id="aNombre" required value="${esc(u ? u.nombre : "")}"></div>
              <div class="field"><label for="aCarrera">Carrera</label><input class="control" id="aCarrera" value="${esc(u ? u.carrera || "" : "")}" placeholder="Ej. Psicología"></div>
            </div>
            <div class="form-grid two">
              <div class="field"><label for="aSem">Semestre / grupo</label><input class="control" id="aSem" placeholder="Ej. 1er semestre"></div>
              <div class="field"><label for="aLink">Enlace (portafolio, opcional)</label><input class="control" id="aLink" type="url" placeholder="https://"></div>
            </div>
            <div class="field"><label for="aBio">Sobre ti y tu juego</label><textarea class="control" id="aBio" maxlength="400" placeholder="¿Qué te inspiró? ¿Qué fue lo más difícil de programar?"></textarea></div>
            <div class="field"><span class="lbl">Avatar</span><div class="emoji-pick" id="aAv">${AVATARES.map((e, i) => `<button type="button" aria-pressed="${(u ? u.avatar === e : i === 0)}" data-av="${e}">${e}</button>`).join("")}</div></div>
            <div class="field"><span class="lbl">¿Cuáles de estos juegos son tuyos?</span><div class="pick-games">${v.map((j) => `<label><input type="checkbox" value="${esc(j.id)}"> ${esc(j.emoji)} ${esc(j.titulo)}</label>`).join("")}</div></div>
            <details><summary style="cursor:pointer;font-weight:800;color:var(--plum)">➕ Tengo un juego nuevo que no aparece</summary>
              <div class="form-grid" style="margin-top:12px">
                <div class="field"><label for="nTitulo">Título del juego</label><input class="control" id="nTitulo"></div>
                <div class="field"><label for="nUrl">Enlace donde se puede jugar o descargar</label><input class="control" id="nUrl" type="url" placeholder="https://… (Drive, GitHub, artefacto)"></div>
                <div class="field"><label for="nDesc">¿De qué trata y cómo se juega?</label><textarea class="control" id="nDesc"></textarea></div>
              </div></details>
            <div id="aMsg"></div>
            <button class="button button-primary button-block" type="submit"${u ? "" : " disabled"}>Enviar mi perfil a revisión</button>
          </form>
        </div>
        <div>
          <div class="panel"><h3><span class="ic">🧭</span>¿Cómo funciona?</h3><ol class="dyn"><li>Envías tu ficha y marcas tus juegos.</li><li>Tu docente la revisa en el panel de administración.</li><li>Al aprobarla, tu perfil aparece en Autores y en la ficha de cada juego.</li><li>Cada partida de tus juegos suma a tus estadísticas de autor.</li></ol></div>
          <div class="panel"><h3><span class="ic">💡</span>Consejo</h3><p style="margin:0">Si tu juego tiene una versión mejorada, mándala por el enlace del juego nuevo y escribe en la descripción qué versión reemplaza.</p></div>
        </div>
      </div></div></section>`;
  }
  function montarCrear() {
    let av = (A.usuario() || {}).avatar || AVATARES[0];
    $$("#aAv [data-av]").forEach((b) => b.onclick = () => { av = b.dataset.av; $$("#aAv [data-av]").forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    const f = $("#fAutor");
    f.onsubmit = async (e) => {
      e.preventDefault();
      const s = A.sesion(); if (!s) return;
      const datos = { nombre: $("#aNombre").value.trim(), carrera: $("#aCarrera").value.trim(), semestre: $("#aSem").value.trim(), enlace: $("#aLink").value.trim(), bio: $("#aBio").value.trim(), avatar: av,
        juegos: $$(".pick-games input:checked").map((x) => x.value), juegoNuevo: $("#nTitulo").value.trim() ? { titulo: $("#nTitulo").value.trim(), url: $("#nUrl").value.trim(), descripcion: $("#nDesc").value.trim() } : null };
      const m = $("#aMsg");
      if (datos.nombre.length < 3) { m.innerHTML = '<div class="notice err">Escribe tu nombre público.</div>'; return; }
      if (!datos.juegos.length && !datos.juegoNuevo) { m.innerHTML = '<div class="notice err">Marca al menos un juego o describe tu juego nuevo.</div>'; return; }
      const btn = f.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Enviando…";
      try {
        if (A.DEMO) {
          const l = A.store.get("demo_solicitudes", []);
          l.push(Object.assign({ id: "s-" + A.uid().slice(0, 8), fecha: new Date().toISOString(), estado: "pendiente", usuarioId: s.usuario.id, correo: s.usuario.correo }, datos));
          A.store.set("demo_solicitudes", l);
        } else {
          const r = await A.api.enviar({ accion: "solicitudAutor", token: s.token, datos });
          if (!r.ok) throw new Error(r.error || "No se pudo enviar.");
        }
        A.confeti(60); A.bip("up");
        m.innerHTML = '<div class="notice ok">✅ ¡Listo! Tu perfil quedó en revisión. Cuando tu docente lo apruebe aparecerá en la sección de Autores.</div>';
        btn.textContent = "Enviado";
      } catch (err) { m.innerHTML = `<div class="notice err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = "Enviar mi perfil a revisión"; }
    };
  }

  /* ---------------------------- enrutador ---------------------------- */
  function noEncontrado(t) { return `<section class="block"><div class="wrap"><div class="empty"><b>🕳️</b>${esc(t)}<br><a class="button button-primary button-sm" style="margin-top:14px" href="#/explorar">Volver a la biblioteca</a></div></div></section>`; }
  function ruta() {
    const h = location.hash.replace(/^#\/?/, "");
    const [path, qs] = h.split("?");
    const partes = path.split("/").filter(Boolean);
    return { nombre: partes[0] || "inicio", id: decodeURIComponent(partes[1] || ""), qs: new URLSearchParams(qs || "") };
  }
  let ultima = "";
  function render() {
    const r = ruta();
    const clave = r.nombre + "/" + r.id;
    const vistas = {
      inicio: [vInicio, montarInicio], explorar: [vExplorar, montarExplorar], juego: [() => vJuego(r.id), () => montarJuego(r.id)],
      autores: [vAutores, montarAutores], autor: [() => vAutor(r.id), null], perfil: [vPerfil, montarPerfil], ranking: [vRanking, montarRanking], crear: [vCrear, montarCrear]
    };
    const [vf, mf] = vistas[r.nombre] || [() => noEncontrado("Esta pantalla no existe."), null];
    if (r.nombre === "explorar") leerFiltros(r.qs);
    view.innerHTML = vf();
    view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
    if (mf) mf();
    $$("[data-random]").forEach((b) => b.onclick = () => { const j = aleatorio(); if (j) { A.bip("coin"); location.hash = "#/juego/" + j.id; } });
    $$("[data-nav]").forEach((a) => a.classList.toggle("is-current", a.dataset.nav === r.nombre || (r.nombre === "juego" && a.dataset.nav === "explorar") || (r.nombre === "autor" && a.dataset.nav === "autores")));
    $("#navLinks").classList.remove("open");
    if (clave !== ultima) { window.scrollTo(0, 0); ultima = clave; }
    const titulos = { juego: (CAT.juegoPorId.get(r.id) || {}).titulo, autor: (CAT.autorPorId.get(r.id) || {}).nombre, explorar: "Explorar", autores: "Autores", perfil: "Mi perfil", ranking: "Ranking", crear: "Soy autor" };
    document.title = (titulos[r.nombre] ? titulos[r.nombre] + " · " : "") + "Arcade Lógico UVP";
  }
  function pintarUsuario() {
    const u = A.usuario(); const el = $("#navUser");
    if (u) { const p = progreso(); el.innerHTML = `<span class="av">${esc(u.avatar || u.nombre[0])}</span><span>${esc(u.nombre.split(" ")[0])}</span><span class="lvl">NV${p.nivel}</span>`; }
    else el.innerHTML = '<span class="av">?</span><span>Entrar</span>';
  }

  /* ---------------------------- arranque ---------------------------- */
  function fondo() {
    const fx = $("#bgfx"); const s = "¬∧∨→↔⊕∪∩VF";
    for (let i = 0; i < 16; i++) { const e = document.createElement("span"); e.className = "sym"; e.textContent = s[i % s.length]; e.style.left = Math.random() * 100 + "%"; e.style.fontSize = 16 + Math.random() * 30 + "px"; e.style.animationDuration = 22 + Math.random() * 30 + "s"; e.style.animationDelay = -Math.random() * 40 + "s"; fx.appendChild(e); }
  }
  function konami() {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]; let k = 0;
    document.addEventListener("keydown", (e) => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      k = (e.key.toLowerCase() === seq[k].toLowerCase()) ? k + 1 : (e.key === seq[0] ? 1 : 0);
      if (k === seq.length) {
        k = 0; A.confeti(160); A.store.set("sonido", true); A.bip("up");
        const ya = A.eventos().some((x) => x.tipo === "secreto" && x.clave === "konami");
        if (!ya) { A.registrarEvento({ tipo: "secreto", clave: "konami", xp: 50, juegoId: "_arcade" }); A.toast("¡Código secreto desbloqueado!", "+50 XP e insignia 👾", "👾", "xp"); }
        else A.toast("Ya conocías el código", "Eres de la vieja escuela 👾", "👾");
        document.body.style.filter = "hue-rotate(90deg)"; setTimeout(() => (document.body.style.filter = ""), 1800);
        pintarUsuario();
      }
    });
  }
  async function arrancar() {
    fondo(); konami();
    $("#footMateria").textContent = A.CFG.materia || "Lógica"; $("#footGen").textContent = A.CFG.generacion || "";
    $("#modeInfo").innerHTML = A.DEMO ? '<span class="demo-pill" title="Sin conexión a la hoja: los datos se guardan en este navegador">● Modo demo</span>' : '<span class="demo-pill" style="background:rgba(61,220,132,.12);border-color:rgba(61,220,132,.4);color:#8ff0b9">● Conectado</span>';
    const mt = $(".menu-toggle"); mt.onclick = () => { const o = $("#navLinks").classList.toggle("open"); mt.setAttribute("aria-expanded", o); };
    const sb = $("#soundBtn"); const ps = () => { const on = A.store.get("sonido", false); sb.setAttribute("aria-pressed", on); $("#soundWave").setAttribute("opacity", on ? "1" : ".3"); };
    sb.onclick = () => { A.store.set("sonido", !A.store.get("sonido", false)); ps(); A.bip("coin"); }; ps();
    addEventListener("scroll", () => { const h = document.documentElement; $(".progress").style.setProperty("--p", h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)); $(".topbar").classList.toggle("is-scrolled", h.scrollTop > 10); }, { passive: true });
    document.addEventListener("arcade:sesion", pintarUsuario);
    CAT = await A.cargarCatalogo();
    addEventListener("hashchange", render);
    render(); pintarUsuario();
    if (!A.DEMO && A.sesion()) { await A.sincronizarPerfil(); pintarUsuario(); if (["perfil", "inicio"].includes(ruta().nombre)) render(); }
    // Al volver del reproductor, refresca el progreso visible.
    addEventListener("pageshow", (e) => { if (e.persisted) { render(); pintarUsuario(); } });
  }
  arrancar();
})();
