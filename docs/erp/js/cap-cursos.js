/* ERP · Capacitación: catálogo de cursos (tipo, DC-3, vigencia, a quién aplica) y ajustes. */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  let verBajas = false;

  MP.views['cap-cursos'] = {
    titulo: 'Cursos',
    render(main, params) {
      const st = CAP.store.state;
      const nuevo = params.get('nuevo');
      if (nuevo) history.replaceState(null, '', '#/cap-cursos');
      const cs = st.cursos.filter((c) => verBajas || c.activo !== false);
      const bajas = st.cursos.filter((c) => c.activo === false).length;
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>Catálogo de cursos</h1><p class="lead">Cada curso dice si es interno o externo, si lleva constancia DC-3, cada cuánto se renueva y a quién le corresponde. Con eso se calcula quién lo debe.</p></div>
          <button type="button" class="btn btn--primary" id="cu-nuevo">${MP.icon('plus')}Nuevo curso</button></div>
        <div class="kp-ajuste">
          ${MP.icon('bell-ring')}<span>Avisar <b>“por vencer”</b> con</span>
          <div class="unidad"><input id="cu-aviso" class="mono" type="number" min="5" max="120" value="${st.ajustes.avisoDias}" aria-label="Días de anticipación"><b>días</b></div>
          <span class="muted small">de anticipación.</span>
          ${bajas ? `<label class="kp-switch kp-ajuste__b"><input type="checkbox" id="cu-bajas"${verBajas ? ' checked' : ''}><span>Ver dados de baja (${bajas})</span></label>` : ''}
        </div>
        <div class="kp-cursos">${cs.map((c) => {
          const nec = CAP.necesitan(c.id);
          const n = CAP.cuenta(nec.map((x) => ({ e: x.e })));
          const ses = st.sesiones.filter((s) => s.curso === c.id && s.estado === 'realizada');
          const ult = ses.reduce((a, s) => (s.fecha > a ? s.fecha : a), '');
          const prox = CAP.proximas().find((s) => s.curso === c.id && s.fecha >= CAP.hoy());
          return `<article class="kp-cc${c.activo === false ? ' is-baja' : ''}">
            <header>${CAP.icoCurso(c)}<div><h3>${esc(c.nombre)}</h3><small>${esc(c.clave || 'Sin clave')}</small></div></header>
            <div class="kp-cc__chips">${CAP.tipoChip(c.tipo)}${CAP.dc3Chip(c.dc3)}<span class="kp-tipo">${MP.icon('timer')}${esc(CAP.vigenciaTxt(c))}</span><span class="kp-tipo">${MP.icon('clock')}${f.n1(c.horas)} h</span>${c.activo === false ? MP.chip('muted', 'Dado de baja', 'circle-slash') : ''}</div>
            <p class="kp-cc__ap"><b>Aplica a:</b> ${esc(CAP.aplicaTxt(c))}${c.tipo === 'externo' && c.proveedor ? `<br><b>Proveedor:</b> ${esc(c.proveedor)}` : ''}</p>
            <div class="kp-cc__n">${n.total ? `<span class="kp-cum"><b class="num kp-c--${CAP.cumpleCls(n.cumple)}">${f.n(n.cumple)} %</b>${CAP.barra(n)}<small>${n.vigente + n.porvencer}/${n.total} al día</small></span>` : '<span class="muted small">Ningún trabajador activo lo requiere.</span>'}
              <small class="muted">${n.vencido ? `${n.vencido} vencido${n.vencido === 1 ? '' : 's'} · ` : ''}${n.pendiente ? `${n.pendiente} pendiente${n.pendiente === 1 ? '' : 's'} · ` : ''}${ses.length} sesiones${ult ? ` · última ${f.dateS(ult)} ${ult.slice(2, 4)}` : ''}</small>
              ${prox ? `<button type="button" class="kp-cc__prox" data-ses="${esc(prox.id)}">${MP.icon('calendar-plus')}Próxima: ${f.date(prox.fecha)} · ${prox.participantes.length} convocados</button>` : ''}</div>
            <div class="kp-cc__acc"><button type="button" class="btn btn--sm btn--ghost" data-ed="${esc(c.id)}">${MP.icon('pencil')}Editar</button>
              ${c.activo !== false ? `<a class="btn btn--sm btn--ghost" href="#/cap-registro?c=${esc(c.id)}">${MP.icon('calendar-plus')}Programar</a><button type="button" class="btn btn--sm btn--ghost" data-off="${esc(c.id)}">${MP.icon('circle-slash')}Dar de baja</button>` : `<button type="button" class="btn btn--sm btn--ghost" data-on="${esc(c.id)}">${MP.icon('rotate-ccw')}Reactivar</button>`}</div>
          </article>`;
        }).join('')}</div>
      </section>`;
      MP.icons(main);
      main.querySelector('#cu-nuevo').addEventListener('click', () => form());
      main.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => form(b.dataset.ed)));
      main.querySelectorAll('[data-off]').forEach((b) => b.addEventListener('click', () => { const c = CAP.activarCurso(b.dataset.off, false); MP.toast(`${c.nombre} dado de baja`, 'Ya no cuenta en el cumplimiento; su historial se conserva.', 'info'); MP.refresh(); }));
      main.querySelectorAll('[data-on]').forEach((b) => b.addEventListener('click', () => { const c = CAP.activarCurso(b.dataset.on, true); MP.toast(`${c.nombre} reactivado`, 'Vuelve a contar en el cumplimiento.'); MP.refresh(); }));
      const av = main.querySelector('#cu-aviso');
      av.addEventListener('change', () => { st.ajustes.avisoDias = Math.min(120, Math.max(5, Math.round(+av.value || 30))); av.value = st.ajustes.avisoDias; CAP.store.save(); MP.toast('Aviso actualizado', `“Por vencer” = vence en ${st.ajustes.avisoDias} días o menos.`); });
      const vb = main.querySelector('#cu-bajas'); if (vb) vb.addEventListener('change', () => { verBajas = vb.checked; MP.refresh(); });
      if (nuevo) form();
    },
  };

  function form(id) {
    const st = CAP.store.state;
    const c = id ? st.cursos.find((x) => x.id === id) : null;
    const ap = c ? c.aplica : { todos: false, grupos: [], puestos: [] };
    const vig = c ? c.vigencia : 12;
    MP.openSheet(`
      <div class="kp-form">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <h2>${c ? 'Editar curso' : 'Nuevo curso'}</h2>
        <form id="f-cu" class="cap__form" novalidate>
          <div class="campos campos--2">
            <label class="campo"><span>Nombre del curso</span><input name="nombre" maxlength="80" value="${esc(c ? c.nombre : '')}" placeholder="Ej. Uso de arnés"></label>
            <label class="campo"><span>Norma o clave <em>(opcional)</em></span><input name="clave" maxlength="40" value="${esc(c ? c.clave : '')}" placeholder="Ej. NOM-009-STPS"></label>
          </div>
          <div class="campos campos--3">
            <div class="campo"><span>Tipo</span><div class="seg seg--sm" role="radiogroup" aria-label="Tipo">${[['interno', 'Interno'], ['externo', 'Externo']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${(c ? c.tipo : 'interno') === k ? ' is-on' : ''}" aria-checked="${(c ? c.tipo : 'interno') === k}" data-tipo="${k}">${t}</button>`).join('')}</div><input type="hidden" name="tipo" value="${c ? c.tipo : 'interno'}"></div>
            <label class="campo kp-check"><span>Constancia</span><span class="kp-switch"><input type="checkbox" name="dc3"${!c || c.dc3 ? ' checked' : ''}><span>Lleva DC-3</span></span></label>
            <label class="campo"><span>Duración</span><div class="unidad"><input class="mono" name="horas" type="number" min="0.5" step="0.5" value="${c ? c.horas : 4}"><b>h</b></div></label>
          </div>
          <div class="campo"><span>Vigencia (cada cuánto se renueva)</span>
            <div class="kp-vig"><div class="seg seg--sm" role="radiogroup" aria-label="Vigencia">${[[0, 'No vence'], [6, '6 meses'], [12, '1 año'], [24, '2 años'], [36, '3 años']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${vig === k ? ' is-on' : ''}" aria-checked="${vig === k}" data-vig="${k}">${t}</button>`).join('')}</div>
            <div class="unidad"><input class="mono" name="vigencia" type="number" min="0" max="120" value="${vig}" aria-label="Vigencia en meses"><b>meses</b></div></div></div>
          <label class="campo" id="cu-prov"${c && c.tipo === 'externo' ? '' : ' hidden'}><span>Proveedor</span><input name="proveedor" maxlength="80" value="${esc(c ? c.proveedor || '' : '')}" placeholder="Empresa o instructor externo"></label>
          <div class="campo"><span>Ícono</span><div class="kp-icos" role="radiogroup" aria-label="Ícono">${CAP.ICONOS.map((i) => `<button type="button" role="radio" class="kp-icos__b${(c ? c.icon : 'graduation-cap') === i ? ' is-on' : ''}" aria-checked="${(c ? c.icon : 'graduation-cap') === i}" data-ico="${i}" aria-label="${i}">${MP.icon(i)}</button>`).join('')}</div><input type="hidden" name="icon" value="${esc(c ? c.icon : 'graduation-cap')}"></div>
          <fieldset class="kp-ap"><legend>¿A quién le corresponde?</legend>
            <label class="kp-switch"><input type="checkbox" name="todos"${ap.todos ? ' checked' : ''}><span>A todo el personal</span></label>
            <div id="cu-ap"${ap.todos ? ' hidden' : ''}>
              <p class="muted small">Por grupo completo:</p>
              <div class="kp-chks">${st.listas.grupos.filter((g) => g.activo !== false).map((g) => `<label class="kp-chkb"><input type="checkbox" name="g" value="${esc(g.id)}"${ap.grupos.includes(g.id) ? ' checked' : ''}><span>${esc(g.nombre)}</span></label>`).join('')}</div>
              <p class="muted small">O por puesto:</p>
              <div class="kp-chks">${st.listas.puestos.filter((p) => p.activo !== false).map((p) => `<label class="kp-chkb"><input type="checkbox" name="p" value="${esc(p.id)}"${ap.puestos.includes(p.id) ? ' checked' : ''}><span>${esc(p.nombre)}</span></label>`).join('')}</div>
            </div>
            <p class="kp-apn" id="cu-n"></p>
          </fieldset>
          <small class="err" id="cu-err" role="alert"></small>
          <div class="cap__acc"><button type="button" class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('save')}${c ? 'Guardar cambios' : 'Agregar curso'}</button></div>
        </form>
      </div>`, (root) => {
      const fm = root.querySelector('#f-cu');
      const leer = () => ({ nombre: fm.elements.nombre.value, clave: fm.elements.clave.value, tipo: fm.elements.tipo.value, dc3: fm.elements.dc3.checked, horas: fm.elements.horas.value, vigencia: fm.elements.vigencia.value, proveedor: fm.elements.proveedor.value, icon: fm.elements.icon.value,
        aplica: { todos: fm.elements.todos.checked, grupos: [...fm.querySelectorAll('[name=g]:checked')].map((x) => x.value), puestos: [...fm.querySelectorAll('[name=p]:checked')].map((x) => x.value) } });
      const cuenta = () => { const d = leer(); const n = CAP.activos().filter((t) => d.aplica.todos || d.aplica.grupos.includes(t.grupo) || d.aplica.puestos.includes(t.puesto)).length; root.querySelector('#cu-n').innerHTML = `${MP.icon('users')}Le corresponde a <b>${n}</b> trabajador${n === 1 ? '' : 'es'} activo${n === 1 ? '' : 's'}.`; MP.icons(root.querySelector('#cu-n')); };
      root.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => { fm.elements.tipo.value = b.dataset.tipo; root.querySelectorAll('[data-tipo]').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); }); root.querySelector('#cu-prov').hidden = b.dataset.tipo !== 'externo'; }));
      root.querySelectorAll('[data-vig]').forEach((b) => b.addEventListener('click', () => { fm.elements.vigencia.value = b.dataset.vig; root.querySelectorAll('[data-vig]').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); }); }));
      fm.elements.vigencia.addEventListener('input', () => root.querySelectorAll('[data-vig]').forEach((x) => { const on = x.dataset.vig === String(+fm.elements.vigencia.value); x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on); }));
      root.querySelectorAll('[data-ico]').forEach((b) => b.addEventListener('click', () => { fm.elements.icon.value = b.dataset.ico; root.querySelectorAll('[data-ico]').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); }); }));
      fm.elements.todos.addEventListener('change', () => { root.querySelector('#cu-ap').hidden = fm.elements.todos.checked; cuenta(); });
      fm.addEventListener('change', cuenta);
      cuenta();
      if (!c) fm.elements.nombre.focus();
      fm.addEventListener('submit', (e) => {
        e.preventDefault();
        const r = CAP.guardarCurso(leer(), c && c.id);
        if (r.error) { root.querySelector('#cu-err').textContent = r.error; return; }
        const n = CAP.necesitan(r.c.id).filter((x) => x.e.id !== 'vigente').length;
        MP.toast(c ? 'Curso actualizado' : `${r.c.nombre} agregado`, n ? `${n} persona${n === 1 ? '' : 's'} lo necesita${n === 1 ? '' : 'n'}. Programa la sesión desde “Programa”.` : 'Todos los que lo requieren lo tienen vigente.');
        MP.closeSheet(); MP.refresh();
      });
    });
  }
})();
