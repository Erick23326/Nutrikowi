/* ERP · Flejes y diésel: registro de una carga con revisión en vivo del fleje, la lectura y el rendimiento. */
(function () {
  const MP = window.MP, DSL = MP.DSL, f = MP.f, esc = MP.esc;

  // Tanque visto de lado, con el nivel de la carga y el fleje en la tapa
  DSL.svgTanque = function ({ litros = 0, tanque = 0, fleje = '', estado = 'vacio', w = 340 }) {
    const pct = tanque ? Math.max(0, Math.min(1.08, litros / tanque)) : 0;
    const col = { vacio: '#C9C3B8', ok: '#E58A1F', warn: '#E5A11F', danger: '#D3503F' }[estado] || '#E58A1F';
    const x = 30, y = 34, W = 280, H = 96;
    const lvl = y + H - Math.min(1, pct) * H;
    return `<svg class="tanque" viewBox="0 0 340 168" width="${w}" role="img" aria-label="Tanque ${tanque ? `de ${f.n(tanque)} litros` : 'sin unidad'}${litros ? `, carga de ${f.n(litros)} litros` : ''}">
      <defs><clipPath id="tq-clip"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="46"/></clipPath>
        <linearGradient id="tq-met" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F5F0"/><stop offset=".5" stop-color="#E4E0D7"/><stop offset="1" stop-color="#CFC9BE"/></linearGradient></defs>
      <rect x="${x}" y="${y}" width="${W}" height="${H}" rx="46" fill="url(#tq-met)" stroke="#8C857A" stroke-width="2"/>
      <g clip-path="url(#tq-clip)">
        <rect class="tanque__liq" x="${x}" y="${lvl}" width="${W}" height="${y + H - lvl}" fill="${col}" opacity=".88"/>
        <path d="M${x} ${lvl} q 35 -5 70 0 t 70 0 t 70 0 t 70 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
        ${pct > 1.0 ? `<rect x="${x}" y="${y}" width="${W}" height="6" fill="#D3503F"/>` : ''}
      </g>
      ${[90, 170, 250].map((cx) => `<line x1="${cx}" y1="${y + 2}" x2="${cx}" y2="${y + H - 2}" stroke="#8C857A" stroke-opacity=".35"/>`).join('')}
      <rect x="${x + 30}" y="${y - 14}" width="34" height="16" rx="3" fill="#6B655C"/>
      <rect x="${x + 26}" y="${y - 18}" width="42" height="7" rx="2" fill="#4E4943"/>
      <g transform="translate(${x + 72} ${y - 28})">
        <path d="M0 6 h62 l8 8 l-8 8 h-62 z" fill="${fleje ? '#18222B' : '#B8B1A5'}"/>
        <circle cx="62" cy="14" r="2.4" fill="#fff"/>
        <text x="31" y="18.5" text-anchor="middle" font-family="Fira Code, monospace" font-size="10" fill="#fff">${esc(fleje || 'sin fleje').slice(0, 9)}</text>
      </g>
      <line x1="${x + 47}" y1="${y - 18}" x2="${x + 72}" y2="${y - 14}" stroke="#18222B" stroke-width="1.5"/>
      <rect x="${x + 22}" y="${y + H}" width="24" height="18" fill="#8C857A"/><rect x="${x + W - 46}" y="${y + H}" width="24" height="18" fill="#8C857A"/>
      <text x="${x + W - 12}" y="${y + 22}" text-anchor="end" font-family="Fira Code, monospace" font-size="12" fill="#44515E">${tanque ? `${f.n(tanque)} L` : ''}</text>
      ${litros && tanque ? `<text x="${x + W / 2}" y="${Math.max(y + 30, lvl + 26)}" text-anchor="middle" font-family="Fira Sans, sans-serif" font-weight="600" font-size="18" fill="${pct > 0.25 ? '#fff' : '#18222B'}">${f.n(litros)} L · ${f.n(pct * 100)} %</text>` : ''}
    </svg>`;
  };

  const borrador = () => ({ unidad: '', chofer: '', actividad: '', flejesAnt: [], flejes: [], fecha: '', litros: '', km: '', obs: '', responsable: 'Jefe de Seguridad Industrial' });
  let B = borrador();
  let editId = null; // carga que se está corrigiendo
  let altaAbierta = false, actAbierta = false;
  // Abre el formulario con una carga ya guardada para corregirla
  DSL.editarCarga = function (id) {
    const c = DSL.store.state.cargas.find((x) => x.id === id);
    if (!c) return;
    editId = id;
    B = { unidad: c.unidad, chofer: c.chofer, actividad: c.actividad, flejesAnt: [...(c.flejesAnt || [])], flejes: [...(c.flejes || [])], fecha: c.fecha, litros: String(c.litros), km: String(c.km), obs: c.obs || '', responsable: c.responsable || '' };
    MP.closeSheet();
    if (location.hash === '#/diesel') MP.refresh(); else location.hash = '#/diesel';
  };
  const num = (v) => { const n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) ? n : 0; };

  // Carga anterior a la que se captura (o a la que se edita)
  function ultimaDe(uid) {
    const ed = editId && DSL.store.state.cargas.find((c) => c.id === editId);
    const ref = ed ? (B.fecha || ed.fecha) : null;
    return DSL.store.state.cargas.filter((c) => c.unidad === uid && c.id !== editId && (!ref || c.fecha < ref)).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0] || null;
  }

  MP.views.diesel = {
    titulo: 'Registrar carga de diésel',
    render(main) {
      const st = DSL.store.state;
      const hoy = st.cargas.filter((c) => c.fecha.slice(0, 10) === MP.iso(MP.TODAY).slice(0, 10));
      const unidades = st.unidades.filter((u) => u.activo || u.id === B.unidad);
      main.innerHTML = `
      <section class="cap">
        <div class="cap__head">
          <div><h1>${editId ? `Corregir carga <span class="mono">${esc(editId)}</span>` : 'Registrar carga de diésel'}</h1>
          <p class="lead">${editId ? 'Cambia lo que haga falta y guarda. Las alertas y el rendimiento se vuelven a calcular con el historial.' : 'Anota los flejes que encontraste, los nuevos que colocas y la lectura del tablero. El rendimiento y las alertas se calculan solos con el historial de la unidad.'}</p></div>
          <div class="cap__hoy"><span class="num">${f.n(hoy.reduce((s, c) => s + c.litros, 0))}</span><span>litros cargados hoy en ${hoy.length} carga${hoy.length === 1 ? '' : 's'}</span></div>
        </div>
        <div class="cap__grid">
          <form class="cap__form" id="f-dsl" novalidate>
            <fieldset class="grupo">
              <legend><span class="grupo__n">1</span>Unidad y chofer</legend>
              <div class="campos campos--2">
                <label class="campo"><span>Unidad</span>
                  <select name="unidad" required><option value="">Elegir unidad…</option>
                    ${DSL.TIPOS.map((t) => { const l = unidades.filter((u) => u.tipo === t.id); return l.length ? `<optgroup label="${t.nombre}">${l.map((u) => `<option value="${u.id}">${esc(u.id)} · ${esc(u.desc)}${u.placas ? ` · ${esc(u.placas)}` : ''}</option>`).join('')}</optgroup>` : ''; }).join('')}
                  </select>
                  <small class="err" data-err="unidad"></small>
                  <button type="button" class="link prod-add" id="btn-alta-u" aria-expanded="${altaAbierta}" aria-controls="alta-u">${MP.icon('plus')}Unidad nueva</button>
                </label>
                <label class="campo"><span>Chofer u operador</span>
                  <div class="rel"><input name="chofer" maxlength="60" placeholder="Nombre y apellidos" required></div>
                  <small class="err" data-err="chofer"></small>
                </label>
              </div>
              <div class="alta" id="alta-u"${altaAbierta ? '' : ' hidden'}>
                <div class="alta__head">${MP.icon('truck')}<div><strong>Dar de alta una unidad</strong><p>Queda en el catálogo y desde hoy empieza su bitácora individual.</p></div></div>
                <div class="campos campos--3">
                  <label class="campo"><span>Número económico</span><input id="au-id" class="mono upper" maxlength="10" placeholder="U-12"></label>
                  <label class="campo"><span>Marca y modelo</span><input id="au-desc" maxlength="40" placeholder="Kenworth T370 2023"></label>
                  <label class="campo"><span>Tipo</span><select id="au-tipo">${DSL.TIPOS.filter((t) => t.activo !== false).map((t) => `<option value="${t.id}">${t.nombre}${t.medidor === 'h' ? ' (horómetro)' : ''}</option>`).join('')}</select></label>
                  <label class="campo"><span>Placas <em>si tiene</em></span><input id="au-placas" class="mono upper" maxlength="12" placeholder="SN-00-000"></label>
                  <label class="campo"><span>Capacidad del tanque</span><div class="unidad"><input id="au-tanque" class="mono" type="number" min="0" max="2000" placeholder="380"><b>L</b></div></label>
                  <label class="campo"><span>Chofer asignado</span><input id="au-chofer" maxlength="60" placeholder="Opcional"></label>
                </div>
                <small class="err" id="au-err"></small>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" id="au-cancel">Cancelar</button><button type="button" class="btn btn--primary" id="au-ok">${MP.icon('plus')}Dar de alta y usar</button></div>
              </div>
              <label class="campo"><span>Actividad</span>
                <select name="actividad" required><option value="">¿En qué se va a usar?</option>${DSL.ACTIVIDADES.filter((a) => a.activo !== false || a.id === B.actividad).map((a) => `<option value="${a.id}">${esc(a.nombre)}</option>`).join('')}</select>
                <small class="err" data-err="actividad"></small>
                <button type="button" class="link prod-add" id="btn-act" aria-expanded="${actAbierta}">${MP.icon('plus')}Otra actividad</button>
              </label>
              <div class="alta alta--fila" id="alta-act"${actAbierta ? '' : ' hidden'}>
                <label class="campo"><span>Nueva actividad</span><input id="act-nombre" maxlength="40" placeholder="Por ejemplo: Recolección de envases"><small class="err" id="act-err"></small></label>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" id="act-cancel">Cancelar</button><button type="button" class="btn btn--primary" id="act-ok">${MP.icon('plus')}Agregar y usar</button></div>
              </div>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">2</span>Flejes del tanque</legend>
              <p class="grupo__ayuda">Puedes poner los que hagan falta (por ejemplo, uno por tanque o tapa). Escribe el número y presiona Enter o “Agregar”.</p>
              <div class="campos campos--2">
                <div class="campo"><span id="lbl-fa"># Flejes anteriores <em>los que encontraste puestos</em></span>
                  <div class="tags" data-tags="flejesAnt"><div class="tags__list"></div><input class="mono upper" maxlength="200" placeholder="F-018950" aria-labelledby="lbl-fa"><button type="button" class="mini-add">${MP.icon('plus')}Agregar</button></div>
                  <small class="fleje-chk" id="chk-ant" aria-live="polite"></small>
                  <small class="err" data-err="flejesAnt"></small>
                </div>
                <div class="campo"><span id="lbl-fn"># Flejes nuevos <em>los que colocas</em></span>
                  <div class="tags" data-tags="flejes"><div class="tags__list"></div><input class="mono upper" maxlength="200" placeholder="F-018951" aria-labelledby="lbl-fn"><button type="button" class="mini-add">${MP.icon('plus')}Agregar</button></div>
                  <small class="fleje-chk" id="chk-new" aria-live="polite"></small>
                  <small class="err" data-err="flejes"></small>
                </div>
              </div>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">3</span>Carga y lectura</legend>
              <div class="campos campos--3">
                <label class="campo"><span>Fecha y hora</span>
                  <div class="unidad"><input type="datetime-local" name="fecha" required><button type="button" class="mini" id="btn-ahora">Ahora</button></div>
                  <small class="err" data-err="fecha"></small>
                </label>
                <label class="campo"><span>Litros cargados</span>
                  <div class="unidad"><input name="litros" class="mono" inputmode="decimal" placeholder="320" required><b>L</b></div>
                  <small class="hint" id="hint-litros">Lo que marcó la bomba.</small>
                  <small class="err" data-err="litros"></small>
                </label>
                <label class="campo"><span id="lbl-km">Kilometraje al cargar</span>
                  <div class="unidad"><input name="km" class="mono" inputmode="decimal" placeholder="312 850" required><b id="u-km">km</b></div>
                  <small class="hint" id="hint-km">Lo que marca el tablero.</small>
                  <small class="err" data-err="km"></small>
                </label>
              </div>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">4</span>Observaciones y responsable</legend>
              <label class="campo"><span>Observaciones <em>opcional</em></span><textarea name="obs" maxlength="400" rows="3" placeholder="Estado del fleje, si se llenó otro equipo, ruta del día…"></textarea></label>
              <label class="campo campo--guardia"><span>Responsable de la carga</span>
                <div class="rel"><input name="responsable" maxlength="60" required></div>
                <small class="err" data-err="responsable"></small>
              </label>
            </fieldset>

            <div class="cap__acc">
              ${editId ? `<button type="button" class="btn btn--ghost btn--peligro" id="btn-borrar">${MP.icon('trash-2')}Borrar carga</button><button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('x')}Cancelar</button>` : `<button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('eraser')}Limpiar</button>`}
              <button type="submit" class="btn btn--primary btn--lg">${MP.icon('check')}${editId ? 'Guardar cambios' : 'Guardar carga'}</button>
            </div>
          </form>
          <aside class="bascula bomba" id="bomba" aria-live="polite" aria-label="Revisión en vivo"></aside>
        </div>

        <section class="sec">
          <div class="sec__head sec__head--row"><div><h2>Últimas cargas</h2></div><a class="link" href="#/diesel-cargas">Ver bitácora completa ${MP.icon('arrow-right')}</a></div>
          ${DSL.tablaCargas([...st.cargas].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 8), { compacta: true })}
        </section>
      </section>`;
      MP.icons(main);
      montar(main);
    },
  };

  function montar(main) {
    const form = main.querySelector('#f-dsl');
    const val = (n) => form.elements[n];
    const CAMPOS = ['unidad', 'chofer', 'actividad', 'fecha', 'litros', 'km', 'obs', 'responsable'];
    CAMPOS.forEach((k) => (val(k).value = B[k]));

    const st = DSL.store.state;
    MP.sugerir(val('chofer'), () => {
      const c = new Map(); st.listas.choferes.filter((x) => x.activo).forEach((x) => c.set(x.nombre, 0));
      st.cargas.forEach((x) => c.has(x.chofer) && c.set(x.chofer, c.get(x.chofer) + (x.unidad === B.unidad ? 50 : 1)));
      const asig = DSL.unidad(B.unidad).chofer; if (c.has(asig)) c.set(asig, c.get(asig) + 1e4);
      return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => ({ t, sub: t === asig ? 'Asignado a esta unidad' : '' }));
    });
    MP.sugerir(val('responsable'), () => DSL.RESPONSABLES.map((t) => ({ t })));

    // Flejes: varias etiquetas por campo
    main.querySelectorAll('[data-tags]').forEach((box) => {
      const k = box.dataset.tags, inp = box.querySelector('input');
      const agregar = () => {
        const nuevos = DSL.partirFlejes(inp.value);
        nuevos.forEach((x) => { if (!B[k].some((y) => DSL.normFleje(y) === DSL.normFleje(x))) B[k].push(x); });
        inp.value = ''; sync();
      };
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (inp.value.trim()) agregar(); }
        else if (e.key === 'Backspace' && !inp.value && B[k].length) { B[k].pop(); sync(); }
      });
      inp.addEventListener('blur', () => { if (inp.value.trim()) agregar(); });
      box.querySelector('.mini-add').addEventListener('click', () => { agregar(); inp.focus(); });
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-quitar]'); if (b) { B[k].splice(+b.dataset.quitar, 1); sync(); inp.focus(); } else if (e.target === box) inp.focus(); });
    });

    // Actividad nueva sin salir de la captura
    const altaAct = main.querySelector('#alta-act'), btnAct = main.querySelector('#btn-act');
    const abrirAct = (on) => { actAbierta = on; altaAct.hidden = !on; btnAct.setAttribute('aria-expanded', on); if (on) main.querySelector('#act-nombre').focus(); };
    btnAct.addEventListener('click', () => abrirAct(!actAbierta));
    main.querySelector('#act-cancel').addEventListener('click', () => abrirAct(false));
    const okAct = () => {
      const res = DSL.listaAlta('actividades', { nombre: main.querySelector('#act-nombre').value });
      if (res.error) { main.querySelector('#act-err').textContent = res.error; return; }
      sync(); B.actividad = res.item.id; actAbierta = false;
      MP.toast(`Actividad “${res.item.nombre}” agregada`, 'La puedes editar o dar de baja en Catálogos.'); MP.refresh();
    };
    main.querySelector('#act-ok').addEventListener('click', okAct);
    main.querySelector('#act-nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); okAct(); } });

    // Alta de unidad
    const alta = main.querySelector('#alta-u'), btnAlta = main.querySelector('#btn-alta-u');
    const abrir = (on) => { altaAbierta = on; alta.hidden = !on; btnAlta.setAttribute('aria-expanded', on); if (on) main.querySelector('#au-id').focus(); };
    btnAlta.addEventListener('click', () => abrir(!altaAbierta));
    main.querySelector('#au-cancel').addEventListener('click', () => abrir(false));
    main.querySelector('#au-ok').addEventListener('click', () => {
      const g = (id) => main.querySelector(id).value;
      const res = DSL.altaUnidad({ id: g('#au-id'), desc: g('#au-desc'), tipo: g('#au-tipo'), placas: g('#au-placas'), tanque: g('#au-tanque'), chofer: g('#au-chofer') });
      if (res.error) { main.querySelector('#au-err').textContent = res.error; return; }
      altaAbierta = false; sync(); B.unidad = res.unidad.id; if (!B.chofer && res.unidad.chofer) B.chofer = res.unidad.chofer;
      MP.toast(`Unidad ${res.unidad.id} dada de alta`, 'Ya está seleccionada. Su primera carga sirve de punto de partida para medir el rendimiento.');
      MP.refresh();
    });

    main.querySelector('#btn-ahora').addEventListener('click', () => { val('fecha').value = MP.iso(new Date()); sync(); });
    main.querySelector('#btn-limpiar').addEventListener('click', () => { const ed = editId; B = borrador(); editId = null; if (ed) location.hash = '#/diesel-cargas'; else MP.refresh(); });
    const btnBorrar = main.querySelector('#btn-borrar');
    if (btnBorrar) {
      let armado = null;
      btnBorrar.addEventListener('click', () => {
        if (!armado) { btnBorrar.innerHTML = `${MP.icon('trash-2')}Toca otra vez para borrar`; MP.icons(btnBorrar); armado = setTimeout(() => { armado = null; btnBorrar.innerHTML = `${MP.icon('trash-2')}Borrar carga`; MP.icons(btnBorrar); }, 4000); return; }
        clearTimeout(armado);
        const i = st.cargas.findIndex((c) => c.id === editId);
        if (i >= 0) st.cargas.splice(i, 1);
        DSL.store.save();
        MP.toast(`Carga ${editId} borrada`, 'Las alertas de las cargas siguientes se recalcularon.', 'info');
        B = borrador(); editId = null; location.hash = '#/diesel-cargas';
      });
    }
    val('unidad').addEventListener('change', () => {
      const u = DSL.unidad(val('unidad').value);
      if (u.chofer && !val('chofer').value) val('chofer').value = u.chofer;
      const ult = ultimaDe(u.id);
      if (ult && !val('actividad').value) val('actividad').value = ult.actividad;
    });
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);

    form.addEventListener('submit', (ev) => {
      ev.preventDefault(); sync();
      const e = {};
      if (!B.unidad) e.unidad = 'Elige la unidad.';
      if (!B.chofer.trim()) e.chofer = 'Escribe quién la maneja u opera.';
      if (!B.actividad) e.actividad = 'Elige la actividad.';
      main.querySelectorAll('[data-tags] input').forEach((i) => { const k = i.closest('[data-tags]').dataset.tags; DSL.partirFlejes(i.value).forEach((x) => B[k].push(x)); i.value = ''; });
      if (!B.flejesAnt.length) e.flejesAnt = 'Agrega los flejes que encontraste. Si no tenía, escribe SIN-FLEJE.';
      if (!B.flejes.length) e.flejes = 'Agrega al menos un fleje nuevo.';
      if (!B.fecha) e.fecha = 'Indica cuándo se cargó.';
      if (!(num(B.litros) > 0)) e.litros = 'Escribe los litros cargados.';
      if (!(num(B.km) > 0)) e.km = 'Escribe la lectura del tablero.';
      if (!B.responsable.trim()) e.responsable = 'Escribe quién es responsable de la carga.';
      form.querySelectorAll('[data-err]').forEach((el) => { const k = el.dataset.err; el.textContent = e[k] || ''; const inp = val(k) || form.querySelector(`[data-tags=${k}] input`); if (inp) e[k] ? inp.setAttribute('aria-invalid', 'true') : inp.removeAttribute('aria-invalid'); });
      if (Object.keys(e).length) { (form.querySelector('[aria-invalid=true]') || form).focus(); MP.toast('Faltan datos', `Revisa ${Object.keys(e).length} campo${Object.keys(e).length > 1 ? 's' : ''} marcado${Object.keys(e).length > 1 ? 's' : ''} en rojo.`, 'warn'); return; }
      const c = registro();
      const editando = editId;
      if (editando) {
        const orig = st.cargas.find((x) => x.id === editando);
        Object.assign(orig, c, { modificado: MP.iso(new Date()) });
        c.id = editando;
      } else {
        c.id = DSL.store.nextId(); c.creado = MP.iso(new Date());
        st.cargas.push(c);
      }
      DSL.asegurar('choferes', c.chofer); DSL.asegurar('responsables', c.responsable);
      DSL.store.save();
      const a = DSL.a(c);
      const graves = a.alertas.filter((x) => x.nivel >= 2);
      MP.toast(`Carga ${c.id} ${editando ? 'corregida' : 'guardada'}`, graves.length ? `${graves.length} alerta${graves.length > 1 ? 's' : ''}: ${graves.map((x) => x.titulo.toLowerCase()).join('; ')}.` : `${f.n(c.litros)} L a la ${c.unidad}${a.eff ? `, rendimiento ${DSL.rend(a.eff, a.med)}` : ''}.`, graves.some((x) => x.nivel >= 3) ? 'warn' : 'ok');
      B = borrador(); B.responsable = c.responsable; editId = null;
      if (editando) location.hash = '#/diesel-cargas'; else { MP.refresh(); MP.updateTabs(); }
    });

    function registro() {
      return { unidad: B.unidad, chofer: B.chofer.trim().replace(/\s+/g, ' '), actividad: B.actividad, flejesAnt: [...B.flejesAnt], flejes: [...B.flejes], fecha: B.fecha, litros: Math.round(num(B.litros) * 10) / 10, km: num(B.km), obs: B.obs.trim(), responsable: B.responsable.trim() };
    }

    function sync() {
      CAMPOS.forEach((k) => (B[k] = val(k).value));
      const u = B.unidad ? DSL.unidad(B.unidad) : null;
      const med = u ? DSL.medidor(u) : 'km';
      const ult = u ? ultimaDe(u.id) : null;
      main.querySelector('#lbl-km').textContent = med === 'km' ? 'Kilometraje al cargar' : 'Horómetro al cargar';
      main.querySelector('#u-km').textContent = med === 'km' ? 'km' : 'h';
      main.querySelector('#hint-km').innerHTML = ult ? `Última lectura: <b class="mono">${f.n(ult.km)} ${med}</b> el ${f.dateS(ult.fecha)}` : u ? 'Primera carga de la unidad: sirve de punto de partida.' : 'Lo que marca el tablero.';
      main.querySelector('#hint-litros').innerHTML = u && u.tanque ? `Tanque de <b class="mono">${f.n(u.tanque)} L</b>` : 'Lo que marcó la bomba.';
      // Flejes encontrados contra los que dejó la carga anterior; nuevos contra todo lo usado
      const N = DSL.normFleje;
      const dej = ult ? (ult.flejes || []) : [];
      const usadoEn = (x) => st.cargas.find((c) => c.id !== editId && (c.flejes || []).some((y) => N(y) === N(x)));
      const tag = (k, x, i, ok, titulo) => `<span class="tag tag--${ok}" title="${esc(titulo)}">${MP.icon(ok === 'ok' ? 'circle-check' : ok === 'mal' ? 'octagon-alert' : 'tag')}<span class="mono">${esc(x)}</span><button type="button" data-quitar="${i}" aria-label="Quitar ${esc(x)}">${MP.icon('x')}</button></span>`;
      const boxA = main.querySelector('[data-tags=flejesAnt] .tags__list'), boxN = main.querySelector('[data-tags=flejes] .tags__list');
      boxA.innerHTML = B.flejesAnt.map((x, i) => { const ok = !ult ? 'neutro' : dej.some((y) => N(y) === N(x)) ? 'ok' : 'mal'; return tag('flejesAnt', x, i, ok, ok === 'ok' ? 'Coincide con lo registrado' : ok === 'mal' ? 'No estaba registrado' : ''); }).join('');
      boxN.innerHTML = B.flejes.map((x, i) => { const u2 = usadoEn(x); const rep = B.flejesAnt.some((y) => N(y) === N(x)); return tag('flejes', x, i, u2 || rep ? 'mal' : 'ok', u2 ? `Ya se usó en ${u2.id}` : rep ? 'Es igual a uno anterior' : 'Folio nuevo'); }).join('');
      MP.icons(boxA); MP.icons(boxN);
      const chA = main.querySelector('#chk-ant'), chN = main.querySelector('#chk-new');
      let hA = '', cA = '';
      if (ult) {
        const falta = dej.filter((y) => !B.flejesAnt.some((x) => N(x) === N(y)));
        const extra = B.flejesAnt.filter((x) => !dej.some((y) => N(y) === N(x)));
        if (!B.flejesAnt.length) { hA = `${MP.icon('tag')}<span>Registrados el ${f.dateS(ult.fecha)}: <b class="mono">${esc(DSL.flejesTxt(dej))}</b> (${dej.length}). Escribe los que encontraste sin copiarlos.</span>`; cA = 'info'; }
        else if (!falta.length && !extra.length) { hA = `${MP.icon('circle-check')}<span>${dej.length > 1 ? `Los ${dej.length} coinciden` : 'Coincide'} con lo que se dejó el ${f.dateS(ult.fecha)}.</span>`; cA = 'ok'; }
        else { hA = `${MP.icon('octagon-alert')}<span>No cuadra con lo del ${f.dateS(ult.fecha)} (${esc(DSL.flejesTxt(dej))}).${falta.length ? ` Falta: <b class="mono">${esc(falta.join(', '))}</b>.` : ''}${extra.length ? ` No registrado: <b class="mono">${esc(extra.join(', '))}</b>.` : ''}</span>`; cA = 'danger'; }
      } else if (u) { hA = `${MP.icon('info')}<span>La unidad no tiene cargas previas para comparar.</span>`; cA = 'info'; }
      chA.className = `fleje-chk${cA ? ' fleje-chk--' + cA : ''}`; chA.innerHTML = hA;
      let hN = '', cN = '';
      if (B.flejes.length) {
        const malos = B.flejes.filter((x) => usadoEn(x) || B.flejesAnt.some((y) => N(y) === N(x)));
        if (malos.length) { hN = `${MP.icon('octagon-alert')}<span>${malos.map((x) => { const u2 = usadoEn(x); return u2 ? `${esc(x)} ya se usó en ${esc(u2.id)} (${esc(u2.unidad)}, ${f.dateS(u2.fecha)})` : `${esc(x)} es igual a uno anterior`; }).join('; ')}.</span>`; cN = 'danger'; }
        else { hN = `${MP.icon('circle-check')}<span>${B.flejes.length > 1 ? `${B.flejes.length} folios nuevos` : 'Folio nuevo'}, no se habían usado.${dej.length && B.flejes.length !== dej.length ? ` Antes llevaba ${dej.length}.` : ''}</span>`; cN = dej.length && B.flejes.length !== dej.length ? 'warn' : 'ok'; }
      }
      chN.className = `fleje-chk${cN ? ' fleje-chk--' + cN : ''}`; chN.innerHTML = hN;
      MP.icons(chA); MP.icons(chN);
      form.querySelectorAll('[data-tags] input[aria-invalid=true]').forEach((el) => { const k = el.closest('[data-tags]').dataset.tags; if (B[k].length) { el.removeAttribute('aria-invalid'); form.querySelector(`[data-err=${k}]`).textContent = ''; } });
      form.querySelectorAll('[aria-invalid=true]').forEach((el) => { if (el.name && B[el.name]) { el.removeAttribute('aria-invalid'); const m = form.querySelector(`[data-err=${el.name}]`); if (m) m.textContent = ''; } });
      pintar(main.querySelector('#bomba'), registro(), u, ult);
    }
    sync();
  }

  function pintar(el, r, u, ult) {
    if (!u) {
      el.innerHTML = `<div class="bascula__vis">${DSL.svgTanque({})}<p class="bascula__cap">Elige la unidad para ver su tanque e historial</p></div>
        <p class="bascula__wait">${MP.icon('fuel')}Al llenar los datos verás aquí el recorrido desde la última carga, el rendimiento y si el fleje cuadra.</p>`;
      MP.icons(el); return;
    }
    const med = DSL.medidor(u);
    const listo = r.litros > 0 && r.km > 0 && r.fecha;
    const a = listo ? DSL.simular(r, editId) : null;
    const normal = DSL.normal(u.id);
    const alertas = a ? a.alertas : [];
    const nivel = alertas.reduce((m, x) => Math.max(m, x.nivel), 0);
    const estado = !listo ? 'vacio' : nivel >= 3 ? 'danger' : nivel === 2 ? 'warn' : 'ok';
    const desv = a && a.desv != null ? a.desv : null;
    const cls = desv == null ? '' : desv <= -DSL.store.state.ajustes.graveRend ? 'is-grave' : desv <= -DSL.store.state.ajustes.alertaRend ? 'is-fuera' : 'is-ok';
    el.innerHTML = `
      <div class="bascula__vis">${DSL.svgTanque({ litros: r.litros, tanque: u.tanque, fleje: r.flejes.length > 1 ? `${r.flejes[0]} +${r.flejes.length - 1}` : r.flejes[0] || '', estado })}
        <p class="bascula__cap"><b>${esc(u.id)}</b> · ${esc(u.desc)} · ${DSL.tipo(u.tipo).nombre}</p></div>
      <div class="display" role="group" aria-label="Lectura">
        <div class="display__row"><span>${med === 'km' ? 'Recorrido' : 'Horas trabajadas'} desde la última carga</span><b class="num">${a && a.recorrido != null ? `${f.n(a.recorrido)} ${med}` : '—'}</b></div>
        <div class="display__row"><span>Rendimiento normal de la unidad</span><b class="num">${DSL.rend(normal, med)}</b></div>
        <div class="display__dif ${cls}">
          <span>Rendimiento de esta carga</span>
          <b class="num">${a && a.eff ? DSL.rend(a.eff, med) : '—'}</b>
          <em class="num">${desv != null ? `${Math.abs(desv) < 0.5 ? 'igual a lo' : (desv >= 0 ? '+' : '−') + f.n(Math.abs(desv)) + ' % vs.'} normal` : ''}</em>
        </div>
      </div>
      ${listo ? (a.exceso > 1 ? `<div class="veredicto veredicto--${estado === 'danger' ? 'danger' : 'warn'}">${MP.icon('fuel')}<div><strong>${f.n(a.exceso)} L más de lo esperado</strong><p>Para ${f.n(a.recorrido)} ${med} lo normal son unos ${f.n(r.litros - a.exceso)} L. A ${f.money(DSL.store.state.ajustes.precioLitro)} el litro son ${f.money(a.exceso * DSL.store.state.ajustes.precioLitro)}.</p></div></div>`
        : a.eff ? `<div class="veredicto veredicto--ok">${MP.icon('circle-check')}<div><strong>Rendimiento normal</strong><p>La carga corresponde a lo que la unidad ${med === 'km' ? 'recorrió' : 'trabajó'} desde la última vez.</p></div></div>` : '')
        : `<p class="bascula__wait">${MP.icon('gauge')}Escribe litros, lectura y fecha para calcular el rendimiento.</p>`}
      <div class="revisara">
        <h3>${alertas.length ? `Se guardará con ${alertas.length} alerta${alertas.length > 1 ? 's' : ''}` : 'Sin alertas por ahora'}</h3>
        ${alertas.length ? `<ul>${alertas.map((h) => `<li class="n${h.nivel}">${MP.icon(h.nivel >= 3 ? 'octagon-alert' : h.nivel === 2 ? 'triangle-alert' : 'info')}<span>${esc(h.titulo)}</span></li>`).join('')}</ul>` : `<p>${ult ? `Última carga: ${f.n(ult.litros)} L el ${f.dt(ult.fecha)} con ${esc(ult.chofer)}.` : 'Primera carga registrada de esta unidad.'}</p>`}
      </div>`;
    MP.icons(el);
  }
})();
