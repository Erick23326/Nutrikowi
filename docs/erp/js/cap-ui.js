/* ERP · Capacitación: piezas compartidas (chips de estado, kardex del trabajador y ficha de sesión). */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;

  CAP.chip = (e, txt) => (e.prog && e.id !== 'vigente'
    ? `<span class="kp-st kp-st--prog" title="${esc(e.nombre)} · programado para el ${f.date(e.prog.fecha)}">${MP.icon(CAP.PROG.icon)}${esc(txt || `Programado ${f.dateS(e.prog.fecha)}`)}</span>`
    : `<span class="kp-st kp-st--${e.id}">${MP.icon(e.icon)}${esc(txt || e.nombre)}</span>`);
  CAP.chipSes = (s) => {
    if (s.estado === 'realizada') return MP.chip('ok', 'Realizada', 'circle-check');
    if (s.estado === 'cancelada') return MP.chip('muted', 'Cancelada', 'circle-slash');
    const d = CAP.diasEntre(CAP.hoy(), s.fecha);
    if (d < 0) return MP.chip('warn', 'Falta pasar asistencia', 'clipboard-check');
    return MP.chip('info', d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En ${d} días`, 'calendar-clock');
  };
  CAP.tipoChip = (tipo) => `<span class="kp-tipo kp-tipo--${tipo}">${MP.icon(tipo === 'externo' ? 'building-2' : 'house')}${tipo === 'externo' ? 'Externo' : 'Interno'}</span>`;
  CAP.dc3Chip = (si) => (si ? `<span class="kp-dc3">${MP.icon('award')}DC-3</span>` : '<span class="kp-dc3 kp-dc3--no">Sin DC-3</span>');
  CAP.icoCurso = (c) => `<span class="kp-ico">${MP.icon(c.icon || 'graduation-cap')}</span>`;
  CAP.fechaBloque = (s) => { const d = CAP.deDia(s); return `<span class="kp-fb"><small>${MP.MES[d.getMonth()]}</small><b>${d.getDate()}</b><small>${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()]}</small></span>`; };
  // Barra apilada con los 4 estados (con hueco entre segmentos)
  CAP.barra = (n, alto) => { const tot = n.total || 1; return `<span class="kp-bar${alto ? ' kp-bar--alta' : ''}" role="img" aria-label="${CAP.ORDEN_EST.slice().reverse().map((k) => `${CAP.EST[k].nombre}: ${n[k]}`).join(', ')}">${['vigente', 'porvencer', 'vencido', 'pendiente'].map((k) => (n[k] ? `<i style="flex:${n[k] / tot};background:${CAP.EST[k].color}"></i>` : '')).join('')}</span>`; };
  CAP.leyenda = (prog) => `<div class="leyenda kp-ley">${['vigente', 'porvencer', 'vencido', 'pendiente'].map((k) => `<span><i class="sw" style="background:${CAP.EST[k].color}"></i>${MP.icon(CAP.EST[k].icon)}${CAP.EST[k].nombre}</span>`).join('')}${prog ? `<span><i class="sw" style="background:${CAP.PROG.color}"></i>${MP.icon(CAP.PROG.icon)}Programado</span>` : ''}</div>`;
  CAP.pctTxt = (v) => `${f.n(v)} %`;
  CAP.cumpleCls = (v) => (v >= 95 ? 'ok' : v >= 80 ? 'warn' : 'danger');

  // Clic en cualquier trabajador o sesión abre su ficha
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-trab]');
    if (t && !e.target.closest('[data-accion]') && !e.target.closest('input')) { e.preventDefault(); CAP.kardex(t.dataset.trab); return; }
    const s = e.target.closest('[data-ses]');
    if (s && !e.target.closest('[data-accion]')) { e.preventDefault(); CAP.fichaSesion(s.dataset.ses); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.closest) return;
    const t = e.target.closest('tr[data-trab]'); if (t) CAP.kardex(t.dataset.trab);
    const s = e.target.closest('tr[data-ses]'); if (s) CAP.fichaSesion(s.dataset.ses);
  });

  // ------------------------------------------------------------------
  // Kardex del trabajador
  // ------------------------------------------------------------------
  CAP.kardex = function (id) {
    const t = CAP.store.state.trabajadores.find((x) => x.id === id);
    if (!t) return;
    const { l, n } = CAP.resumenTrab(t);
    const sig = CAP.siguiente(t);
    const regs = CAP.registrosDe(t.id);
    const ant = CAP.diasEntre(t.ingreso, CAP.hoy());
    const horas = regs.reduce((a, r) => a + (r.horas || 0), 0);
    const orden = [...l].sort((a, b) => a.e.orden - b.e.orden);
    MP.openSheet(`
      <div class="kp-kx">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <div class="kp-kx__head">
          ${MP.avatar(t.nombre, 'avatar--lg')}
          <div><p class="kp-kx__k">Kardex de capacitación · No. <span class="mono">${esc(t.num)}</span></p>
          <h2>${esc(t.nombre)}</h2>
          <p class="kp-kx__m">${esc(CAP.puesto(t.puesto).nombre)} · ${esc(CAP.grupo(t.grupo).nombre)} · ingreso ${f.date(t.ingreso)} (${CAP.diasTxt(ant)})</p>
          ${t.activo === false ? MP.chip('muted', `Dado de baja el ${f.date(t.baja)}`, 'user-x') : ''}</div>
        </div>
        <div class="kp-kx__nums">
          <div class="kp-kx__cumple kp-c--${CAP.cumpleCls(n.cumple)}"><b class="num">${f.n(n.cumple)}<i>%</i></b><span>al día (${n.vigente + n.porvencer} de ${n.total} cursos)</span>${CAP.barra(n, true)}</div>
          <div><b class="num">${regs.length}</b><span>cursos tomados</span></div>
          <div><b class="num">${f.n(horas)}</b><span>horas de capacitación</span></div>
          <div><b class="num">${regs.filter((r) => r.folio).length}</b><span>constancias DC-3</span></div>
        </div>
        ${sig.length ? `<div class="kp-sig"><span class="kp-sig__k">${MP.icon('arrow-right')}Lo que sigue</span>
          <ol>${sig.slice(0, 4).map((x) => `<li>${CAP.icoCurso(x.c)}<span><b>${esc(x.c.nombre)}</b><small>${esc(CAP.estadoTxt(x.e))}${x.e.prog ? ` · programado ${f.date(x.e.prog.fecha)} (${x.e.prog.id})` : ''}</small></span>${CAP.chip(x.e)}</li>`).join('')}</ol></div>`
          : `<p class="ok-line">${MP.icon('circle-check')}Tiene al día todos los cursos que le corresponden.</p>`}
        <div class="kp-kx__btns">
          <a class="btn btn--primary" href="#/cap-registro?t=${esc(t.id)}">${MP.icon('clipboard-plus')}Registrar capacitación</a>
          <button type="button" class="btn btn--ghost" id="kx-pdf">${MP.icon('file-down')}Kardex en PDF</button>
          <button type="button" class="btn btn--ghost" id="kx-ed">${MP.icon('pencil')}Editar datos</button>
          <button type="button" class="btn btn--ghost" id="kx-baja">${MP.icon(t.activo === false ? 'user-check' : 'user-x')}${t.activo === false ? 'Reactivar' : 'Dar de baja'}</button>
        </div>
        <h3 class="kp-h3">Cursos que le corresponden por su puesto</h3>
        <div class="tabla-wrap tabla-wrap--auto"><table class="tabla kp-tabla"><thead><tr><th scope="col">Curso</th><th scope="col">Estado</th><th scope="col">Última vez</th><th scope="col">Vence</th><th scope="col">DC-3</th></tr></thead>
        <tbody>${orden.map(({ c, e }) => `<tr><th scope="row"><span class="ent">${CAP.icoCurso(c)}<span>${esc(c.nombre)}<small>${esc(c.clave || '')}</small></span></span></th><td>${CAP.chip(e, e.prog ? null : e.nombre)}${e.prog ? `<small class="kp-sub">${esc(e.nombre)}</small>` : ''}</td>
          <td class="mono">${e.reg ? f.dateS(e.reg.fecha) + ' ' + e.reg.fecha.slice(2, 4) : '—'}</td><td class="mono">${e.reg ? (e.reg.vence ? f.date(e.reg.vence) : 'No vence') : '—'}</td><td class="mono small">${e.reg && e.reg.folio ? esc(e.reg.folio) : e.reg ? '—' : ''}</td></tr>`).join('')}</tbody></table></div>
        <h3 class="kp-h3">Historial completo <small class="muted">(${regs.length})</small></h3>
        ${regs.length ? `<ol class="kp-hist">${regs.map((r) => { const c = CAP.curso(r.curso); return `<li><span class="kp-hist__f mono">${f.date(r.fecha)}</span><span><b>${esc(c.nombre)}</b><small>${r.tipo === 'externo' ? 'Externo' : 'Interno'} · ${esc(r.instructor || '')} · ${f.n1(r.horas || 0)} h${r.folio ? ` · ${esc(r.folio)}` : ''}${r.sesion ? ` · ${esc(r.sesion)}` : ' · capturado del expediente'}</small></span></li>`; }).join('')}</ol>` : MP.empty('graduation-cap', 'Sin capacitaciones', 'Todavía no tiene registros. Empieza por la inducción.')}
      </div>`, (root) => {
      root.querySelector('#kx-pdf').addEventListener('click', (e) => CAP.pdfKardex(t.id, e.currentTarget));
      root.querySelector('#kx-ed').addEventListener('click', () => CAP.formTrabajador(t.id));
      const bb = root.querySelector('#kx-baja'); let arm = false;
      bb.addEventListener('click', () => {
        if (t.activo !== false && !arm) { arm = true; bb.innerHTML = `${MP.icon('user-x')}Toca otra vez para dar de baja`; MP.icons(bb); return; }
        CAP.activarTrabajador(t.id, t.activo === false);
        MP.toast(t.activo ? `${t.nombre} reactivado` : `${t.nombre} dado de baja`, t.activo ? 'Vuelve a contar en el cumplimiento.' : 'Su historial se conserva; ya no cuenta en el cumplimiento.', t.activo ? 'ok' : 'info');
        MP.closeSheet(); MP.refresh();
      });
    });
  };

  // ------------------------------------------------------------------
  // Alta / edición de trabajador (hoja lateral)
  // ------------------------------------------------------------------
  CAP.formTrabajador = function (id) {
    const st = CAP.store.state;
    const t = id ? st.trabajadores.find((x) => x.id === id) : null;
    const grupos = st.listas.grupos.filter((g) => g.activo !== false || (t && t.grupo === g.id));
    const puestos = st.listas.puestos.filter((p) => p.activo !== false || (t && t.puesto === p.id));
    const optP = (g) => puestos.filter((p) => !g || p.grupo === g).map((p) => `<option value="${esc(p.id)}"${t && t.puesto === p.id ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('');
    MP.openSheet(`
      <div class="kp-form">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <h2>${t ? 'Editar trabajador' : 'Alta de trabajador'}</h2>
        <p class="lead">${t ? 'Si cambias el puesto, sus cursos requeridos se recalculan; su historial no se toca.' : 'Con su puesto, el sistema sabe qué cursos le corresponden y lo pone como pendiente en cada uno.'}</p>
        <form id="f-tr" class="cap__form" novalidate>
          <div class="campos campos--2">
            <label class="campo"><span>Número de empleado</span><input name="num" class="mono" inputmode="numeric" maxlength="8" value="${esc(t ? t.num : CAP.siguienteNum())}"></label>
            <label class="campo"><span>Fecha de ingreso</span><input name="ingreso" type="date" value="${esc(t ? t.ingreso : CAP.hoy())}" max="${CAP.hoy()}"></label>
          </div>
          <label class="campo"><span>Nombre completo</span><input name="nombre" maxlength="80" autocomplete="off" placeholder="Nombre y apellidos" value="${esc(t ? t.nombre : '')}"></label>
          <div class="campos campos--2">
            <label class="campo"><span>Grupo (área de la empresa)</span><select name="grupo"><option value="">Todos los grupos</option>${grupos.map((g) => `<option value="${esc(g.id)}"${t && t.grupo === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>
            <label class="campo"><span>Puesto</span><select name="puesto"><option value="">Elige el puesto</option>${optP(t && t.grupo)}</select></label>
          </div>
          <label class="campo"><span>CURP <em>(opcional, para la DC-3)</em></span><input name="curp" class="mono" maxlength="18" value="${esc(t ? t.curp || '' : '')}" style="text-transform:uppercase"></label>
          <div class="kp-req" id="tr-req"></div>
          <small class="err" id="tr-err" role="alert"></small>
          <div class="cap__acc"><button type="button" class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('save')}${t ? 'Guardar cambios' : 'Dar de alta'}</button></div>
        </form>
      </div>`, (root) => {
      const form = root.querySelector('#f-tr');
      const req = () => {
        const p = form.elements.puesto.value; const box = root.querySelector('#tr-req');
        if (!p) { box.innerHTML = ''; return; }
        const tt = { id: '_', grupo: form.elements.grupo.value || CAP.puesto(p).grupo, puesto: p };
        const cs = CAP.requeridos(tt);
        box.innerHTML = `<b>${MP.icon('list-checks')}${cs.length} cursos le corresponden</b><span>${cs.map((c) => `${CAP.icoCurso(c)}${esc(c.nombre)}`).join('')}</span>`; MP.icons(box);
      };
      form.elements.grupo.addEventListener('change', () => { const v = form.elements.puesto.value; form.elements.puesto.innerHTML = `<option value="">Elige el puesto</option>${optP(form.elements.grupo.value)}`; if ([...form.elements.puesto.options].some((o) => o.value === v)) form.elements.puesto.value = v; req(); });
      form.elements.puesto.addEventListener('change', () => { const p = CAP.puesto(form.elements.puesto.value); if (p.grupo && !form.elements.grupo.value) form.elements.grupo.value = p.grupo; req(); });
      req();
      if (!t) form.elements.nombre.focus();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(form));
        const r = CAP.guardarTrabajador(d, t && t.id);
        if (r.error) { root.querySelector('#tr-err').textContent = r.error; return; }
        MP.toast(t ? 'Datos actualizados' : `${r.t.nombre} dado de alta`, t ? r.t.nombre : `Queda pendiente en ${CAP.requeridos(r.t).length} cursos.`);
        MP.closeSheet(); MP.refresh();
        if (!t) setTimeout(() => CAP.kardex(r.t.id), 220);
      });
    });
  };

  // ------------------------------------------------------------------
  // Ficha de una sesión: pasar asistencia, cancelar, lista en PDF
  // ------------------------------------------------------------------
  CAP.fichaSesion = function (id) {
    const s = CAP.sesion(id);
    if (!s) return;
    const c = CAP.curso(s.curso);
    const prog = s.estado === 'programada';
    const puede = prog && s.fecha <= CAP.hoy();
    const gente = s.participantes.map((tid) => CAP.trab(tid)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const reg = (tid) => CAP.store.state.registros.find((r) => r.sesion === s.id && r.trabajador === tid);
    MP.openSheet(`
      <div class="kp-fs">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <div class="kp-fs__head">${CAP.fechaBloque(s.fecha)}<div><p class="kp-kx__k"><span class="mono">${esc(s.id)}</span> · ${CAP.chipSes(s)}</p><h2>${esc(c.nombre)}</h2><p class="kp-kx__m">${esc(c.clave || '')}</p></div></div>
        <dl class="pt-fi__dl">
          <div><dt>Fecha y hora</dt><dd>${f.date(s.fecha)}<small>${esc(s.hora || '')} · ${f.n1(s.horas)} h</small></dd></div>
          <div><dt>Impartido por</dt><dd>${esc(s.instructor || '—')}<small>${s.tipo === 'externo' ? 'Externo' : 'Interno'}</small></dd></div>
          <div><dt>Lugar</dt><dd>${esc(s.lugar || '—')}</dd></div>
          <div><dt>Constancia</dt><dd>${c.dc3 ? 'Lleva DC-3' : 'Sin DC-3'}<small>Vigencia: ${esc(CAP.vigenciaTxt(c).toLowerCase())}</small></dd></div>
        </dl>
        ${s.estado === 'cancelada' ? `<p class="kp-nota">${MP.icon('circle-slash')}<span><b>Cancelada.</b> ${esc(s.motivo || '')}</span></p>` : ''}
        ${s.nota ? `<p class="kp-nota">${MP.icon('message-square-text')}<span>${esc(s.nota)}</span></p>` : ''}
        <div class="kp-fs__lh"><h3 class="kp-h3">${prog ? (puede ? 'Pasa lista: marca quién asistió' : 'Convocados') : s.estado === 'realizada' ? 'Asistencia' : 'Convocados'} <small class="muted">(${gente.length})</small></h3>
          ${puede ? '<button type="button" class="link" id="fs-todos">Marcar a todos</button>' : ''}</div>
        <ul class="kp-asis">${gente.map((t) => {
          const fue = s.asistentes.includes(t.id); const r = reg(t.id);
          return `<li${puede ? '' : ` data-trab="${esc(t.id)}"`} class="${!prog && s.estado === 'realizada' && !fue ? 'is-falta' : ''}">
            ${puede ? `<input type="checkbox" class="kp-chk" id="as-${esc(t.id)}" value="${esc(t.id)}" checked>` : ''}
            <label${puede ? ` for="as-${esc(t.id)}"` : ''} class="kp-asis__p">${MP.avatar(t.nombre, 'avatar--sm')}<span><b>${esc(t.nombre)}</b><small>${esc(CAP.puesto(t.puesto).nombre)} · No. ${esc(t.num)}</small></span></label>
            <span class="kp-asis__r">${s.estado === 'realizada' ? (fue ? (r && r.folio ? `<span class="mono small">${esc(r.folio)}</span>` : MP.chip('ok', 'Asistió', 'check')) : MP.chip('danger', 'Faltó', 'user-x')) : prog && !puede ? CAP.chip(CAP.estado(t, c), CAP.estado(t, c).nombre) : ''}</span></li>`;
        }).join('')}</ul>
        ${puede ? '<label class="campo"><span>Nota (opcional)</span><input id="fs-nota" maxlength="140" placeholder="Ej. Práctica con extintores de PQS"></label>' : ''}
        <small class="err" id="fs-err" role="alert"></small>
        <div class="pt-fi__btns">
          ${puede ? `<button type="button" class="btn btn--primary" id="fs-ok">${MP.icon('clipboard-check')}Guardar asistencia y registrar</button>` : ''}
          ${prog && !puede ? `<a class="btn btn--primary" href="#/cap-registro?s=${esc(s.id)}">${MP.icon('pencil')}Editar o agregar personas</a>` : ''}
          <button type="button" class="btn btn--ghost" id="fs-pdf">${MP.icon('file-down')}Lista de asistencia (PDF)</button>
          ${prog ? `<button type="button" class="btn btn--ghost" id="fs-can">${MP.icon('circle-slash')}Cancelar sesión</button>` : ''}
          <button type="button" class="btn btn--ghost btn--peligro" id="fs-del">${MP.icon('trash-2')}Eliminar</button>
        </div>
        ${s.estado === 'realizada' ? `<p class="muted small">${s.asistentes.length} de ${s.participantes.length} asistieron. ${s.participantes.length - s.asistentes.length ? 'Quienes faltaron siguen apareciendo como pendientes para la siguiente sesión.' : ''}</p>` : ''}
      </div>`, (root) => {
      root.querySelector('#fs-pdf').addEventListener('click', (e) => CAP.pdfLista(s.id, e.currentTarget));
      const td = root.querySelector('#fs-todos'); if (td) td.addEventListener('click', () => root.querySelectorAll('.kp-chk').forEach((x) => (x.checked = true)));
      const ok = root.querySelector('#fs-ok');
      if (ok) ok.addEventListener('click', () => {
        const as = [...root.querySelectorAll('.kp-chk:checked')].map((x) => x.value);
        const r = CAP.realizar(s.id, as, { nota: root.querySelector('#fs-nota').value.trim() });
        if (r.error) { root.querySelector('#fs-err').textContent = r.error; return; }
        MP.toast('Asistencia guardada', `${as.length} registro${as.length === 1 ? '' : 's'}${c.dc3 ? ' con folio DC-3' : ''}.${r.faltaron.length ? ` ${r.faltaron.length} faltaron y siguen pendientes.` : ''}`);
        MP.refresh(); CAP.fichaSesion(s.id);
      });
      const can = root.querySelector('#fs-can');
      if (can) { let arm = false; can.addEventListener('click', () => {
        if (!arm) { arm = true; can.innerHTML = `${MP.icon('circle-slash')}Toca otra vez para cancelar`; MP.icons(can); return; }
        CAP.cancelar(s.id, 'Cancelada por Seguridad Industrial.'); MP.toast('Sesión cancelada', 'Los convocados vuelven a aparecer en “Necesidades sin programar”.', 'info'); MP.refresh(); CAP.fichaSesion(s.id);
      }); }
      const del = root.querySelector('#fs-del'); let armD = false;
      del.addEventListener('click', () => {
        if (!armD) { armD = true; del.innerHTML = `${MP.icon('trash-2')}${s.estado === 'realizada' ? 'Se borran también sus registros. Toca otra vez' : 'Toca otra vez para eliminar'}`; MP.icons(del); return; }
        CAP.borrarSesion(s.id); MP.toast('Sesión eliminada', s.id, 'info'); MP.closeSheet(); MP.refresh();
      });
    });
  };
})();
