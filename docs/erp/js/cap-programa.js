/* ERP · Capacitación: programa de sesiones (como órdenes de trabajo), necesidades sin programar
   y formulario para registrar una capacitación impartida o programar una nueva. */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  const P = { hist: 'realizada', q: '' };

  MP.views['cap-programa'] = {
    titulo: 'Programa',
    render(main) {
      const st = CAP.store.state;
      const hoy = CAP.hoy();
      const prox = CAP.proximas();
      const por = prox.filter((s) => s.fecha < hoy);
      const fut = prox.filter((s) => s.fecha >= hoy);
      const nec = CAP.necesidades();
      const q = MP.norm(P.q);
      const hist = st.sesiones.filter((s) => s.estado === P.hist && (!q || MP.norm(`${s.id} ${CAP.curso(s.curso).nombre} ${s.instructor} ${s.lugar}`).includes(q))).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      const fila = (s) => { const c = CAP.curso(s.curso); return `<tr data-ses="${esc(s.id)}" tabindex="0" class="${s.fecha < hoy && s.estado === 'programada' ? 'is-tarde' : ''}">
        <td><b class="mono">${esc(s.id)}</b></td>
        <td><span class="ent">${CAP.icoCurso(c)}<span>${esc(c.nombre)}<small>${esc(c.clave || '')}</small></span></span></td>
        <td class="mono">${f.date(s.fecha)}<small class="kp-sub">${esc(s.hora)} · ${f.n1(s.horas)} h</small></td>
        <td>${esc(s.lugar)}<small class="kp-sub">${esc(s.instructor)}</small></td>
        <td>${CAP.tipoChip(s.tipo)}</td>
        <td class="r"><span class="kp-prox__n">${MP.icon('users')}${s.estado === 'realizada' ? `${s.asistentes.length}/${s.participantes.length}` : s.participantes.length}</span></td>
        <td>${CAP.chipSes(s)}</td>
        <td class="r"><button type="button" class="btn btn--sm btn--ghost" data-accion data-lista="${esc(s.id)}" title="Lista de asistencia en PDF" aria-label="Lista de asistencia en PDF de ${esc(s.id)}">${MP.icon('file-down')}</button></td></tr>`; };
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>Programa de capacitación</h1><p class="lead">Cada sesión es como una orden de trabajo: se programa con su lista de convocados, se imparte y se cierra pasando lista. Al cerrarla, cada asistente queda registrado con su fecha, vencimiento y folio DC-3.</p></div>
          <a class="btn btn--primary" href="#/cap-registro">${MP.icon('calendar-plus')}Programar sesión</a></div>
        <div class="pt-kpis kp-kpis4">
          <div class="pt-kpi ${por.length ? 'pt-kpi--warn' : ''}"><span class="pt-kpi__t">${MP.icon('clipboard-check')}Falta pasar lista</span><b class="num">${por.length}</b><span>sesiones ya ocurridas</span></div>
          <div class="pt-kpi kp-kpi--prog"><span class="pt-kpi__t">${MP.icon('calendar-plus')}Programadas</span><b class="num">${fut.length}</b><span>${fut.reduce((a, s) => a + s.participantes.length, 0)} personas convocadas</span></div>
          <div class="pt-kpi pt-kpi--danger"><span class="pt-kpi__t">${MP.icon('list-todo')}Sin programar</span><b class="num">${nec.reduce((a, x) => a + x.sin.length, 0)}</b><span>en ${nec.length} curso${nec.length === 1 ? '' : 's'}</span></div>
          <div class="pt-kpi pt-kpi--ok"><span class="pt-kpi__t">${MP.icon('circle-check')}Realizadas en ${hoy.slice(0, 4)}</span><b class="num">${st.sesiones.filter((s) => s.estado === 'realizada' && s.fecha.slice(0, 4) === hoy.slice(0, 4)).length}</b><span>${st.sesiones.filter((s) => s.estado === 'cancelada' && s.fecha.slice(0, 4) === hoy.slice(0, 4)).length} canceladas</span></div>
        </div>

        <div class="sec__head"><h2>Sesiones programadas</h2><p>Por fecha. Las que ya pasaron necesitan que pases lista para contar.</p></div>
        ${prox.length ? `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla kp-tabla kp-tabla--ses"><thead><tr><th scope="col">Sesión</th><th scope="col">Curso</th><th scope="col">Fecha</th><th scope="col">Lugar e instructor</th><th scope="col">Tipo</th><th scope="col" class="r">Personas</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">PDF</span></th></tr></thead><tbody>${prox.map(fila).join('')}</tbody></table></div>` : MP.empty('calendar', 'Sin sesiones programadas', 'Usa “Programar” en las necesidades de abajo.')}

        <div class="sec">
          <div class="sec__head"><h2>Necesidades sin programar</h2><p>Quién necesita cada curso y todavía no está en ninguna sesión. “Programar” arma la sesión con estas personas.</p></div>
          ${nec.length ? `<div class="kp-necs">${nec.map((x) => `<article class="kp-necc">
            <header>${CAP.icoCurso(x.c)}<div><b>${esc(x.c.nombre)}</b><small>${esc(x.c.clave || '')} · ${CAP.tipoChip(x.c.tipo)}</small></div></header>
            <div class="kp-necc__n">${x.venc ? `<span class="kp-st kp-st--vencido">${MP.icon('calendar-x-2')}${x.venc} vencido${x.venc === 1 ? '' : 's'}</span>` : ''}${x.pend ? `<span class="kp-st kp-st--pendiente">${MP.icon('circle-dashed')}${x.pend} pendiente${x.pend === 1 ? '' : 's'}</span>` : ''}${x.porv ? `<span class="kp-st kp-st--porvencer">${MP.icon('calendar-clock')}${x.porv} por vencer</span>` : ''}</div>
            <ul class="kp-necc__p">${x.sin.slice(0, 5).map((y) => `<li data-trab="${esc(y.t.id)}">${MP.avatar(y.t.nombre, 'avatar--sm')}<span>${esc(y.t.nombre)}<small>${esc(CAP.puesto(y.t.puesto).nombre)} · ${esc(CAP.estadoTxt(y.e).toLowerCase())}</small></span></li>`).join('')}${x.sin.length > 5 ? `<li class="muted small">y ${x.sin.length - 5} más</li>` : ''}</ul>
            <button type="button" class="btn btn--primary btn--sm" data-prog="${esc(x.c.id)}">${MP.icon('calendar-plus')}Programar a ${x.sin.length}</button>
          </article>`).join('')}</div>` : `<p class="ok-line">${MP.icon('circle-check')}Todas las necesidades ya están programadas.</p>`}
        </div>

        <div class="sec">
          <div class="sec__head sec__head--row"><div><h2>Historial</h2><p>Sesiones cerradas. Toca una para ver la asistencia y los folios DC-3.</p></div>
            <div class="filtros"><div class="seg seg--sm" role="radiogroup" aria-label="Estado">${[['realizada', 'Realizadas'], ['cancelada', 'Canceladas']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${P.hist === k ? ' is-on' : ''}" aria-checked="${P.hist === k}" data-h="${k}">${t}</button>`).join('')}</div>
            <label class="sel sel--q">${MP.icon('search')}<span class="sr-only">Buscar</span><input id="p-q" type="search" placeholder="Curso, instructor, CAP-…" value="${esc(P.q)}"></label></div></div>
          ${hist.length ? `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla kp-tabla kp-tabla--ses"><thead><tr><th scope="col">Sesión</th><th scope="col">Curso</th><th scope="col">Fecha</th><th scope="col">Lugar e instructor</th><th scope="col">Tipo</th><th scope="col" class="r">Asistencia</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">PDF</span></th></tr></thead><tbody>${hist.slice(0, 40).map(fila).join('')}</tbody></table></div>${hist.length > 40 ? `<p class="muted small">Se muestran 40 de ${hist.length}. Usa la búsqueda para encontrar otras.</p>` : ''}` : MP.empty('search', 'Sin resultados', 'Prueba con otra búsqueda.')}
        </div>
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-prog]').forEach((b) => b.addEventListener('click', () => { const x = nec.find((n) => n.c.id === b.dataset.prog); CAP.borrador = { curso: x.c.id, ids: x.sin.map((y) => y.t.id) }; location.hash = '#/cap-registro'; }));
      main.querySelectorAll('[data-lista]').forEach((b) => b.addEventListener('click', () => CAP.pdfLista(b.dataset.lista, b)));
      main.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { P.hist = b.dataset.h; MP.refresh(); }));
      let tq; main.querySelector('#p-q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { P.q = e.target.value; MP.refresh(); const i = document.getElementById('p-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    },
  };

  // ------------------------------------------------------------------
  // Registrar / programar
  // ------------------------------------------------------------------
  let R = null;
  function nuevo(params) {
    const st = CAP.store.state;
    const hoy = CAP.hoy();
    const editar = params.get('s') ? CAP.sesion(params.get('s')) : null;
    const r = { editar: editar ? editar.id : null, curso: '', modo: 'imp', fecha: hoy, hora: '08:00', horas: '', vence: '', venceManual: false, instructor: '', lugar: 'Sala de capacitación', tipo: '', dc3: null, sel: new Set(), q: '', fg: '', fp: '', ver: 'aplica', nota: '' };
    if (editar) Object.assign(r, { curso: editar.curso, modo: 'prog', fecha: editar.fecha, hora: editar.hora, horas: editar.horas, instructor: editar.instructor, lugar: editar.lugar, tipo: editar.tipo, sel: new Set(editar.participantes), nota: editar.nota || '' });
    if (params.get('f')) { r.fecha = params.get('f'); if (r.fecha > hoy) r.modo = 'prog'; }
    if (params.get('c')) r.curso = params.get('c');
    if (params.get('t')) { const t = CAP.trab(params.get('t')); r.sel.add(t.id); const sig = CAP.siguiente(t); if (sig.length && !r.curso) r.curso = sig[0].c.id; r.ver = 'sel'; }
    if (CAP.borrador) { r.curso = CAP.borrador.curso; r.sel = new Set(CAP.borrador.ids); r.modo = 'prog'; r.fecha = CAP.masDias(hoy, 7); CAP.borrador = null; }
    if (r.curso) aplicarCurso(r, !editar);
    if (!r.curso && r.ver !== 'sel') r.ver = 'todos';
    void st;
    return r;
  }
  function aplicarCurso(r, todo) {
    const c = CAP.curso(r.curso);
    if (todo) { r.horas = c.horas; r.tipo = c.tipo; r.dc3 = c.dc3; r.instructor = c.tipo === 'externo' ? c.proveedor || '' : r.instructor || ''; }
    if (!r.venceManual) r.vence = c.vigencia ? CAP.masMeses(r.fecha, c.vigencia) : '';
  }
  const instructores = () => [...new Set(CAP.store.state.sesiones.map((s) => s.instructor).filter((x) => x && x !== 'Expediente').concat(CAP.store.state.cursos.map((c) => c.proveedor).filter(Boolean)))].sort((a, b) => a.localeCompare(b, 'es')).map((t) => ({ t }));

  function listaGente() {
    const st = CAP.store.state;
    const c = R.curso ? CAP.curso(R.curso) : null;
    const q = MP.norm(R.q);
    let l = CAP.activos().filter((t) => (!R.fg || t.grupo === R.fg) && (!R.fp || t.puesto === R.fp) && (!q || MP.norm(`${t.nombre} ${t.num}`).includes(q)));
    if (R.ver === 'aplica' && c) l = l.filter((t) => CAP.aplica(t, c));
    if (R.ver === 'falta' && c) l = l.filter((t) => CAP.aplica(t, c) && CAP.estado(t, c).id !== 'vigente');
    if (R.ver === 'sel') l = l.filter((t) => R.sel.has(t.id));
    const items = l.map((t) => ({ t, e: c ? CAP.estado(t, c) : null, ap: c ? CAP.aplica(t, c) : true }))
      .sort((a, b) => (a.e && b.e ? a.e.orden - b.e.orden : 0) || a.t.nombre.localeCompare(b.t.nombre, 'es'));
    void st;
    return items;
  }
  function pintarGente(root) {
    const box = root.querySelector('#rg-gente');
    const items = listaGente();
    box.innerHTML = items.length ? items.map(({ t, e, ap }) => `<label class="kp-pk${R.sel.has(t.id) ? ' is-on' : ''}">
      <input type="checkbox" value="${esc(t.id)}"${R.sel.has(t.id) ? ' checked' : ''}>
      ${MP.avatar(t.nombre, 'avatar--sm')}<span class="kp-pk__n"><b>${esc(t.nombre)}</b><small>${esc(CAP.puesto(t.puesto).nombre)} · ${esc(CAP.grupo(t.grupo).nombre)}</small></span>
      <span class="kp-pk__e">${e ? (ap ? `${CAP.chip(e, e.prog ? `En ${e.prog.id}` : null)}<small>${esc(CAP.estadoTxt(e))}</small>` : '<small class="muted">No le corresponde</small>') : ''}</span></label>`).join('') : MP.empty('users', 'Nadie con esos filtros', R.ver === 'falta' ? 'Todos los que deben tomarlo ya lo tienen vigente.' : 'Cambia los filtros o la búsqueda.');
    MP.icons(box);
    box.querySelectorAll('input').forEach((i) => i.addEventListener('change', () => { if (i.checked) R.sel.add(i.value); else R.sel.delete(i.value); i.closest('.kp-pk').classList.toggle('is-on', i.checked); resumen(root); }));
  }
  function resumen(root) {
    const c = R.curso ? CAP.curso(R.curso) : null;
    const n = R.sel.size;
    const sel = [...R.sel].map((id) => CAP.trab(id));
    const cambian = c ? sel.filter((t) => CAP.aplica(t, c) && CAP.estado(t, c).id !== 'vigente').length : 0;
    const noAplica = c ? sel.filter((t) => !CAP.aplica(t, c)).length : 0;
    const imp = R.modo === 'imp';
    const dc3 = R.dc3 != null ? R.dc3 : c && c.dc3;
    root.querySelector('#rg-res').innerHTML = `
      <div class="kp-res__top">${c ? CAP.icoCurso(c) : MP.icon('graduation-cap')}<div><span>${imp ? 'Registrar capacitación impartida' : R.editar ? `Editar ${esc(R.editar)}` : 'Programar sesión'}</span><b>${c ? esc(c.nombre) : 'Elige un curso'}</b></div></div>
      <dl class="kp-res__dl">
        <div><dt>${imp ? 'Fecha de aplicación' : 'Fecha'}</dt><dd>${R.fecha ? f.date(R.fecha) : '—'}${!imp && R.hora ? ` · ${esc(R.hora)}` : ''}</dd></div>
        ${imp ? `<div><dt>Vence</dt><dd>${R.vence ? f.date(R.vence) : 'No aplica'}</dd></div>` : ''}
        <div><dt>Participantes</dt><dd><b class="num">${n}</b></dd></div>
        <div><dt>Horas-hombre</dt><dd class="num">${f.n1(n * (+R.horas || 0))}</dd></div>
        ${imp ? `<div><dt>Constancias DC-3</dt><dd>${dc3 ? `${n} folio${n === 1 ? '' : 's'} nuevo${n === 1 ? '' : 's'}` : 'No lleva'}</dd></div>` : ''}
      </dl>
      ${c && n ? `<p class="kp-res__p">${MP.icon(imp ? 'trending-up' : 'calendar-plus')}${imp ? `${cambian} persona${cambian === 1 ? '' : 's'} pasa${cambian === 1 ? '' : 'n'} a <b>vigente</b>.` : `${cambian} de ${n} lo necesitan; quedarán como <b>programados</b>.`}</p>` : ''}
      ${noAplica ? `<p class="kp-res__p kp-res__p--w">${MP.icon('info')}${noAplica} persona${noAplica === 1 ? '' : 's'} no lo tiene${noAplica === 1 ? '' : 'n'} como requerido por su puesto; se registra igual.</p>` : ''}
      <small class="err" id="rg-err" role="alert"></small>
      <button type="submit" form="f-rg" class="btn btn--primary btn--lg">${MP.icon(imp ? 'save' : 'calendar-plus')}${imp ? 'Guardar registro' : R.editar ? 'Guardar cambios' : 'Programar sesión'}</button>`;
    MP.icons(root.querySelector('#rg-res'));
    const cnt = root.querySelector('#rg-n'); if (cnt) cnt.textContent = n;
  }

  MP.views['cap-registro'] = {
    titulo: 'Registrar',
    render(main, params) {
      const st = CAP.store.state;
      if (!R || params.toString() || CAP.borrador || R._hecho) { R = nuevo(params); if (params.toString()) history.replaceState(null, '', '#/cap-registro'); }
      const c = R.curso ? CAP.curso(R.curso) : null;
      const imp = R.modo === 'imp';
      const cursos = st.cursos.filter((x) => x.activo !== false || x.id === R.curso);
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>${R.editar ? `Editar sesión ${esc(R.editar)}` : 'Registrar capacitación'}</h1><p class="lead">Anota un curso que ya se dio o programa uno nuevo. Los datos del curso (tipo, DC-3, vigencia) se llenan solos desde el catálogo.</p></div></div>
        <div class="cap__grid kp-rg">
          <form id="f-rg" class="cap__form" novalidate>
            <fieldset class="grupo"><legend><span class="grupo__n">1</span>Curso</legend>
              <label class="campo"><span>Nombre del curso</span><select name="curso" id="rg-curso"><option value="">Elige el curso</option>${cursos.map((x) => `<option value="${esc(x.id)}"${R.curso === x.id ? ' selected' : ''}>${esc(x.nombre)}${x.clave ? ` · ${esc(x.clave)}` : ''}</option>`).join('')}</select>
                <small class="muted">¿No está? <a class="link" href="#/cap-cursos?nuevo=1">Agrégalo al catálogo</a>.</small></label>
              ${c ? `<div class="kp-cinfo">${CAP.icoCurso(c)}<span><b>${esc(c.nombre)}</b><small>Aplica a: ${esc(CAP.aplicaTxt(c))}</small></span>
                <span class="kp-cinfo__chips">${CAP.tipoChip(R.tipo || c.tipo)}${CAP.dc3Chip(R.dc3 != null ? R.dc3 : c.dc3)}<span class="kp-tipo">${MP.icon('timer')}Vigencia: ${esc(CAP.vigenciaTxt(c).toLowerCase())}</span></span></div>
              <div class="campos campos--3">
                <div class="campo"><span>Interno o externo</span><div class="seg seg--sm" role="radiogroup" aria-label="Tipo">${[['interno', 'Interno'], ['externo', 'Externo']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${(R.tipo || c.tipo) === k ? ' is-on' : ''}" aria-checked="${(R.tipo || c.tipo) === k}" data-tipo="${k}">${t}</button>`).join('')}</div></div>
                <label class="campo kp-check"><span>Constancia DC-3</span><span class="kp-switch"><input type="checkbox" id="rg-dc3"${(R.dc3 != null ? R.dc3 : c.dc3) ? ' checked' : ''}><span>Lleva DC-3</span></span></label>
                <label class="campo"><span>Duración</span><div class="unidad"><input class="mono" name="horas" type="number" min="0.5" step="0.5" value="${esc(R.horas)}"><b>h</b></div></label>
              </div>` : ''}
            </fieldset>

            <fieldset class="grupo"><legend><span class="grupo__n">2</span>¿Cuándo?</legend>
              <div class="seg kp-modo" role="radiogroup" aria-label="Modo">${[['imp', 'Ya se impartió', 'circle-check'], ['prog', 'Programar a futuro', 'calendar-plus']].map(([k, t, i]) => `<button type="button" role="radio" class="seg__b${R.modo === k ? ' is-on' : ''}" aria-checked="${R.modo === k}" data-modo="${k}"${R.editar && k === 'imp' ? ' disabled' : ''}>${MP.icon(i)}${t}</button>`).join('')}</div>
              <div class="campos campos--3">
                <label class="campo"><span>${imp ? 'Fecha de aplicación' : 'Fecha'}</span><input type="date" name="fecha" value="${esc(R.fecha)}"${imp ? ` max="${CAP.hoy()}"` : ''}></label>
                <label class="campo"><span>Hora</span><input type="time" name="hora" value="${esc(R.hora)}"></label>
                ${imp ? `<label class="campo"><span>Fecha de vencimiento ${c && !c.vigencia ? '<em>(no aplica)</em>' : '<em>(automática)</em>'}</span><input type="date" name="vence" value="${esc(R.vence)}"${c && !c.vigencia && !R.venceManual ? ' disabled' : ''}>${c && c.vigencia ? `<small class="muted">${R.venceManual ? '<button type="button" class="link" id="rg-auto">Volver a la automática</button>' : `${esc(CAP.vigenciaTxt(c))} después de la aplicación`}</small>` : ''}</label>` : '<span></span>'}
              </div>
              <div class="campos campos--2">
                <label class="campo"><span>${(R.tipo || (c && c.tipo)) === 'externo' ? 'Proveedor o instructor' : 'Instructor'}</span><input name="instructor" id="rg-ins" autocomplete="off" maxlength="80" value="${esc(R.instructor)}" placeholder="Quién lo imparte"></label>
                <label class="campo"><span>Lugar</span><select name="lugar">${[...new Set([...CAP.LUGARES, R.lugar])].map((l) => `<option${R.lugar === l ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
              </div>
              <label class="campo"><span>Nota <em>(opcional)</em></span><input name="nota" maxlength="140" value="${esc(R.nota)}" placeholder="Ej. Teoría y práctica con extintor PQS"></label>
            </fieldset>

            <fieldset class="grupo"><legend><span class="grupo__n">3</span>Participantes <span class="kp-cnt"><b id="rg-n">${R.sel.size}</b> seleccionados</span></legend>
              <div class="kp-pkbar">
                <div class="seg seg--sm" role="radiogroup" aria-label="Mostrar">${[['falta', c ? `Les falta (${CAP.necesitan(c.id).filter((x) => x.e.id !== 'vigente').length})` : 'Les falta'], ['aplica', 'Le corresponde'], ['todos', 'Todo el personal'], ['sel', 'Seleccionados']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${R.ver === k ? ' is-on' : ''}" aria-checked="${R.ver === k}" data-ver="${k}"${!c && (k === 'falta' || k === 'aplica') ? ' disabled' : ''}>${t}</button>`).join('')}</div>
                <label class="sel"><span class="sr-only">Grupo</span><select id="rg-fg"><option value="">Todos los grupos</option>${st.listas.grupos.map((g) => `<option value="${esc(g.id)}"${R.fg === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>
                <label class="sel"><span class="sr-only">Puesto</span><select id="rg-fp"><option value="">Todos los puestos</option>${st.listas.puestos.filter((p) => !R.fg || p.grupo === R.fg).map((p) => `<option value="${esc(p.id)}"${R.fp === p.id ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
                <label class="sel sel--q">${MP.icon('search')}<span class="sr-only">Buscar trabajador</span><input id="rg-q" type="search" placeholder="Nombre o número" value="${esc(R.q)}"></label>
              </div>
              <div class="kp-pkacc"><button type="button" class="link" id="rg-todos">Seleccionar los de la lista</button><button type="button" class="link" id="rg-nadie">Quitar todos</button></div>
              <div class="kp-pks" id="rg-gente"></div>
            </fieldset>
          </form>
          <aside class="kp-res" id="rg-res" aria-live="polite"></aside>
        </div>
      </section>`;
      MP.icons(main);
      pintarGente(main); resumen(main);
      const form = main.querySelector('#f-rg');
      const leer = () => { R.fecha = form.elements.fecha.value; R.hora = form.elements.hora.value; R.instructor = form.elements.instructor.value; R.lugar = form.elements.lugar.value; R.nota = form.elements.nota.value; if (form.elements.horas) R.horas = form.elements.horas.value; if (form.elements.vence && !form.elements.vence.disabled) R.vence = form.elements.vence.value; };
      main.querySelector('#rg-curso').addEventListener('change', (e) => { leer(); R.curso = e.target.value; R.venceManual = false; R.dc3 = null; if (R.curso) aplicarCurso(R, true); if (R.ver !== 'sel' && R.curso && !R.sel.size) R.ver = 'falta'; MP.refresh(); });
      main.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => { leer(); R.tipo = b.dataset.tipo; MP.refresh(); }));
      const dc = main.querySelector('#rg-dc3'); if (dc) dc.addEventListener('change', () => { R.dc3 = dc.checked; resumen(main); const ch = main.querySelector('.kp-cinfo__chips .kp-dc3'); if (ch) ch.outerHTML = CAP.dc3Chip(dc.checked); });
      main.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { leer(); R.modo = b.dataset.modo; const hoy = CAP.hoy(); if (R.modo === 'prog' && R.fecha <= hoy) R.fecha = CAP.masDias(hoy, 7); if (R.modo === 'imp' && R.fecha > hoy) R.fecha = hoy; if (R.curso) aplicarCurso(R, false); MP.refresh(); }));
      form.elements.fecha.addEventListener('change', () => { leer(); if (R.curso) aplicarCurso(R, false); const v = form.elements.vence; if (v && !R.venceManual) v.value = R.vence; resumen(main); });
      if (form.elements.vence) form.elements.vence.addEventListener('change', () => { R.venceManual = true; leer(); resumen(main); });
      const au = main.querySelector('#rg-auto'); if (au) au.addEventListener('click', () => { leer(); R.venceManual = false; aplicarCurso(R, false); MP.refresh(); });
      ['hora', 'instructor', 'lugar', 'nota', 'horas'].forEach((k) => form.elements[k] && form.elements[k].addEventListener('input', () => { leer(); resumen(main); }));
      MP.sugerir(main.querySelector('#rg-ins'), instructores, (v) => { R.instructor = v.t; });
      main.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => { leer(); R.ver = b.dataset.ver; main.querySelectorAll('[data-ver]').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); }); pintarGente(main); }));
      main.querySelector('#rg-fg').addEventListener('change', (e) => { leer(); R.fg = e.target.value; R.fp = ''; MP.refresh(); });
      main.querySelector('#rg-fp').addEventListener('change', (e) => { R.fp = e.target.value; pintarGente(main); });
      let tq; main.querySelector('#rg-q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { R.q = e.target.value; pintarGente(main); }, 150); });
      main.querySelector('#rg-todos').addEventListener('click', () => { listaGente().forEach(({ t }) => R.sel.add(t.id)); pintarGente(main); resumen(main); });
      main.querySelector('#rg-nadie').addEventListener('click', () => { R.sel.clear(); pintarGente(main); resumen(main); });
      form.addEventListener('submit', (e) => {
        e.preventDefault(); leer();
        const d = { curso: R.curso, fecha: R.fecha, hora: R.hora, horas: R.horas, tipo: R.tipo, instructor: R.instructor, lugar: R.lugar, nota: R.nota, participantes: [...R.sel], realizada: R.modo === 'imp', dc3: R.dc3, vence: R.modo === 'imp' ? (R.vence || null) : undefined };
        const r = CAP.guardarSesion(d, R.editar);
        if (r.error) { const er = main.querySelector('#rg-err'); er.textContent = r.error; return; }
        const c2 = CAP.curso(r.s.curso);
        if (R.modo === 'imp') MP.toast('Capacitación registrada', `${r.s.asistentes.length} persona${r.s.asistentes.length === 1 ? '' : 's'} en ${c2.nombre}${c2.dc3 && d.dc3 !== false ? ' · folios DC-3 asignados' : ''}.`);
        else MP.toast(R.editar ? 'Sesión actualizada' : 'Sesión programada', `${r.s.id} · ${f.date(r.s.fecha)} · ${r.s.participantes.length} convocados.`);
        R._hecho = true;
        location.hash = '#/cap-programa';
        setTimeout(() => CAP.fichaSesion(r.s.id), 250);
      });
    },
  };
})();
