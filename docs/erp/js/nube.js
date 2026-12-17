/* ERP · versión en la nube (Supabase).
   Sin configuración (js/nube-config.js vacío) el ERP arranca como demostración, igual que siempre.
   Con configuración: pide usuario y contraseña, descarga lo que el rol puede ver, y cada vez que un
   módulo guarda manda a la nube solo los registros que cambiaron. Cada 20 segundos (y al volver a la
   pestaña) trae lo que cambiaron los demás. Si no hay internet, lo capturado se queda en el
   navegador y se sube al volver la conexión. */
(function () {
  const MP = window.MP, esc = MP.esc;
  const CFG = window.NUTRIKOWI_NUBE || {};
  const activa = !!(CFG.url && CFG.llave && window.supabase);
  MP.usuario = null;
  MP.quien = (porDefecto) => (MP.usuario && MP.usuario.nombre) || porDefecto;
  MP.nube = { activa };
  if (!activa) { MP.arrancar(); return; }

  const DOMINIO = 'usuarios.nutrikowi.invalid';
  const ROL_TXT = { jefe: 'Jefe de Seguridad Industrial', almacenista: 'Almacenista', supervisor: 'Supervisor de patio' };
  const sb = window.supabase.createClient(CFG.url, CFG.llave, { auth: { persistSession: true, storageKey: 'nutrikowi.sesion' } });
  MP.nube.sb = sb;

  // ------------------------------------------------------------------
  // Módulos: qué colecciones son listas de registros (una fila por registro) y qué se vacía al
  // arrancar la base por primera vez (lo de demostración que no aplica a la planta real).
  // Todo lo demás del estado (catálogos, listas, ajustes) es una fila por clave.
  // ------------------------------------------------------------------
  const MODS = {
    mp: {
      key: 'nutrikowi.materiasPrimas.v1', store: () => MP.store, filas: ['recepciones', 'productos', 'productosExtra'],
      vaciar(s) { s.recepciones = []; s.productosExtra = []; Object.keys(s.catalogos || {}).forEach((k) => (s.catalogos[k] = [])); },
      despues() { MP.store.applyProductos(); },
    },
    diesel: {
      key: 'nutrikowi.erp.diesel.v1', store: () => MP.DSL.store, filas: ['cargas', 'unidades', 'tipos'],
      vaciar(s) { s.cargas = []; s.unidades = []; if (s.listas) { s.listas.choferes = []; s.listas.responsables = []; } },
      despues() { MP.DSL.store.aplicar(); },
    },
    patio: {
      key: 'nutrikowi.erp.patio.v1', store: () => MP.PAT.store, filas: ['ordenes', 'solicitudes'],
      vaciar(s) { s.ordenes = []; s.solicitudes = []; s.reportes = []; if (s.listas) s.listas.responsables = []; },
      despues() {},
    },
    cap: {
      key: 'nutrikowi.erp.cap.v1', store: () => MP.CAP.store, filas: ['trabajadores', 'sesiones', 'registros', 'cursos'],
      vaciar(s) { s.trabajadores = []; s.sesiones = []; s.registros = []; },
      despues() { MP.CAP._idx = null; },
    },
  };
  const LOCALES = new Set(['generado', 'editado', 'rol']);
  const RENOMBRA = { mp: ['recepciones'], patio: ['solicitudes'] }; // la base les pone el folio

  // ------------------------------------------------------------------
  // Permisos (copia de la tabla `permisos` para no intentar lo que la base va a rechazar)
  // ------------------------------------------------------------------
  let permisos = [];
  const permiso = (mod, col, tipo) => {
    const p = permisos.find((x) => x.modulo === mod && x.coleccion === col) || permisos.find((x) => x.modulo === mod && x.coleccion === '*');
    return p ? p[tipo] : 'no';
  };
  const puedeEscribir = (mod, col, autor) => {
    const p = permiso(mod, col, 'escribir');
    return p === 'todo' || (p === 'propios' && (!autor || autor === MP.usuario.id));
  };

  // ------------------------------------------------------------------
  // Estado ↔ filas
  // ------------------------------------------------------------------
  const esFila = (mod, col) => MODS[mod].filas.includes(col);
  function filasDe(mod, st) {
    const out = new Map();
    Object.keys(st).forEach((col) => {
      if (LOCALES.has(col) || st[col] === undefined) return;
      if (esFila(mod, col)) (st[col] || []).forEach((x) => { if (x && x.id != null) out.set(col + '\u0000' + x.id, { coleccion: col, id: String(x.id), datos: x }); });
      else out.set(col + '\u0000_', { coleccion: col, id: '_', datos: st[col] });
    });
    return out;
  }
  // Lo último que se sabe que está en la nube, por módulo: clave → { json, autor }
  const foto = {};
  const k = (col, id) => col + '\u0000' + id;
  // JSON con las claves ordenadas: la base guarda los objetos en su propio orden
  const canon = (v) => JSON.stringify(v, (key, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, c) => ((o[c] = x[c]), o), {}) : x));

  async function bajarTodo() {
    const filas = []; const POR = 1000;
    for (let i = 0; ; i += POR) {
      const { data, error } = await sb.from('registros').select('modulo,coleccion,id,datos,autor,borrado,actualizado').order('modulo').order('coleccion').order('creado').order('id').range(i, i + POR - 1);
      if (error) throw error;
      filas.push(...data);
      if (data.length < POR) break;
    }
    return filas;
  }

  let desde = null; // marca de tiempo del cambio más reciente que ya se trajo
  const marca = (r) => { if (r.actualizado && (!desde || r.actualizado > desde)) desde = r.actualizado; };

  // Arma el estado de cada módulo: base vacía del módulo + lo que hay en la nube
  async function cargarModulos(filas) {
    const porMod = {}; Object.keys(MODS).forEach((m) => (porMod[m] = []));
    filas.forEach((r) => { marca(r); if (porMod[r.modulo]) porMod[r.modulo].push(r); });
    const primeraVez = [];
    for (const [mod, M] of Object.entries(MODS)) {
      const store = M.store();
      store.reset();                         // base del módulo (genera la demostración)
      const st = store.state; M.vaciar(st);   // y se queda solo con catálogos de partida
      M.filas.forEach((c) => { if (!Array.isArray(st[c])) st[c] = []; });
      const suyas = porMod[mod].filter((r) => !r.borrado);
      if (!porMod[mod].length && permiso(mod, '*', 'escribir') === 'todo') primeraVez.push(mod);
      const vistas = new Set(suyas.map((r) => r.coleccion));
      vistas.forEach((c) => { if (esFila(mod, c)) st[c] = []; });
      suyas.forEach((r) => { if (esFila(mod, r.coleccion)) st[r.coleccion].push(r.datos); else st[r.coleccion] = r.datos; });
      st.generado = MP.iso(MP.TODAY).slice(0, 10); st.editado = true;
      if (mod === 'mp') st.rol = MP.usuario.rol;
      localStorage.setItem(M.key, JSON.stringify(st));
      store.load(); M.despues();
      foto[mod] = new Map();
      porMod[mod].forEach((r) => { if (!r.borrado) foto[mod].set(k(r.coleccion, r.id), { json: canon(r.datos), autor: r.autor }); });
    }
    // Primera vez que el jefe entra: sube los catálogos de partida
    for (const mod of primeraVez) { pendientes.add(mod); }
  }

  // ------------------------------------------------------------------
  // Subir cambios
  // ------------------------------------------------------------------
  const pendientes = new Set();
  let subiendo = false, timer = null, fallas = 0;
  function programar(ms = 500) { clearTimeout(timer); timer = setTimeout(subir, ms); }

  async function subir() {
    if (subiendo) { programar(800); return; }
    if (!pendientes.size) { estado(); return; }
    subiendo = true; estado('subiendo');
    let huboError = null, cambioLocal = false;
    for (const mod of [...pendientes]) {
      pendientes.delete(mod);
      const st = MODS[mod].store().state, F = foto[mod];
      const actuales = filasDe(mod, st);
      const altas = [], cambios = [], bajas = [];
      actuales.forEach((f, clave) => {
        const json = canon(f.datos), antes = F.get(clave);
        if (!antes) { if (puedeEscribir(mod, f.coleccion)) altas.push({ clave, f, json }); }
        else if (antes.json !== json && puedeEscribir(mod, f.coleccion, antes.autor)) cambios.push({ clave, f, json });
      });
      F.forEach((antes, clave) => {
        if (actuales.has(clave)) return;
        const [col, id] = clave.split('\u0000');
        if (esFila(mod, col) && puedeEscribir(mod, col, antes.autor)) bajas.push({ clave, col, id, datos: JSON.parse(antes.json) });
      });
      try {
        // Altas con folio de la base: una por una, y se corrige el folio en la página
        const ren = RENOMBRA[mod] || [];
        for (const a of altas.filter((a) => ren.includes(a.f.coleccion))) {
          const { data, error } = await sb.from('registros').insert({ modulo: mod, coleccion: a.f.coleccion, id: 'nuevo-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random()), datos: a.f.datos }).select('id,datos,autor,actualizado').single();
          if (error) throw error;
          if (data.id !== a.f.id) {
            const item = st[a.f.coleccion].find((x) => String(x.id) === a.f.id);
            if (item) { MP.nube.renombrados[a.f.id] = data.id; item.id = data.id; cambioLocal = true; }
          }
          F.set(k(a.f.coleccion, data.id), { json: canon(data.datos), autor: data.autor });
        }
        const resto = altas.filter((a) => !ren.includes(a.f.coleccion)).concat(cambios);
        for (let i = 0; i < resto.length; i += 200) {
          const lote = resto.slice(i, i + 200);
          const { data, error } = await sb.from('registros').upsert(lote.map((a) => ({ modulo: mod, coleccion: a.f.coleccion, id: a.f.id, datos: a.f.datos, borrado: false })), { onConflict: 'modulo,coleccion,id' }).select('coleccion,id,autor');
          if (error) throw error;
          const autores = new Map(data.map((r) => [k(r.coleccion, r.id), r.autor]));
          lote.forEach((a) => F.set(a.clave, { json: a.json, autor: autores.get(a.clave) }));
        }
        for (const b of bajas) {
          const { error } = await sb.from('registros').update({ borrado: true, datos: b.datos }).match({ modulo: mod, coleccion: b.col, id: b.id });
          if (error) throw error;
          F.delete(b.clave);
        }
      } catch (e) {
        huboError = e; pendientes.add(mod);
      }
      if (cambioLocal) { guardarLocal(mod); cambioLocal = false; }
    }
    subiendo = false;
    if (huboError) {
      fallas++;
      const sinRed = !navigator.onLine || /fetch|network|Failed/i.test(huboError.message || '');
      if (!sinRed && fallas === 1) MP.toast('No se pudo guardar en la nube', 'Se reintentará en unos segundos. Lo capturado sigue en este equipo.', 'warn');
      if (huboError.code === 'PGRST301' || /JWT/i.test(huboError.message || '')) await sb.auth.refreshSession();
      estado(sinRed ? 'sinred' : 'error');
      programar(Math.min(60000, 4000 * fallas));
    } else { fallas = 0; estado(); if (MP.refresh && Object.keys(MP.nube.renombrados).length) refrescar(); }
  }
  MP.nube.renombrados = {};

  // Guarda en el navegador sin volver a disparar la subida
  function guardarLocal(mod) {
    const M = MODS[mod], store = M.store();
    try { localStorage.setItem(M.key, JSON.stringify(store.state)); } catch (e) { /* lleno */ }
    if ('version' in store) store.version++;
    M.despues();
  }

  function engancharGuardado() {
    Object.entries(MODS).forEach(([mod, M]) => {
      const store = M.store(), orig = store.save.bind(store);
      store.save = function (...a) { const r = orig(...a); pendientes.add(mod); programar(); estado('pendiente'); return r; };
    });
  }

  // ------------------------------------------------------------------
  // Traer cambios de los demás
  // ------------------------------------------------------------------
  let trayendo = false, ultimoCompleto = Date.now();
  async function traer(completo) {
    if (trayendo || subiendo || !MP.usuario) return;
    trayendo = true;
    try {
      let filas;
      if (completo || !desde) { filas = await bajarTodo(); ultimoCompleto = Date.now(); }
      else {
        const { data, error } = await sb.from('registros').select('modulo,coleccion,id,datos,autor,borrado,actualizado').gte('actualizado', desde).order('actualizado').limit(1000);
        if (error) throw error;
        filas = data;
      }
      const tocados = aplicar(filas, completo);
      if (tocados.size) { tocados.forEach(guardarLocal); refrescar(); }
      if (fallas) { fallas = 0; programar(10); }
      estado();
    } catch (e) { estado(navigator.onLine ? 'error' : 'sinred'); }
    trayendo = false;
  }

  function aplicar(filas, completo) {
    const tocados = new Set();
    const vistas = {}; Object.keys(MODS).forEach((m) => (vistas[m] = new Set()));
    filas.forEach((r) => {
      marca(r);
      const M = MODS[r.modulo]; if (!M) return;
      const F = foto[r.modulo], clave = k(r.coleccion, r.id), st = M.store().state;
      vistas[r.modulo].add(clave);
      const antes = F.get(clave), json = canon(r.datos);
      if (!r.borrado && antes && antes.json === json) return;
      if (r.borrado && !antes) return;
      // Si aquí hay un cambio sin subir de ese mismo registro, se respeta el de aquí
      const local = filasDe(r.modulo, st).get(clave);
      if (local && antes && canon(local.datos) !== antes.json) return;
      if (esFila(r.modulo, r.coleccion)) {
        const arr = st[r.coleccion] = st[r.coleccion] || [];
        const i = arr.findIndex((x) => String(x.id) === r.id);
        if (r.borrado) { if (i >= 0) arr.splice(i, 1); F.delete(clave); }
        else { if (i >= 0) arr[i] = r.datos; else arr.push(r.datos); F.set(clave, { json, autor: r.autor }); }
      } else if (!r.borrado) { st[r.coleccion] = r.datos; F.set(clave, { json, autor: r.autor }); }
      tocados.add(r.modulo);
    });
    // En una sincronización completa, lo que ya no está en la nube (o ya no se puede ver) se quita
    if (completo) {
      Object.entries(MODS).forEach(([mod, M]) => {
        const st = M.store().state, F = foto[mod];
        [...F.keys()].forEach((clave) => {
          if (vistas[mod].has(clave)) return;
          const [col, id] = clave.split('\u0000');
          if (esFila(mod, col)) { const arr = st[col] || []; const i = arr.findIndex((x) => String(x.id) === id); if (i >= 0) arr.splice(i, 1); }
          F.delete(clave); tocados.add(mod);
        });
      });
    }
    return tocados;
  }

  // Volver a pintar solo si no se está escribiendo o con un panel abierto
  let refrescoPendiente = false;
  function refrescar() {
    const a = document.activeElement;
    const ocupado = document.getElementById('sheet').open || (a && a.closest && a.closest('form, input, textarea, select, [contenteditable]'));
    if (ocupado) { refrescoPendiente = true; return; }
    refrescoPendiente = false;
    if (MP.refresh) MP.refresh();
  }
  document.addEventListener('focusout', () => { if (refrescoPendiente) setTimeout(refrescar, 600); });
  document.getElementById('sheet').addEventListener('close', () => { if (refrescoPendiente) setTimeout(refrescar, 300); });

  // ------------------------------------------------------------------
  // Fotos: se suben a Storage (privado). Se guardan también en el navegador para verlas sin red.
  // ------------------------------------------------------------------
  function engancharFotos() {
    const PAT = MP.PAT, base = PAT.fotos;
    const COLA = 'nutrikowi.fotosPorSubir';
    const cola = () => { try { return JSON.parse(localStorage.getItem(COLA)) || []; } catch (e) { return []; } };
    const guardaCola = (c) => localStorage.setItem(COLA, JSON.stringify(c));
    const aBlob = (dataUrl) => fetch(dataUrl).then((r) => r.blob());
    const aDataUrl = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(blob); });
    const ruta = (ref) => ref.slice(3);
    async function subirFoto(ref) {
      const d = alias[ref] ? await base.get(alias[ref]) : ''; if (!d) return true;
      const { error } = await sb.storage.from('fotos').upload(ruta(ref), await aBlob(d), { contentType: 'image/jpeg', upsert: true });
      return !error || /exists|Duplicate/i.test(error.message);
    }
    async function vaciarCola() {
      const c = cola(); if (!c.length) return;
      const quedan = [];
      for (const ref of c) { try { if (!(await subirFoto(ref))) quedan.push(ref); } catch (e) { quedan.push(ref); } }
      guardaCola(quedan);
    }
    MP.nube.vaciarCola = vaciarCola;
    const idbPut = (dataUrl) => base.put(dataUrl); // copia local (IndexedDB)
    const alias = {}; // ref en la nube → ref local
    try { Object.assign(alias, JSON.parse(localStorage.getItem('nutrikowi.fotosAlias')) || {}); } catch (e) { /* nada */ }
    const guardaAlias = () => { try { localStorage.setItem('nutrikowi.fotosAlias', JSON.stringify(alias)); } catch (e) { /* lleno */ } };
    PAT.fotos = {
      async put(dataUrl) {
        const ref = 'sb:patio/' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + '.jpg';
        alias[ref] = await idbPut(dataUrl); guardaAlias();
        const c = cola(); c.push(ref); guardaCola(c);
        vaciarCola();
        return ref;
      },
      async get(ref) {
        if (!ref || !ref.startsWith('sb:')) return base.get(ref);
        if (alias[ref]) { const v = await base.get(alias[ref]); if (v) return v; }
        const { data, error } = await sb.storage.from('fotos').download(ruta(ref));
        if (error || !data) return '';
        const url = await aDataUrl(data);
        alias[ref] = await idbPut(url); guardaAlias();
        return url;
      },
      async del(ref) { if (alias[ref]) { base.del(alias[ref]); delete alias[ref]; guardaAlias(); } },
    };
    setInterval(vaciarCola, 30000);
    window.addEventListener('online', vaciarCola);
    vaciarCola();
  }

  // ------------------------------------------------------------------
  // Indicador de guardado en la barra superior
  // ------------------------------------------------------------------
  let estadoActual = '';
  function estado(e) {
    const el = document.querySelector('.cuenta__sync'); if (!el) return;
    const s = e || (pendientes.size || subiendo ? 'pendiente' : 'ok');
    if (s === estadoActual) return; estadoActual = s;
    const T = { ok: ['cloud-check', 'Guardado en la nube'], pendiente: ['cloud-upload', 'Guardando…'], subiendo: ['cloud-upload', 'Guardando…'], sinred: ['cloud-off', 'Sin conexión: se guardará al volver'], error: ['cloud-alert', 'No se pudo guardar; reintentando'] }[s];
    el.className = `cuenta__sync cuenta__sync--${s}`; el.title = T[1];
    el.innerHTML = `${MP.icon(T[0])}<span>${T[1]}</span>`; MP.icons(el);
  }
  window.addEventListener('beforeunload', (e) => { if (pendientes.size || subiendo) { e.preventDefault(); e.returnValue = ''; } });

  // ------------------------------------------------------------------
  // Pantalla de acceso
  // ------------------------------------------------------------------
  const acceso = document.createElement('section');
  acceso.className = 'acceso'; acceso.id = 'acceso';
  document.body.classList.add('nube', 'sin-sesion');
  document.body.appendChild(acceso);

  function pantalla(html) {
    acceso.innerHTML = `<div class="acceso__in">
      <img class="acceso__logo" src="../plataforma/assets/logo-nutrikowi.png" alt="Nutrikowi" width="1000" height="150">
      <p class="acceso__erp">ERP</p>${html}</div>`;
    MP.icons(acceso);
  }
  const cargando = (t) => pantalla(`<div class="acceso__cargando" role="status"><span class="acceso__spin" aria-hidden="true"></span>${esc(t)}</div>`);
  const limpiaUsuario = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, '');

  function formEntrar(msg) {
    pantalla(`<h1>Inicia sesión</h1>
      <form class="acceso__f" id="f-entrar" novalidate>
        <label class="campo"><span>Usuario</span><input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
        <label class="campo"><span>Contraseña</span><input name="password" type="password" autocomplete="current-password" required></label>
        <p class="acceso__err" role="alert">${msg ? esc(msg) : ''}</p>
        <button class="btn btn--primary" type="submit">${MP.icon('log-in')}Entrar</button>
      </form>
      <p class="acceso__nota">¿Olvidaste tu contraseña? Pídele al Jefe de Seguridad Industrial que te asigne una nueva.</p>`);
    const f = acceso.querySelector('#f-entrar');
    f.usuario.focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = limpiaUsuario(f.usuario.value), p = f.password.value;
      const err = f.querySelector('.acceso__err');
      if (!u || !p) { err.textContent = 'Escribe tu usuario y tu contraseña.'; return; }
      const b = f.querySelector('button'); b.disabled = true; err.textContent = '';
      const { error } = await sb.auth.signInWithPassword({ email: `${u}@${DOMINIO}`, password: p });
      b.disabled = false;
      if (error) { err.textContent = /invalid/i.test(error.message) ? 'Usuario o contraseña incorrectos.' : /banned/i.test(error.message) ? 'Tu usuario está dado de baja. Habla con el jefe.' : 'No hay conexión con el servidor. Revisa tu internet.'; f.password.select(); return; }
      entrar();
    });
  }

  function formInicial(msg) {
    pantalla(`<h1>Primera vez</h1>
      <p class="acceso__lead">Todavía no hay usuarios. Crea la cuenta del Jefe de Seguridad Industrial; después, desde el ERP, darás de alta al almacenista y al supervisor de patio.</p>
      <form class="acceso__f" id="f-ini" novalidate>
        <label class="campo"><span>Nombre completo</span><input name="nombre" autocomplete="name" required maxlength="80"></label>
        <label class="campo"><span>Usuario</span><input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="ej. jefe.seguridad" required maxlength="30"><small>Minúsculas, números, punto o guion. Sin espacios.</small></label>
        <label class="campo"><span>Contraseña</span><input name="password" type="password" autocomplete="new-password" minlength="8" required><small>Al menos 8 caracteres.</small></label>
        <label class="campo"><span>Repite la contraseña</span><input name="password2" type="password" autocomplete="new-password" required></label>
        <p class="acceso__err" role="alert">${msg ? esc(msg) : ''}</p>
        <button class="btn btn--primary" type="submit">${MP.icon('user-plus')}Crear cuenta y entrar</button>
      </form>`);
    const f = acceso.querySelector('#f-ini');
    f.nombre.focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = f.querySelector('.acceso__err');
      const u = limpiaUsuario(f.usuario.value);
      if (f.nombre.value.trim().length < 2) { err.textContent = 'Escribe tu nombre completo.'; return; }
      if (!/^[a-z0-9._-]{3,30}$/.test(u)) { err.textContent = 'El usuario lleva de 3 a 30 minúsculas, números, punto o guion.'; return; }
      if (f.password.value.length < 8) { err.textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
      if (f.password.value !== f.password2.value) { err.textContent = 'Las contraseñas no coinciden.'; return; }
      const b = f.querySelector('button'); b.disabled = true; err.textContent = '';
      const r = await funcion({ accion: 'inicial', usuario: u, nombre: f.nombre.value.trim(), password: f.password.value });
      if (r.error) { b.disabled = false; err.textContent = r.error; return; }
      const { error } = await sb.auth.signInWithPassword({ email: `${u}@${DOMINIO}`, password: f.password.value });
      if (error) { b.disabled = false; err.textContent = 'Se creó la cuenta, pero no se pudo entrar. Intenta iniciar sesión.'; return; }
      entrar();
    });
  }

  async function funcion(cuerpo) {
    try {
      const { data, error } = await sb.functions.invoke('usuarios', { body: cuerpo });
      if (error) { let m = 'No hay conexión con el servidor.'; try { m = (await error.context.json()).error || m; } catch (e) { /* sin cuerpo */ } return { error: m }; }
      return data;
    } catch (e) { return { error: 'No hay conexión con el servidor.' }; }
  }
  MP.nube.funcion = funcion;

  let arrancado = false;
  async function entrar() {
    cargando('Cargando tus datos…');
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { formEntrar(); return; }
      const { data: perfil } = await sb.from('perfiles').select('id,usuario,nombre,rol,activo').eq('id', user.id).maybeSingle();
      if (!perfil || !perfil.activo) { await sb.auth.signOut(); formEntrar('Tu usuario no está activo en el ERP. Habla con el jefe.'); return; }
      MP.usuario = perfil;
      const pr = await sb.from('permisos').select('*').eq('rol', perfil.rol);
      if (pr.error) throw pr.error;
      permisos = pr.data;
      await cargarModulos(await bajarTodo());
    } catch (e) {
      pantalla(`<h1>Sin conexión</h1><p class="acceso__lead">No se pudo descargar la información. Revisa tu internet e intenta de nuevo.</p><button class="btn btn--primary" type="button" id="reint">${MP.icon('refresh-cw')}Reintentar</button>`);
      acceso.querySelector('#reint').addEventListener('click', entrar);
      return;
    }
    if (arrancado) { location.reload(); return; }
    arrancado = true;
    engancharGuardado(); engancharFotos(); barraCuenta();
    document.body.classList.remove('sin-sesion');
    acceso.remove();
    if (!location.hash || location.hash === '#/') location.hash = '#/';
    MP.arrancar();
    estado();
    if (pendientes.size) programar(50);
    setInterval(() => traer(Date.now() - ultimoCompleto > 5 * 60000), 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) traer(Date.now() - ultimoCompleto > 60000); });
    window.addEventListener('online', () => { programar(50); traer(true); });
  }

  async function salir() {
    if (pendientes.size || subiendo) { MP.toast('Espera un momento', 'Todavía se están guardando cambios en la nube.', 'warn'); return; }
    await sb.auth.signOut();
    Object.values(MODS).forEach((M) => localStorage.removeItem(M.key));
    location.hash = ''; location.reload();
  }
  MP.nube.salir = salir;

  // ------------------------------------------------------------------
  // Barra superior: quién está dentro, estado de guardado y menú
  // ------------------------------------------------------------------
  function barraCuenta() {
    const u = MP.usuario;
    const caja = document.createElement('div');
    caja.className = 'cuenta';
    caja.innerHTML = `<span class="cuenta__sync" role="status"></span>
      <button type="button" class="cuenta__btn" aria-haspopup="menu" aria-expanded="false">${MP.avatar ? MP.avatar(u.nombre) : ''}<span class="cuenta__txt"><b>${esc(u.nombre)}</b><small>${esc(ROL_TXT[u.rol])}</small></span>${MP.icon('chevron-down')}</button>
      <div class="cuenta__menu" role="menu" hidden>
        ${u.rol === 'jefe' ? `<button type="button" role="menuitem" data-acc="usuarios">${MP.icon('users-round')}Usuarios del ERP</button>
        <button type="button" role="menuitem" data-acc="respaldo">${MP.icon('download')}Descargar respaldo</button>
        <button type="button" role="menuitem" data-acc="espacio">${MP.icon('hard-drive')}Espacio usado</button>` : ''}
        <button type="button" role="menuitem" data-acc="password">${MP.icon('key-round')}Cambiar mi contraseña</button>
        <button type="button" role="menuitem" data-acc="salir">${MP.icon('log-out')}Cerrar sesión</button>
      </div>`;
    const top = document.querySelector('.topbar__in');
    top.appendChild(caja);
    MP.icons(caja);
    const btn = caja.querySelector('.cuenta__btn'), menu = caja.querySelector('.cuenta__menu');
    const cerrar = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); if (!menu.hidden) menu.querySelector('button').focus(); });
    document.addEventListener('click', (e) => { if (!caja.contains(e.target)) cerrar(); });
    caja.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrar(); btn.focus(); } });
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-acc]'); if (!b) return; cerrar();
      ({ usuarios: MP.nube.usuarios, respaldo: MP.nube.respaldo, espacio: MP.nube.espacio, password: miPassword, salir })[b.dataset.acc]();
    });
    const pie = document.querySelector('.pie span'); if (pie) pie.textContent = 'Los datos se guardan en la nube de Nutrikowi.';
  }

  function miPassword() {
    MP.openSheet(`<div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div><h2 id="sheet-title">Cambiar mi contraseña</h2><p class="lead">La usarás la próxima vez que entres.</p>
      <form class="us-f" id="f-pw" novalidate>
        <label class="campo"><span>Contraseña nueva</span><input name="p1" type="password" autocomplete="new-password" minlength="8" required><small>Al menos 8 caracteres.</small></label>
        <label class="campo"><span>Repítela</span><input name="p2" type="password" autocomplete="new-password" required></label>
        <p class="acceso__err" role="alert"></p>
        <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('save')}Guardar</button></div>
      </form>`, (root) => {
      const f = root.querySelector('#f-pw'); f.p1.focus();
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); const err = f.querySelector('.acceso__err');
        if (f.p1.value.length < 8) { err.textContent = 'Al menos 8 caracteres.'; return; }
        if (f.p1.value !== f.p2.value) { err.textContent = 'No coinciden.'; return; }
        const { error } = await sb.auth.updateUser({ password: f.p1.value });
        if (error) { err.textContent = 'No se pudo cambiar. Intenta de nuevo.'; return; }
        MP.closeSheet(); MP.toast('Contraseña cambiada', 'Úsala la próxima vez que entres.');
      });
    });
  }

  MP.nube.traer = traer;
  MP.nube.pendientes = () => pendientes.size + (subiendo ? 1 : 0);
  MP.nube.MODS = MODS;

  // ------------------------------------------------------------------
  // Inicio
  // ------------------------------------------------------------------
  (async () => {
    cargando('Conectando…');
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (session) { entrar(); return; }
      const { data: hay, error } = await sb.rpc('hay_usuarios');
      if (error) throw error;
      if (hay === false) formInicial(); else formEntrar();
    } catch (e) {
      pantalla(`<h1>Sin conexión</h1><p class="acceso__lead">No se pudo conectar con el servidor. Revisa tu internet.</p><button class="btn btn--primary" type="button" onclick="location.reload()">${MP.icon('refresh-cw')}Reintentar</button>`);
    }
  })();
})();
