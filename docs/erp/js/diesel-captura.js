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

  const borrador = () => ({ unidad: '', chofer: '', actividad: '', flejeAnt: '', fleje: '', fecha: '', litros: '', km: '', obs: '', responsable: 'Jefe de Seguridad Industrial' });
  let B = borrador();
  let altaAbierta = false;
  const num = (v) => { const n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) ? n : 0; };

  function ultimaDe(uid) {
    return DSL.store.state.cargas.filter((c) => c.unidad === uid).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0] || null;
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
          <div><h1>Registrar carga de diésel</h1>
          <p class="lead">Anota el fleje que encontraste, el nuevo que colocas y la lectura del tablero. El rendimiento y las alertas se calculan solos con el historial de la unidad.</p></div>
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
                  <label class="campo"><span>Tipo</span><select id="au-tipo">${DSL.TIPOS.map((t) => `<option value="${t.id}">${t.nombre}${t.medidor === 'h' ? ' (horómetro)' : ''}</option>`).join('')}</select></label>
                  <label class="campo"><span>Placas <em>si tiene</em></span><input id="au-placas" class="mono upper" maxlength="12" placeholder="SN-00-000"></label>
                  <label class="campo"><span>Capacidad del tanque</span><div class="unidad"><input id="au-tanque" class="mono" type="number" min="0" max="2000" placeholder="380"><b>L</b></div></label>
                  <label class="campo"><span>Chofer asignado</span><input id="au-chofer" maxlength="60" placeholder="Opcional"></label>
                </div>
                <small class="err" id="au-err"></small>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" id="au-cancel">Cancelar</button><button type="button" class="btn btn--primary" id="au-ok">${MP.icon('plus')}Dar de alta y usar</button></div>
              </div>
              <label class="campo"><span>Actividad</span>
                <select name="actividad" required><option value="">¿En qué se va a usar?</option>${DSL.ACTIVIDADES.map((a) => `<option value="${a.id}">${esc(a.nombre)}</option>`).join('')}</select>
                <small class="err" data-err="actividad"></small>
              </label>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">2</span>Flejes del tanque</legend>
              <div class="campos campos--2">
                <label class="campo"><span># Fleje anterior <em>el que encontraste puesto</em></span>
                  <input name="flejeAnt" class="mono upper" maxlength="14" placeholder="F-018950" required>
                  <small class="fleje-chk" id="chk-ant" aria-live="polite"></small>
                  <small class="err" data-err="flejeAnt"></small>
                </label>
                <label class="campo"><span># Fleje nuevo <em>el que colocas</em></span>
                  <input name="fleje" class="mono upper" maxlength="14" placeholder="F-018951" required>
                  <small class="fleje-chk" id="chk-new" aria-live="polite"></small>
                  <small class="err" data-err="fleje"></small>
                </label>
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
              <button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('eraser')}Limpiar</button>
              <button type="submit" class="btn btn--primary btn--lg">${MP.icon('check')}Guardar carga</button>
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
    const CAMPOS = ['unidad', 'chofer', 'actividad', 'flejeAnt', 'fleje', 'fecha', 'litros', 'km', 'obs', 'responsable'];
    CAMPOS.forEach((k) => (val(k).value = B[k]));

    const st = DSL.store.state;
    MP.sugerir(val('chofer'), () => {
      const c = new Map(); st.cargas.forEach((x) => x.chofer && c.set(x.chofer, (c.get(x.chofer) || 0) + (x.unidad === B.unidad ? 50 : 1)));
      st.unidades.forEach((u) => u.chofer && c.set(u.chofer, (c.get(u.chofer) || 0) + (u.id === B.unidad ? 100 : 0)));
      return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => ({ t, sub: t === DSL.unidad(B.unidad).chofer ? 'Asignado a esta unidad' : '' }));
    });
    MP.sugerir(val('responsable'), () => [...new Set([...DSL.RESPONSABLES, ...st.cargas.map((x) => x.responsable)])].filter(Boolean).map((t) => ({ t })));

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
    main.querySelector('#btn-limpiar').addEventListener('click', () => { B = borrador(); MP.refresh(); });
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
      if (!B.flejeAnt.trim()) e.flejeAnt = 'Escribe el fleje que encontraste. Si no tenía, escribe SIN FLEJE.';
      if (!B.fleje.trim()) e.fleje = 'Escribe el número del fleje nuevo.';
      if (!B.fecha) e.fecha = 'Indica cuándo se cargó.';
      if (!(num(B.litros) > 0)) e.litros = 'Escribe los litros cargados.';
      if (!(num(B.km) > 0)) e.km = 'Escribe la lectura del tablero.';
      if (!B.responsable.trim()) e.responsable = 'Escribe quién es responsable de la carga.';
      form.querySelectorAll('[data-err]').forEach((el) => { const k = el.dataset.err; el.textContent = e[k] || ''; const inp = val(k); if (inp) e[k] ? inp.setAttribute('aria-invalid', 'true') : inp.removeAttribute('aria-invalid'); });
      if (Object.keys(e).length) { (form.querySelector('[aria-invalid=true]') || form).focus(); MP.toast('Faltan datos', `Revisa ${Object.keys(e).length} campo${Object.keys(e).length > 1 ? 's' : ''} marcado${Object.keys(e).length > 1 ? 's' : ''} en rojo.`, 'warn'); return; }
      const c = registro();
      c.id = DSL.store.nextId(); c.creado = MP.iso(new Date());
      st.cargas.push(c);
      DSL.store.save();
      const a = DSL.a(c);
      const graves = a.alertas.filter((x) => x.nivel >= 2);
      MP.toast(`Carga ${c.id} guardada`, graves.length ? `${graves.length} alerta${graves.length > 1 ? 's' : ''}: ${graves.map((x) => x.titulo.toLowerCase()).join('; ')}.` : `${f.n(c.litros)} L a la ${c.unidad}${a.eff ? `, rendimiento ${DSL.rend(a.eff, a.med)}` : ''}.`, graves.some((x) => x.nivel >= 3) ? 'warn' : 'ok');
      B = borrador(); B.responsable = c.responsable;
      MP.refresh(); MP.updateTabs();
    });

    function registro() {
      return { unidad: B.unidad, chofer: B.chofer.trim().replace(/\s+/g, ' '), actividad: B.actividad, flejeAnt: B.flejeAnt.trim().toUpperCase(), fleje: B.fleje.trim().toUpperCase(), fecha: B.fecha, litros: Math.round(num(B.litros) * 10) / 10, km: num(B.km), obs: B.obs.trim(), responsable: B.responsable.trim() };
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
      // Fleje anterior contra el último registrado
      const chA = main.querySelector('#chk-ant'), chN = main.querySelector('#chk-new');
      let hA = '', cA = '';
      if (ult) {
        if (!B.flejeAnt.trim()) { hA = `${MP.icon('tag')}<span>Último registrado: <b class="mono">${esc(ult.fleje)}</b>. Escribe el que encontraste sin copiarlo.</span>`; cA = 'info'; }
        else if (DSL.normFleje(B.flejeAnt) === DSL.normFleje(ult.fleje)) { hA = `${MP.icon('circle-check')}<span>Coincide con el que se dejó el ${f.dateS(ult.fecha)}.</span>`; cA = 'ok'; }
        else { hA = `${MP.icon('octagon-alert')}<span>No coincide: el ${f.dateS(ult.fecha)} se dejó el <b class="mono">${esc(ult.fleje)}</b>.</span>`; cA = 'danger'; }
      } else if (u) { hA = `${MP.icon('info')}<span>La unidad no tiene cargas previas para comparar.</span>`; cA = 'info'; }
      chA.className = `fleje-chk${cA ? ' fleje-chk--' + cA : ''}`; chA.innerHTML = hA;
      let hN = '', cN = '';
      if (B.fleje.trim()) {
        const usado = st.cargas.find((c) => DSL.normFleje(c.fleje) === DSL.normFleje(B.fleje));
        if (usado) { hN = `${MP.icon('octagon-alert')}<span>Ya se usó en ${esc(usado.id)} (${esc(usado.unidad)}, ${f.dateS(usado.fecha)}).</span>`; cN = 'danger'; }
        else if (DSL.normFleje(B.fleje) === DSL.normFleje(B.flejeAnt)) { hN = `${MP.icon('triangle-alert')}<span>Es el mismo número que el anterior.</span>`; cN = 'warn'; }
        else { hN = `${MP.icon('circle-check')}<span>Folio nuevo, no se había usado.</span>`; cN = 'ok'; }
      }
      chN.className = `fleje-chk${cN ? ' fleje-chk--' + cN : ''}`; chN.innerHTML = hN;
      MP.icons(chA); MP.icons(chN);
      form.querySelectorAll('[aria-invalid=true]').forEach((el) => { if (B[el.name]) { el.removeAttribute('aria-invalid'); const m = form.querySelector(`[data-err=${el.name}]`); if (m) m.textContent = ''; } });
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
    const a = listo ? DSL.simular(r) : null;
    const normal = DSL.normal(u.id);
    const alertas = a ? a.alertas : [];
    const nivel = alertas.reduce((m, x) => Math.max(m, x.nivel), 0);
    const estado = !listo ? 'vacio' : nivel >= 3 ? 'danger' : nivel === 2 ? 'warn' : 'ok';
    const desv = a && a.desv != null ? a.desv : null;
    const cls = desv == null ? '' : desv <= -DSL.store.state.ajustes.graveRend ? 'is-grave' : desv <= -DSL.store.state.ajustes.alertaRend ? 'is-fuera' : 'is-ok';
    el.innerHTML = `
      <div class="bascula__vis">${DSL.svgTanque({ litros: r.litros, tanque: u.tanque, fleje: r.fleje, estado })}
        <p class="bascula__cap"><b>${esc(u.id)}</b> · ${esc(u.desc)} · ${DSL.tipo(u.tipo).nombre}</p></div>
      <div class="display" role="group" aria-label="Lectura">
        <div class="display__row"><span>${med === 'km' ? 'Recorrido' : 'Horas trabajadas'} desde la última carga</span><b class="num">${a && a.recorrido != null ? `${f.n(a.recorrido)} ${med}` : '—'}</b></div>
        <div class="display__row"><span>Rendimiento normal de la unidad</span><b class="num">${DSL.rend(normal, med)}</b></div>
        <div class="display__dif ${cls}">
          <span>Rendimiento de esta carga</span>
          <b class="num">${a && a.eff ? DSL.rend(a.eff, med) : '—'}</b>
          <em class="num">${desv != null ? `${desv >= 0 ? '+' : '−'}${f.n(Math.abs(desv))} % vs. normal` : ''}</em>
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
