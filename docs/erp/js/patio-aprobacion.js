/* ERP · Supervisión de patio: el Supervisor de patio reporta hallazgos y el Jefe de Seguridad
   Industrial los aprueba (se convierten en orden de trabajo y puede bajar su PDF) o los rechaza. */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;
  const D = 864e5;
  PAT.SUPERVISOR = 'Iván Lugo Armenta';
  const SUP_TXT = `${PAT.SUPERVISOR} · Supervisor de patio`;

  // ------------------------------------------------------------------
  // Datos
  // ------------------------------------------------------------------
  const S = () => PAT.store.state.solicitudes;
  PAT.nextSolicitud = () => 'HZ-' + String(S().reduce((a, x) => Math.max(a, +x.id.split('-')[1] || 0), 0) + 1).padStart(4, '0');
  PAT.pendientes = () => S().filter((x) => x.estado === 'pendiente').sort((a, b) => PAT.urgRank(a.urgencia) - PAT.urgRank(b.urgencia) || (a.creado < b.creado ? -1 : 1));
  PAT.misReportes = () => [...S()].sort((a, b) => (a.creado < b.creado ? 1 : -1));
  PAT.solicitud = (id) => S().find((x) => x.id === id);

  PAT.enviarHallazgo = function (datos) {
    const sl = { id: PAT.nextSolicitud(), creado: MP.iso(new Date()), reporto: MP.quien(PAT.SUPERVISOR), ...datos, estado: 'pendiente' };
    S().push(sl);
    PAT.asegurarResp(datos.responsable);
    PAT.store.save();
    return sl;
  };
  PAT.aprobar = function (id, cambios) {
    const sl = PAT.solicitud(id);
    const datos = { fotos: sl.fotos, descripcion: sl.descripcion, tipo: sl.tipo, categoria: sl.categoria, area: sl.area, equipo: sl.equipo, fecha: sl.fecha, urgencia: cambios.urgencia, responsable: cambios.responsable, accion: cambios.accion, compromiso: cambios.compromiso, reporto: `${sl.reporto} (Supervisor de patio)` };
    const h = PAT.guardarOrden(datos);
    h.solicitud = sl.id;
    h.eventos = [{ fecha: sl.creado, t: 'alta', texto: `Hallazgo ${sl.id} reportado por ${sl.reporto}, supervisor de patio.` },
      { fecha: MP.iso(new Date()), t: 'aprobada', texto: `Aprobado por el Jefe de Seguridad Industrial; se creó la orden de trabajo.${cambios.cambios.length ? ' Ajustes: ' + cambios.cambios.join(', ') + '.' : ''}` }];
    sl.estado = 'aprobada'; sl.ot = h.id; sl.revision = { fecha: MP.iso(new Date()), nota: cambios.nota || '', cambios: cambios.cambios };
    PAT.store.save();
    return h;
  };
  PAT.rechazar = function (id, motivo) {
    const sl = PAT.solicitud(id);
    sl.estado = 'rechazada'; sl.revision = { fecha: MP.iso(new Date()), nota: motivo };
    PAT.store.save();
    return sl;
  };
  PAT.retirar = function (id) { PAT.store.state.solicitudes = S().filter((x) => x.id !== id); PAT.store.save(); };

  // Demostración: 3 por aprobar, las órdenes recientes que vinieron del supervisor y un rechazo
  PAT.demoSolicitudes = function (st) {
    const PL = PAT._PLANT();
    const ahora = MP.TODAY.getTime();
    const sol = [];
    let n = 1;
    const id = () => 'HZ-' + String(n++).padStart(4, '0');
    const area = (eq) => (st.listas.equipos.find((e) => e.id === eq) || {}).area || 'patio';
    // Aprobadas: las órdenes más recientes registradas por personal de seguridad
    const recientes = [...st.ordenes].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).filter((h) => h.reporto !== 'Jefe de Seguridad Industrial').slice(0, 9).reverse();
    recientes.forEach((h, i) => {
      const sid = id();
      const apr = new Date(new Date(h.fecha).getTime() + (1 + (i % 3)) * 36e5);
      const cambio = i % 4 === 1;
      h.reporto = `${PAT.SUPERVISOR} (Supervisor de patio)`;
      h.solicitud = sid;
      h.eventos.splice(0, 1, { fecha: h.fecha, t: 'alta', texto: `Hallazgo ${sid} reportado por ${PAT.SUPERVISOR}, supervisor de patio.` }, { fecha: MP.iso(apr), t: 'aprobada', texto: `Aprobado por el Jefe de Seguridad Industrial; se creó la orden de trabajo.${cambio ? ' Ajustes: urgencia.' : ''}` });
      sol.push({ id: sid, creado: h.fecha, fecha: h.fecha, reporto: PAT.SUPERVISOR, fotos: h.fotos, descripcion: h.descripcion, tipo: h.tipo, categoria: h.categoria, area: h.area, equipo: h.equipo, urgencia: cambio ? (PAT.URG_IDS[Math.min(3, PAT.urgRank(h.urgencia) + 1)]) : h.urgencia, responsable: h.responsable, accion: h.accion, compromiso: h.compromiso, estado: 'aprobada', ot: h.id, revision: { fecha: MP.iso(apr), nota: '', cambios: cambio ? ['urgencia'] : [] } });
    });
    // Rechazada (duplicada)
    const dup = recientes[recientes.length - 3] || recientes[0];
    if (dup) {
      const f0 = new Date(ahora - 30 * 36e5);
      sol.push({ id: id(), creado: MP.iso(f0), fecha: MP.iso(f0), reporto: PAT.SUPERVISOR, fotos: [`demo:${dup.categoria}:41`], descripcion: dup.descripcion, tipo: dup.tipo, categoria: dup.categoria, area: dup.area, equipo: dup.equipo, urgencia: dup.urgencia, responsable: dup.responsable, accion: dup.accion, compromiso: dup.compromiso, estado: 'rechazada', revision: { fecha: MP.iso(new Date(ahora - 26 * 36e5)), nota: `Ya está reportado en la orden ${dup.id}; se le dará seguimiento ahí.` } });
    }
    // Pendientes de aprobar (de hoy y ayer)
    [[7, 'alta', 3], [14, 'media', 11], [25, 'critica', 0.8]].forEach(([k, urg, horas], i) => {
      const p = PL[k % PL.length];
      const fch = new Date(ahora - horas * 36e5);
      const fotos = [`demo:${p.c}:${(i * 17 + 5) % 97}`, ...(i === 1 ? [`demo:${p.c}:${(i * 29 + 3) % 97}`] : [])];
      sol.push({ id: id(), creado: MP.iso(new Date(fch.getTime() + 15 * 60e3)), fecha: MP.iso(fch), reporto: PAT.SUPERVISOR, fotos, descripcion: p.d, tipo: p.t, categoria: p.c, area: area(p.eq), equipo: p.eq, urgencia: urg, responsable: st.listas.responsables[p.r].nombre, accion: p.a, compromiso: PAT.compromiso(fch, urg), estado: 'pendiente' });
    });
    st.solicitudes = sol.sort((a, b) => (a.id < b.id ? -1 : 1));
    void D;
  };

  // ------------------------------------------------------------------
  // Piezas
  // ------------------------------------------------------------------
  const hace = (iso) => { const h = (MP.TODAY - new Date(iso)) / 36e5; return h < 1 ? `hace ${Math.max(1, Math.round(h * 60))} min` : h < 24 ? `hace ${Math.round(h)} h` : `hace ${Math.round(h / 24)} día${Math.round(h / 24) === 1 ? '' : 's'}`; };
  const estChip = (sl) => {
    if (sl.estado === 'pendiente') return MP.chip('warn', 'Esperando aprobación', 'hourglass');
    if (sl.estado === 'rechazada') return MP.chip('danger', 'No aprobado', 'circle-x');
    const h = PAT.store.state.ordenes.find((x) => x.id === sl.ot);
    if (!h) return MP.chip('ok', 'Aprobado', 'circle-check');
    return h.estado === 'cerrada' ? MP.chip('ok', `${sl.ot} · corregido`, 'circle-check') : PAT.vencida(h) ? MP.chip('danger', `${sl.ot} · vencida`, 'calendar-x-2') : h.estado === 'proceso' ? MP.chip('info', `${sl.ot} · en proceso`, 'loader') : MP.chip('info', `${sl.ot} · aprobado`, 'clipboard-check');
  };

  // Tarjeta de un reporte del supervisor (solo lectura)
  const tarjetaMia = (sl) => {
    const h = sl.ot ? PAT.store.state.ordenes.find((x) => x.id === sl.ot) : null;
    return `<article class="pt-sol pt-sol--${sl.estado}" style="--u:${PAT.urg(h ? h.urgencia : sl.urgencia).color}">
      ${PAT.img(sl.fotos[0], sl.descripcion, 'pt-sol__img')}
      <div class="pt-sol__b">
        <div class="pt-sol__top"><b class="mono">${esc(sl.id)}</b>${PAT.chipUrg(h ? h.urgencia : sl.urgencia)}<span class="muted small">${hace(sl.creado)}</span></div>
        <p class="pt-sol__d">${esc(sl.descripcion)}</p>
        <p class="pt-sol__m">${MP.icon('map-pin')}<span>${esc(PAT.area(sl.area).nombre)} · ${esc(PAT.equipo(sl.equipo).nombre)}</span></p>
        <div class="pt-sol__e">${estChip(sl)}</div>
        ${sl.estado === 'rechazada' ? `<p class="pt-sol__nota">${MP.icon('message-square-text')}<span><b>Motivo:</b> ${esc(sl.revision.nota)}</span></p>` : ''}
        ${h ? `<p class="pt-sol__m">${MP.icon('user-round')}<span>${esc(h.responsable)} · compromiso ${f.dateS(h.compromiso)}${sl.revision && sl.revision.cambios && sl.revision.cambios.length ? ` · el jefe ajustó ${esc(sl.revision.cambios.join(', '))}` : ''}</span></p>` : ''}
        ${sl.estado === 'pendiente' ? `<button type="button" class="link pt-sol__ret" data-retirar="${esc(sl.id)}">${MP.icon('undo-2')}Retirar reporte</button>` : ''}
      </div></article>`;
  };
  PAT.seccionMios = (n) => { const l = PAT.misReportes().slice(0, n); return `<section class="sec"><div class="sec__head sec__head--row"><div><h2>Mis últimos reportes</h2></div><a class="link" href="#/patio-mios">Ver todos ${MP.icon('arrow-right')}</a></div>${l.length ? `<div class="pt-sols">${l.map(tarjetaMia).join('')}</div>` : MP.empty('camera', 'Aún no envías reportes', 'Registra el primero arriba.')}</section>`; };
  // Retirar (dos toques) en cualquier vista del supervisor
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-retirar]'); if (!b) return;
    if (!b.dataset.arm) { b.dataset.arm = '1'; b.innerHTML = `${MP.icon('undo-2')}Toca otra vez para retirarlo`; MP.icons(b); return; }
    PAT.retirar(b.dataset.retirar); MP.toast('Reporte retirado', 'Ya no le aparece al jefe.', 'info'); MP.refresh();
  });

  // ------------------------------------------------------------------
  // Supervisor: Mis reportes
  // ------------------------------------------------------------------
  let FM = 'todos';
  MP.views['patio-mios'] = {
    titulo: 'Mis reportes',
    render(main) {
      const all = PAT.misReportes();
      const n = (e) => all.filter((x) => x.estado === e).length;
      const corr = all.filter((x) => { const h = x.ot && PAT.store.state.ordenes.find((o) => o.id === x.ot); return h && h.estado === 'cerrada'; }).length;
      const l = all.filter((x) => FM === 'todos' || x.estado === FM);
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Mis reportes</h1><p class="lead">Lo que has enviado y en qué va: si el jefe ya lo aprobó, la orden de trabajo que se creó y si ya se corrigió.</p></div>
          <a class="btn btn--primary" href="#/patio">${MP.icon('camera')}Registrar hallazgo</a></div>
        <div class="pt-kpis kp-kpis4">
          <div class="pt-kpi"><span class="pt-kpi__t">${MP.icon('send')}Enviados</span><b class="num">${all.length}</b><span>en total</span></div>
          <div class="pt-kpi pt-kpi--warn"><span class="pt-kpi__t">${MP.icon('hourglass')}Esperando aprobación</span><b class="num">${n('pendiente')}</b><span>los revisa el jefe</span></div>
          <div class="pt-kpi pt-kpi--ok"><span class="pt-kpi__t">${MP.icon('circle-check')}Aprobados</span><b class="num">${n('aprobada')}</b><span>${corr} ya corregidos</span></div>
          <div class="pt-kpi"><span class="pt-kpi__t">${MP.icon('circle-x')}No aprobados</span><b class="num">${n('rechazada')}</b><span>con su motivo</span></div>
        </div>
        <div class="filtros"><div class="seg seg--sm" role="radiogroup" aria-label="Estado">${[['todos', 'Todos'], ['pendiente', 'Esperando'], ['aprobada', 'Aprobados'], ['rechazada', 'No aprobados']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${FM === k ? ' is-on' : ''}" aria-checked="${FM === k}" data-fm="${k}">${t}</button>`).join('')}</div></div>
        ${l.length ? `<div class="pt-sols">${l.map(tarjetaMia).join('')}</div>` : MP.empty('inbox', 'Nada aquí', 'Cambia el filtro o registra un hallazgo.')}
      </section>`;
      MP.icons(main); PAT.pintarFotos(main);
      main.querySelectorAll('[data-fm]').forEach((b) => b.addEventListener('click', () => { FM = b.dataset.fm; MP.refresh(); }));
    },
  };

  // ------------------------------------------------------------------
  // Jefe: Por aprobar
  // ------------------------------------------------------------------
  MP.views['patio-aprobar'] = {
    titulo: 'Por aprobar',
    render(main) {
      const pend = PAT.pendientes();
      const hist = S().filter((x) => x.estado !== 'pendiente').sort((a, b) => (a.revision.fecha < b.revision.fecha ? 1 : -1)).slice(0, 8);
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Hallazgos por aprobar</h1><p class="lead">Lo que reportó el supervisor de patio. Revisa las fotos, ajusta urgencia, responsable o fecha si hace falta y apruébalo: se crea la orden de trabajo y puedes descargar su PDF.</p></div></div>
        ${pend.length ? `<div class="pt-aps">${pend.map((sl) => { const u = PAT.urg(sl.urgencia); return `<article class="pt-ap" style="--u:${u.color}">
          <div class="pt-ap__fotos">${PAT.img(sl.fotos[0], sl.descripcion, 'pt-ap__img')}${sl.fotos.length > 1 ? `<span class="pt-ap__mas">+${sl.fotos.length - 1} foto${sl.fotos.length > 2 ? 's' : ''}</span>` : ''}</div>
          <div class="pt-ap__b">
            <div class="pt-sol__top"><b class="mono">${esc(sl.id)}</b>${PAT.chipUrg(sl.urgencia)}<span class="muted small">${hace(sl.creado)}</span></div>
            <h3>${esc(sl.descripcion)}</h3>
            <p class="pt-sol__m">${MP.icon('map-pin')}${esc(PAT.area(sl.area).nombre)} · <b>${esc(PAT.equipo(sl.equipo).nombre)}</b> · ${MP.icon(PAT.cat(sl.categoria).icon)}${esc(PAT.cat(sl.categoria).nombre)}</p>
            <div class="pt-ap__acc"><b>Acción que propone</b><p>${esc(sl.accion)}</p></div>
            <dl class="pt-ap__dl"><div><dt>Reportó</dt><dd>${esc(sl.reporto)}<small>Supervisor de patio · ${f.dt(sl.fecha)}</small></dd></div><div><dt>Responsable propuesto</dt><dd>${esc(sl.responsable || '—')}<small>${PAT.cargaDe(sl.responsable).activas} órdenes activas</small></dd></div>
              ${PAT.historialEquipo(sl.equipo, 90).length ? `<div><dt>Historial del equipo</dt><dd>${PAT.historialEquipo(sl.equipo, 90).length} hallazgos en 90 días</dd></div>` : ''}</dl>
            <div class="pt-ap__btns"><button type="button" class="btn btn--primary" data-rev="${esc(sl.id)}">${MP.icon('clipboard-check')}Revisar y aprobar</button><button type="button" class="btn btn--ghost" data-rech="${esc(sl.id)}">${MP.icon('circle-x')}No aprobar</button></div>
          </div></article>`; }).join('')}</div>` : `<p class="ok-line">${MP.icon('circle-check')}No hay hallazgos pendientes de aprobar.</p>`}
        <section class="sec"><div class="sec__head"><h2>Revisados recientemente</h2></div>
          ${hist.length ? `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla pt-tabla"><thead><tr><th scope="col">Reporte</th><th scope="col">Hallazgo</th><th scope="col">Revisado</th><th scope="col">Resultado</th></tr></thead>
          <tbody>${hist.map((sl) => `<tr style="--u:${PAT.urg(sl.urgencia).color}"${sl.ot ? ` data-orden="${esc(sl.ot)}" tabindex="0"` : ''}><td><b class="mono">${esc(sl.id)}</b><small class="kp-sub">${esc(sl.reporto)}</small></td><td class="pt-hz"><span class="pt-hz__d">${esc(sl.descripcion)}</span><small>${esc(PAT.equipo(sl.equipo).nombre)}</small></td><td class="mono">${f.dt(sl.revision.fecha)}</td><td>${sl.estado === 'aprobada' ? `${MP.chip('ok', `Aprobado · ${sl.ot}`, 'circle-check')}` : `${MP.chip('danger', 'No aprobado', 'circle-x')}<small class="kp-sub">${esc(sl.revision.nota)}</small>`}</td></tr>`).join('')}</tbody></table></div>` : ''}
        </section>
      </section>`;
      MP.icons(main); PAT.pintarFotos(main);
      main.querySelectorAll('[data-rev]').forEach((b) => b.addEventListener('click', () => revisar(b.dataset.rev)));
      main.querySelectorAll('[data-rech]').forEach((b) => b.addEventListener('click', () => rechazar(b.dataset.rech)));
    },
  };

  const localD = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };

  function revisar(id) {
    const sl = PAT.solicitud(id);
    const st = PAT.store.state;
    const R = { urgencia: sl.urgencia, responsable: sl.responsable, compromiso: localD(sl.compromiso), manual: false };
    const resps = st.listas.responsables.filter((r) => r.activo !== false || r.nombre === sl.responsable);
    MP.openSheet(`
      <div class="pt-fi pt-rev" style="--u:${PAT.urg(sl.urgencia).color}">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <div class="pt-fi__head"><span class="mono pt-fi__id">${esc(sl.id)}</span>${MP.chip('warn', 'Por aprobar', 'hourglass')}<span class="muted small">Reportó ${esc(sl.reporto)} · ${f.dt(sl.fecha)}</span></div>
        <h2 class="pt-fi__t">${esc(sl.descripcion)}</h2>
        <p class="pt-fi__m">${MP.icon('map-pin')}${esc(PAT.area(sl.area).nombre)} · <b>${esc(PAT.equipo(sl.equipo).nombre)}</b> · ${esc(PAT.cat(sl.categoria).nombre)}</p>
        <div class="pt-gal"><div class="pt-gal__main" id="gal-main">${PAT.img(sl.fotos[0], 'Foto del hallazgo')}</div>
          ${sl.fotos.length > 1 ? `<div class="pt-gal__th">${sl.fotos.map((r, i) => `<button type="button" class="pt-gal__b${i === 0 ? ' is-on' : ''}" data-g="${i}" aria-label="Ver foto ${i + 1}">${PAT.img(r, '')}</button>`).join('')}</div>` : ''}</div>
        <form id="f-rev" class="cap__form" novalidate>
          <div class="campo"><span>Urgencia <em>(propuesta: ${esc(PAT.urg(sl.urgencia).nombre)})</em></span>
            <div class="seg pt-rev__urg" role="radiogroup" aria-label="Urgencia">${st.urgencias.map((u) => `<button type="button" role="radio" class="seg__b${R.urgencia === u.id ? ' is-on' : ''}" aria-checked="${R.urgencia === u.id}" data-u="${u.id}" style="--u:${u.color}"><i class="pt-rev__dot"></i>${esc(u.nombre)}</button>`).join('')}</div></div>
          <div class="campos campos--2">
            <label class="campo"><span>Responsable</span><select name="responsable">${resps.map((r) => `<option${r.nombre === R.responsable ? ' selected' : ''}>${esc(r.nombre)}</option>`).join('')}</select></label>
            <label class="campo"><span>Fecha compromiso</span><input type="date" name="compromiso" value="${R.compromiso}"><small class="hint" id="rv-hint">Según la urgencia.</small></label>
          </div>
          <label class="campo"><span>Acción correctiva</span><textarea name="accion" rows="3" maxlength="300">${esc(sl.accion)}</textarea></label>
          <small class="err" id="rv-err" role="alert"></small>
          <div class="pt-fi__btns">
            <button type="submit" class="btn btn--primary" data-pdf="1">${MP.icon('file-down')}Aprobar y descargar PDF</button>
            <button type="submit" class="btn btn--ghost" data-pdf="0">${MP.icon('clipboard-check')}Solo aprobar</button>
          </div>
        </form>
      </div>`, (root) => {
      const fm = root.querySelector('#f-rev');
      PAT.pintarFotos(root);
      root.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { root.querySelector('#gal-main').innerHTML = PAT.img(sl.fotos[+b.dataset.g], 'Foto del hallazgo'); PAT.pintarFotos(root.querySelector('#gal-main')); root.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('is-on', x === b)); }));
      root.querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => {
        R.urgencia = b.dataset.u;
        root.querySelectorAll('[data-u]').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); });
        if (!R.manual) { fm.elements.compromiso.value = localD(PAT.compromiso(new Date(sl.fecha), R.urgencia)); root.querySelector('#rv-hint').textContent = `${PAT.plazoTxt(PAT.urg(R.urgencia))} desde el hallazgo.`; }
        root.querySelector('.pt-rev').style.setProperty('--u', PAT.urg(R.urgencia).color);
      }));
      fm.elements.compromiso.addEventListener('change', () => { R.manual = true; root.querySelector('#rv-hint').textContent = 'Fecha cambiada a mano.'; });
      let pdf = true;
      fm.querySelectorAll('[data-pdf]').forEach((b) => b.addEventListener('click', () => { pdf = b.dataset.pdf === '1'; }));
      fm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const comp = fm.elements.compromiso.value, acc = fm.elements.accion.value.trim();
        if (!comp || comp < sl.fecha.slice(0, 10)) { root.querySelector('#rv-err').textContent = 'La fecha compromiso no puede ser antes del hallazgo.'; return; }
        if (acc.length < 6) { root.querySelector('#rv-err').textContent = 'Escribe la acción correctiva.'; return; }
        const cambios = [];
        if (R.urgencia !== sl.urgencia) cambios.push('urgencia');
        if (fm.elements.responsable.value !== sl.responsable) cambios.push('responsable');
        if (acc !== sl.accion) cambios.push('acción');
        if (R.manual) cambios.push('fecha compromiso');
        const h = PAT.aprobar(sl.id, { urgencia: R.urgencia, responsable: fm.elements.responsable.value, accion: acc, compromiso: R.manual ? MP.iso(new Date(comp + 'T23:59')) : PAT.compromiso(new Date(sl.fecha), R.urgencia), cambios });
        MP.toast(`Aprobado: orden ${h.id}`, `${PAT.urg(h.urgencia).nombre} · ${h.responsable} · compromiso ${f.dateS(h.compromiso)}.`);
        MP.refresh();
        if (pdf) { const btn = fm.querySelector('[data-pdf="1"]'); await PAT.pdfOrden(h.id, btn); }
        PAT.fichaOrden(h.id);
      });
    });
  }

  function rechazar(id) {
    const sl = PAT.solicitud(id);
    MP.openSheet(`
      <div class="kp-form">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <h2>No aprobar ${esc(sl.id)}</h2>
        <p class="lead">${esc(sl.descripcion)}</p>
        <form id="f-rch" class="cap__form" novalidate>
          <div class="campo"><span>Motivo (lo verá el supervisor)</span>
            <div class="pt-motivos">${['Ya está reportado en otra orden.', 'No es un riesgo; no requiere orden.', 'Faltan fotos o datos; vuelve a reportarlo.', 'Ya se corrigió en el momento.'].map((m) => `<button type="button" class="kp-chkb" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
            <textarea name="motivo" rows="3" maxlength="200" placeholder="Escribe el motivo"></textarea></div>
          <small class="err" id="rc-err" role="alert"></small>
          <div class="cap__acc"><button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">${MP.icon('circle-x')}No aprobar</button></div>
        </form>
      </div>`, (root) => {
      const fm = root.querySelector('#f-rch');
      root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { fm.elements.motivo.value = b.dataset.m; fm.elements.motivo.focus(); }));
      fm.addEventListener('submit', (e) => {
        e.preventDefault();
        const m = fm.elements.motivo.value.trim();
        if (m.length < 5) { root.querySelector('#rc-err').textContent = 'Escribe el motivo para que el supervisor sepa qué pasó.'; return; }
        PAT.rechazar(sl.id, m); MP.toast(`${sl.id} no aprobado`, 'El supervisor verá el motivo en “Mis reportes”.', 'info'); MP.closeSheet(); MP.refresh();
      });
    });
  }
})();
