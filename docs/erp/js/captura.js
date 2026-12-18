/* Vista del almacenista (y del jefe, si hace falta): registrar recepción y consultar sus registros. */
(function () {
  const MP = window.MP, f = MP.f, esc = MP.esc;

  const borrador = () => ({ placas: '', chofer: '', procedencia: '', propiedad: 'propia', remisiones: [], producto: '', enviado: '', recibido: '', llegada: '', descarga: '', guardia: '' });
  let altaAbierta = false;
  let B = borrador();
  // Nombre de quien captura en la demostración (en la nube se usa el de la cuenta)
  const porDefecto = () => (MP.store.state.rol === 'jefe' ? 'Jefe de Seguridad Industrial' : 'Almacenista turno A');

  // Interpreta pesos: acepta toneladas (34.52) o kilogramos (34520)
  function peso(v) {
    const s = String(v).replace(/\s/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.');
    const n = parseFloat(s);
    if (!isFinite(n) || n <= 0) return { t: null };
    if (n >= 1000) return { t: n / 1000, kg: true };
    return { t: n };
  }

  MP.views.registrar = {
    titulo: 'Registrar recepción',
    render(main) {
      const st = MP.store.state;
      const hoy = st.recepciones.filter((x) => x.capturo && x.llegada.slice(0, 10) === MP.iso(MP.TODAY).slice(0, 10)).length;
      main.innerHTML = `
      <section class="cap">
        <div class="cap__head">
          <div>
            <h1>Registrar recepción</h1>
            <p class="lead">Llena los datos de la remisión y lo que marcó la báscula de planta. La diferencia y las revisiones se calculan solas.</p>
          </div>
          <div class="cap__hoy"><span class="num">${hoy}</span><span>recepciones registradas hoy</span></div>
        </div>

        <div class="cap__grid">
          <form class="cap__form" id="f-cap" novalidate>
            <fieldset class="grupo">
              <legend><span class="grupo__n">1</span>Unidad y chofer</legend>
              <div class="campos campos--2">
                <label class="campo"><span>Placas de la unidad</span>
                  <div class="rel"><input name="placas" class="mono upper" placeholder="VK-48-213" required maxlength="12"></div>
                  <small class="cat-hint" data-cat="placas" aria-live="polite"></small>
                  <small class="err" data-err="placas"></small>
                </label>
                <label class="campo"><span>Chofer</span>
                  <div class="rel"><input name="chofer" placeholder="Nombre y apellidos" required maxlength="60"></div>
                  <small class="cat-hint" data-cat="chofer" aria-live="polite"></small>
                  <small class="err" data-err="chofer"></small>
                </label>
              </div>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">2</span>De dónde viene</legend>
              <div class="campos campos--2">
                <label class="campo"><span>Procedencia</span>
                  <select name="procedencia" required>
                    <option value="">Elegir…</option>
                    ${[['bodega', 'Bodegas'], ['proveedor', 'Proveedores']].map(([k, t]) => `<optgroup label="${t}">${MP.PROCEDENCIAS.filter((p) => p.tipo === k && p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</optgroup>`).join('')}
                  </select>
                  <small class="hint">¿No está en la lista? El jefe la da de alta en Catálogos.</small>
                  <small class="err" data-err="procedencia"></small>
                </label>
                <div class="campo"><span id="lbl-prop">Propiedad de la mercancía</span>
                  <div class="seg" role="radiogroup" aria-labelledby="lbl-prop">
                    ${MP.PROPIEDADES.filter((p) => p.activo !== false).map((p) => `<label class="seg__op"><input type="radio" name="propiedad" value="${p.id}"${p.id === 'propia' ? ' checked' : ''}><span>${esc(p.nombre.replace(/ \(.*\)/, ''))}</span></label>`).join('')}
                  </div>
                </div>
              </div>
              <div class="campo"><span id="lbl-rem">Remisiones</span>
                <div class="tags" id="rem-box">
                  <div class="tags__list" id="rem-list"></div>
                  <input id="rem-in" class="mono upper" placeholder="Escribe el folio y presiona Enter" aria-labelledby="lbl-rem" maxlength="20">
                </div>
                <small class="hint">Si la carga trae varias remisiones, agrégalas todas.</small>
                <small class="err" data-err="remisiones"></small>
              </div>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">3</span>Producto y pesos</legend>
              <div class="prods" role="radiogroup" aria-label="Producto">
                ${MP.PRODUCTOS.map((p) => `<label class="prod"><input type="radio" name="producto" value="${p.id}"><span class="prod__in">${MP.svgProducto(p.id, 34)}<span>${esc(p.nombre)}${p.nuevo ? '<small class="prod__nuevo">Nuevo</small>' : ''}</span></span></label>`).join('')}
                <button type="button" class="prod-add" id="btn-alta" aria-expanded="${altaAbierta}" aria-controls="alta">${MP.icon('plus')}<span>Otro insumo</span></button>
              </div>
              <div class="alta" id="alta"${altaAbierta ? '' : ' hidden'}>
                <div class="alta__head">${MP.icon('package-plus')}<div><strong>Agregar un insumo que no está en la lista</strong><p>Se agrega para todos. El Jefe de Seguridad Industrial confirmará su tolerancia y su precio.</p></div></div>
                <div class="campos campos--2">
                  <label class="campo"><span>Nombre del insumo</span><input id="alta-nombre" maxlength="40" placeholder="Ej. Melaza de caña"><small class="err" id="alta-err"></small></label>
                  <div class="campo"><span id="lbl-tipo">Cómo viene</span>
                    <div class="seg seg--tipo" role="radiogroup" aria-labelledby="lbl-tipo">${MP.TIPOS.map((t, i) => `<label class="seg__op"><input type="radio" name="alta-tipo" value="${t.id}"${i === 0 ? ' checked' : ''}><span>${esc(t.nombre)}</span></label>`).join('')}</div>
                  </div>
                </div>
                <div class="alta__acc"><button type="button" class="btn btn--ghost btn--sm" id="alta-cancel">Cancelar</button><button type="button" class="btn btn--primary btn--sm" id="alta-ok">${MP.icon('plus')}Agregar y elegir</button></div>
              </div>
              <small class="err" data-err="producto"></small>
              <div class="campos campos--2 pesos">
                <label class="campo"><span>Enviado <em>según remisión</em></span>
                  <div class="unidad"><input name="enviado" class="mono" inputmode="decimal" placeholder="34.520" required><b>t</b></div>
                  <small class="hint" data-hint="enviado">Toneladas, o kilos si prefieres (34520).</small>
                  <small class="err" data-err="enviado"></small>
                </label>
                <label class="campo"><span>Recibido <em>báscula de planta</em></span>
                  <div class="unidad"><input name="recibido" class="mono" inputmode="decimal" placeholder="34.410" required><b>t</b></div>
                  <small class="hint" data-hint="recibido">Peso neto después de descargar.</small>
                  <small class="err" data-err="recibido"></small>
                </label>
              </div>
              <label class="campo campo--guardia"><span>Guardia que pesó <em>en la báscula de planta</em></span>
                <div class="rel"><input name="guardia" placeholder="Nombre del guardia" required maxlength="60"></div>
                <small class="cat-hint" data-cat="guardia" aria-live="polite"></small>
                <small class="err" data-err="guardia"></small>
              </label>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">4</span>Fechas</legend>
              <div class="campos campos--2">
                <label class="campo"><span>Llegada a planta</span>
                  <div class="unidad"><input type="datetime-local" name="llegada" required><button type="button" class="mini" data-ahora="llegada">Ahora</button></div>
                  <small class="err" data-err="llegada"></small>
                </label>
                <label class="campo"><span>Descarga</span>
                  <div class="unidad"><input type="datetime-local" name="descarga" required><button type="button" class="mini" data-ahora="descarga">Ahora</button></div>
                  <small class="err" data-err="descarga"></small>
                </label>
              </div>
            </fieldset>

            <div class="cap__acc">
              <button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('eraser')}Limpiar</button>
              <button type="submit" class="btn btn--primary btn--lg">${MP.icon('check')}Guardar recepción</button>
            </div>
          </form>

          <aside class="bascula" id="bascula" aria-live="polite" aria-label="Resultado en vivo"></aside>
        </div>
      </section>`;
      MP.icons(main);
      montar(main);
    },
  };

  function montar(main) {
    const form = main.querySelector('#f-cap');
    const st = MP.store.state;
    const val = (n) => form.elements[n];

    // Rellenar con el borrador vigente
    ['placas', 'chofer', 'procedencia', 'enviado', 'recibido', 'llegada', 'descarga', 'guardia'].forEach((k) => (val(k).value = B[k]));
    form.querySelectorAll('[name=propiedad]').forEach((r) => (r.checked = r.value === B.propiedad));
    form.querySelectorAll('[name=producto]').forEach((r) => (r.checked = r.value === B.producto));

    // Sugerencias: solo lo activo en Catálogos
    const activos = (tipo) => MP.cat.lista(tipo).filter((e) => e.activo);
    const placasConocidas = () => {
      const m = new Map();
      st.recepciones.forEach((x) => { const k = MP.normPlaca(x.placas); if (!m.has(k)) m.set(k, new Map()); const c = m.get(k); c.set(x.chofer, (c.get(x.chofer) || 0) + 1); });
      return activos('unidades').map((e) => {
        const c = m.get(MP.normPlaca(e.nombre));
        const top = c ? [...c.entries()].sort((a, b) => b[1] - a[1])[0][0] : '';
        const ch = top && MP.cat.buscar('choferes', top);
        return { t: e.nombre, sub: top || [e.tipo, e.linea].filter(Boolean).join(' · '), chofer: ch && ch.activo ? top : '' };
      });
    };
    const choferesConocidos = () => activos('choferes').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((e) => ({ t: e.nombre, sub: e.linea }));
    MP.sugerir(val('placas'), placasConocidas, (s) => { if (!val('chofer').value && s.chofer) { val('chofer').value = s.chofer; sync(); } });
    MP.sugerir(val('chofer'), choferesConocidos);
    const guardiasConocidos = () => { const c = new Map(); st.recepciones.forEach((x) => x.guardia && c.set(MP.norm(x.guardia), (c.get(MP.norm(x.guardia)) || 0) + 1)); return activos('guardias').sort((a, b) => (c.get(MP.norm(b.nombre)) || 0) - (c.get(MP.norm(a.nombre)) || 0)).map((e) => ({ t: e.nombre, sub: (MP.TURNOS.find((t) => t.id === e.turno) || {}).nombre })); };
    MP.sugerir(val('guardia'), guardiasConocidos);

    // Alta de insumo
    const alta = main.querySelector('#alta'), btnAlta = main.querySelector('#btn-alta');
    const abrirAlta = (on) => { altaAbierta = on; alta.hidden = !on; btnAlta.setAttribute('aria-expanded', on); if (on) main.querySelector('#alta-nombre').focus(); };
    btnAlta.addEventListener('click', () => abrirAlta(!altaAbierta));
    main.querySelector('#alta-cancel').addEventListener('click', () => { abrirAlta(false); btnAlta.focus(); });
    const confirmarAlta = () => {
      const nombre = main.querySelector('#alta-nombre').value;
      const tipo = (main.querySelector('[name=alta-tipo]:checked') || {}).value;
      const res = MP.store.agregarInsumo(nombre, tipo, porDefecto());
      const err = main.querySelector('#alta-err');
      if (res.error) { err.textContent = res.error; main.querySelector('#alta-nombre').setAttribute('aria-invalid', 'true'); main.querySelector('#alta-nombre').focus(); return; }
      sync(); B.producto = res.prod.id; altaAbierta = false;
      MP.views.registrar.render(main);
      MP.toast(`${res.prod.nombre} agregado`, `Tolerancia provisional de ${MP.f.n2(res.prod.tol)} %. El jefe confirmará tolerancia y precio.`);
      const r = main.querySelector(`[name=producto][value="${res.prod.id}"]`); if (r) r.focus();
    };
    main.querySelector('#alta-ok').addEventListener('click', confirmarAlta);
    main.querySelector('#alta-nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); confirmarAlta(); } });
    main.querySelector('#alta-nombre').addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); main.querySelector('#alta-err').textContent = ''; e.stopPropagation(); });

    // Remisiones como etiquetas
    const remIn = main.querySelector('#rem-in'), remList = main.querySelector('#rem-list');
    const pintarRem = () => {
      remList.innerHTML = B.remisiones.map((r, i) => `<span class="tag mono">${esc(r)}<button type="button" aria-label="Quitar remisión ${esc(r)}" data-q="${i}">${MP.icon('x')}</button></span>`).join('');
      MP.icons(remList);
    };
    const addRem = () => {
      const v = remIn.value.trim().toUpperCase();
      if (v && !B.remisiones.some((r) => MP.normPlaca(r) === MP.normPlaca(v))) B.remisiones.push(v);
      remIn.value = ''; pintarRem(); sync();
    };
    remIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') { if (remIn.value.trim()) { e.preventDefault(); addRem(); } }
      else if (e.key === 'Backspace' && !remIn.value && B.remisiones.length) { B.remisiones.pop(); pintarRem(); sync(); }
    });
    remIn.addEventListener('blur', () => { if (remIn.value.trim()) addRem(); });
    remList.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) { B.remisiones.splice(+b.dataset.q, 1); pintarRem(); sync(); remIn.focus(); } });
    main.querySelector('#rem-box').addEventListener('click', (e) => { if (e.target.id === 'rem-box' || e.target.id === 'rem-list') remIn.focus(); });
    pintarRem();

    main.querySelectorAll('[data-ahora]').forEach((b) => b.addEventListener('click', () => { val(b.dataset.ahora).value = MP.iso(new Date()); sync(); }));
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    main.querySelector('#btn-limpiar').addEventListener('click', () => { B = borrador(); MP.views.registrar.render(main); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      sync();
      const errs = validar();
      form.querySelectorAll('[data-err]').forEach((el) => { el.textContent = errs[el.dataset.err] || ''; });
      form.querySelectorAll('input,select').forEach((el) => el.removeAttribute('aria-invalid'));
      Object.keys(errs).forEach((k) => { const el = k === 'remisiones' ? remIn : form.elements[k]; if (el && el.setAttribute) el.setAttribute('aria-invalid', 'true'); });
      if (Object.keys(errs).length) {
        const first = form.querySelector('[aria-invalid=true]') || form.querySelector('[name=producto]');
        if (first) first.focus();
        MP.toast('Faltan datos', `Revisa ${Object.keys(errs).length} campo${Object.keys(errs).length > 1 ? 's' : ''} marcado${Object.keys(errs).length > 1 ? 's' : ''} en rojo.`, 'warn');
        return;
      }
      const rec = registro();
      rec.id = MP.store.nextId();
      rec.capturo = MP.quien(porDefecto());
      rec.creado = MP.iso(new Date());
      rec.estado = 'pendiente'; rec.revision = null;
      // Lo que no estaba en Catálogos se da de alta para que el jefe lo revise
      const quien = MP.quien(porDefecto());
      const ch = MP.cat.buscar('choferes', rec.chofer);
      const altas = [
        MP.cat.asegurar('choferes', rec.chofer, quien, { linea: '', telefono: '' }),
        MP.cat.asegurar('unidades', rec.placas, quien, { tipo: MP.prod(rec.producto).tipo === 'liquido' ? 'Pipa' : 'Tolva', linea: ch ? ch.linea : '' }),
        MP.cat.asegurar('guardias', rec.guardia, quien, { turno: 'A' }),
      ].filter(Boolean);
      st.recepciones.push(rec);
      MP.store.save();
      const hall = MP.detectar(rec, st.recepciones);
      const nota = altas.length ? ` Se dio de alta: ${altas.map((a) => a.nombre).join(', ')}.` : '';
      MP.toast(`Recepción ${rec.id} guardada`, (hall.length ? `El sistema marcó ${hall.length} punto${hall.length > 1 ? 's' : ''} para el Jefe de Seguridad Industrial.` : 'Dentro de tolerancia. Pasa a revisión.') + nota, hall.some((h) => h.nivel >= 2) ? 'warn' : 'ok');
      B = borrador();
      MP.views.registrar.render(main);
      MP.updateTabs();
    });

    function registro() {
      return {
        placas: B.placas.trim().toUpperCase(), chofer: B.chofer.trim().replace(/\s+/g, ' '), procedencia: B.procedencia, propiedad: B.propiedad,
        remisiones: [...B.remisiones], producto: B.producto,
        enviado: peso(B.enviado).t ? Math.round(peso(B.enviado).t * 1000) / 1000 : 0,
        recibido: peso(B.recibido).t ? Math.round(peso(B.recibido).t * 1000) / 1000 : 0,
        llegada: B.llegada, descarga: B.descarga, guardia: B.guardia.trim().replace(/\s+/g, ' '),
      };
    }

    function validar() {
      const e = {};
      if (!B.placas.trim()) e.placas = 'Escribe las placas.';
      if (!B.chofer.trim()) e.chofer = 'Escribe el nombre del chofer.';
      if (!B.procedencia) e.procedencia = 'Elige de dónde viene la carga.';
      if (!B.remisiones.length) e.remisiones = 'Agrega al menos una remisión.';
      if (!B.producto) e.producto = 'Elige el producto.';
      if (!peso(B.enviado).t) e.enviado = 'Escribe el peso de la remisión.';
      if (!peso(B.recibido).t) e.recibido = 'Escribe el peso de la báscula.';
      if (!B.guardia.trim()) e.guardia = 'Escribe quién pesó la unidad.';
      if (!B.llegada) e.llegada = 'Indica cuándo llegó.';
      if (!B.descarga) e.descarga = 'Indica cuándo se descargó.';
      if (B.llegada && B.descarga && B.descarga < B.llegada) e.descarga = 'La descarga no puede ser antes de la llegada.';
      return e;
    }

    function sync() {
      ['placas', 'chofer', 'procedencia', 'enviado', 'recibido', 'llegada', 'descarga', 'guardia'].forEach((k) => (B[k] = val(k).value));
      B.propiedad = (form.querySelector('[name=propiedad]:checked') || {}).value || 'propia';
      B.producto = (form.querySelector('[name=producto]:checked') || {}).value || '';
      ['enviado', 'recibido'].forEach((k) => {
        const p = peso(B[k]); const h = form.querySelector(`[data-hint=${k}]`);
        if (p.kg) h.innerHTML = `Se tomó como kilos: <b class="mono">${f.t(p.t)}</b>`;
        else h.textContent = k === 'enviado' ? 'Toneladas, o kilos si prefieres (34520).' : 'Peso neto después de descargar.';
      });
      // Quitar error del campo en cuanto se corrige
      form.querySelectorAll('[aria-invalid=true]').forEach((el) => { const k = el.name || (el.id === 'rem-in' ? 'remisiones' : ''); const ok = k === 'remisiones' ? B.remisiones.length : B[k]; if (ok) { el.removeAttribute('aria-invalid'); const m = form.querySelector(`[data-err=${k}]`); if (m) m.textContent = ''; } });
      // Aviso en vivo contra Catálogos
      [['placas', 'unidades', 'Esta unidad'], ['chofer', 'choferes', 'Este chofer'], ['guardia', 'guardias', 'Este guardia']].forEach(([k, tipo, art]) => {
        const h = form.querySelector(`[data-cat=${k}]`), v = B[k].trim();
        const e = v.length >= 3 ? MP.cat.buscar(tipo, v) : null;
        let html = '', cls = '';
        if (v.length >= 3 && !e) { html = `${MP.icon('sparkles')}<span>No está en la lista. Se dará de alta como nuevo y el jefe lo revisará.</span>`; cls = 'nuevo'; }
        else if (e && !e.activo) { html = `${MP.icon('circle-slash')}<span>${art} está dado de baja. Confirma el dato; la revisión lo va a marcar.</span>`; cls = 'baja'; }
        h.className = `cat-hint${cls ? ` cat-hint--${cls}` : ''}`;
        if (h.dataset.v !== html) { h.dataset.v = html; h.innerHTML = html; MP.icons(h); }
      });
      pintarBascula(main.querySelector('#bascula'), registro());
    }
    sync();
  }

  function pintarBascula(el, r) {
    const listo = r.enviado > 0 && r.recibido > 0 && r.producto;
    const c = MP.calc(r);
    const prod = r.producto ? MP.prod(r.producto) : null;
    const hall = MP.detectar({ ...r, id: '__nuevo__', descarga: r.descarga || MP.iso(MP.TODAY) }, MP.store.state.recepciones)
      .filter((h) => listo || !['tolerancia', 'sobrante', 'capacidad'].includes(h.codigo));
    const estado = listo ? c.estadoTol : 'vacio';
    const L = listo ? MP.TOL_LABEL[c.estadoTol] : null;
    el.innerHTML = `
      <div class="bascula__vis">
        ${MP.svgCamion({ color: prod ? prod.color : '#D3CEC4', placas: r.placas || '— — —', estado, carga: listo ? 0.95 : r.producto ? 0.6 : 0, w: 340 })}
        <p class="bascula__cap">${prod ? esc(prod.nombre) : 'Producto sin elegir'}${r.procedencia ? ` · desde ${esc(MP.proc(r.procedencia).nombre)}` : ''}</p>
      </div>
      <div class="display" role="group" aria-label="Lectura">
        <div class="display__row"><span>Enviado</span><b class="num">${r.enviado ? f.t(r.enviado) : '—'}</b></div>
        <div class="display__row"><span>Recibido</span><b class="num">${r.recibido ? f.t(r.recibido) : '—'}</b></div>
        <div class="display__dif ${listo ? 'is-' + c.estadoTol : ''}">
          <span>Diferencia</span>
          <b class="num">${listo ? f.kg(c.dif * 1000) : '—'}</b>
          <em class="num">${listo ? f.pct(c.pct) : ''}</em>
        </div>
      </div>
      ${prod ? `<div class="bascula__med">${MP.svgMedidor({ pct: listo ? c.pct : null, tol: prod.tol, env: r.enviado || 0, w: 460 })}</div>` : ''}
      ${listo ? `<div class="veredicto veredicto--${L.tono}">${MP.icon(L.icon)}<div><strong>${L.t}</strong><p>${esc(MP.explicaTol(c))}</p></div></div>` : `<p class="bascula__wait">${MP.icon('scale')}Cuando escribas los dos pesos y el producto verás aquí la diferencia.</p>`}
      <div class="revisara">
        <h3>${hall.length ? `El sistema avisará de ${hall.length} punto${hall.length > 1 ? 's' : ''}` : 'Sin avisos por ahora'}</h3>
        ${hall.length ? `<ul>${hall.map((h) => `<li class="n${h.nivel}">${MP.icon(h.nivel >= 3 ? 'octagon-alert' : h.nivel === 2 ? 'triangle-alert' : 'info')}<span>${esc(h.titulo)}</span></li>`).join('')}</ul>` : '<p>No tienes que hacer nada con estos avisos: los revisa el Jefe de Seguridad Industrial.</p>'}
      </div>`;
    MP.icons(el);
  }

  // ------------------------------------------------------------------
  MP.views.misregistros = {
    titulo: 'Mis registros',
    render(main) {
      const st = MP.store.state;
      const lista = [...st.recepciones].sort((a, b) => (a.creado < b.creado ? 1 : -1)).slice(0, 40);
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Mis registros</h1><p class="lead">Las últimas 40 recepciones capturadas y en qué quedó su revisión.</p></div>
        <a class="btn btn--primary" href="#/registrar">${MP.icon('plus')}Registrar recepción</a></div>
        <ul class="regs">${lista.map((x) => {
          const c = MP.calc(x);
          const d = x.revision && MP.DICTAMENES.find((k) => k.id === x.revision.dictamen);
          return `<li class="reg">
            ${MP.svgProducto(x.producto, 40)}
            <div class="reg__main"><strong>${esc(MP.prod(x.producto).nombre)} <span class="muted">· ${esc(MP.proc(x.procedencia).nombre)}</span></strong>
              <span class="muted small"><span class="mono">${esc(x.id)}</span> · ${f.dt(x.llegada)} · <span class="mono">${esc(x.placas)}</span> · ${esc(x.chofer)}${x.guardia ? ` · pesó ${esc(x.guardia)}` : ''}</span></div>
            <div class="reg__dif num ${MP.difCls(c)}">${f.kg(c.dif * 1000)}<small>${f.pct(c.pct)}</small></div>
            <div class="reg__st">${x.estado === 'pendiente' ? MP.chip('muted', 'Pendiente de revisión', 'clock') : d ? MP.chip(d.tono, d.nombre) : ''}</div>
          </li>`;
        }).join('')}</ul>
      </section>`;
      MP.icons(main);
    },
  };
})();
