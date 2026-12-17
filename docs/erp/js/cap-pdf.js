/* ERP · Capacitación: PDF de lista de asistencia (para firmar), kardex del trabajador y
   reporte de cumplimiento. Usa el mismo motor HTML → PDF del módulo de patio (MP.pdfDoc). */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  const PIE = 'Capacitación';
  const est = (e) => `<span class="pp-e pp-e--${e.prog ? 'info' : e.tono}">${e.prog ? `Programado ${f.dateS(e.prog.fecha)}` : esc(e.nombre)}</span>`;
  const barra = (n) => `<span class="pp-kb">${['vigente', 'porvencer', 'vencido', 'pendiente'].map((k) => (n[k] ? `<i style="flex:${n[k]};background:${CAP.EST[k].color}"></i>` : '')).join('')}</span>`;
  const ley = () => `<div class="pp-ley">${['vigente', 'porvencer', 'vencido', 'pendiente'].map((k) => `<span><i style="background:${CAP.EST[k].color}"></i>${CAP.EST[k].nombre}</span>`).join('')}</div>`;

  // ------------------------------------------------------------------
  // Lista de asistencia de una sesión
  // ------------------------------------------------------------------
  function docLista(s) {
    const c = CAP.curso(s.curso);
    const gente = s.participantes.map((id) => CAP.trab(id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const reg = (tid) => CAP.store.state.registros.find((r) => r.sesion === s.id && r.trabajador === tid);
    const POR = 18;
    const pags = [];
    for (let i = 0; i < Math.max(1, Math.ceil(gente.length / POR)); i++) {
      const l = gente.slice(i * POR, (i + 1) * POR);
      pags.push(`<div class="pp-body">
        ${i === 0 ? `<h1 class="pp-ot__t">${esc(c.nombre)}</h1>
        <table class="pp-kv"><tbody>
          <tr><th>Sesión</th><td class="mono">${esc(s.id)}</td><th>Norma o clave</th><td>${esc(c.clave || '—')}</td></tr>
          <tr><th>Fecha</th><td>${f.date(s.fecha)} · ${esc(s.hora)}</td><th>Duración</th><td>${f.n1(s.horas)} horas</td></tr>
          <tr><th>Instructor</th><td>${esc(s.instructor || '—')}</td><th>Tipo</th><td>${s.tipo === 'externo' ? 'Externo' : 'Interno'} · ${c.dc3 ? 'con constancia DC-3' : 'sin DC-3'}</td></tr>
          <tr><th>Lugar</th><td>${esc(s.lugar || '—')}</td><th>Vigencia</th><td>${esc(CAP.vigenciaTxt(c))}${s.estado === 'realizada' && c.vigencia ? ` · vence ${f.date(CAP.masMeses(s.fecha, c.vigencia))}` : ''}</td></tr>
        </tbody></table>
        <h2 class="pp-s">Lista de asistencia <small>(${gente.length} convocados)</small></h2>` : '<h2 class="pp-s">Lista de asistencia <small>(continuación)</small></h2>'}
        <table class="pp-t pp-t--lista"><thead><tr><th class="r">#</th><th>No.</th><th>Nombre</th><th>Puesto</th>${s.estado === 'realizada' ? '<th>Folio DC-3</th>' : ''}<th>Firma</th></tr></thead>
        <tbody>${l.map((t, k) => { const r = reg(t.id); const falto = s.estado === 'realizada' && !s.asistentes.includes(t.id); return `<tr><td class="r">${i * POR + k + 1}</td><td class="mono">${esc(t.num)}</td><td><b>${esc(t.nombre)}</b></td><td>${esc(CAP.puesto(t.puesto).nombre)}<small>${esc(CAP.grupo(t.grupo).nombre)}</small></td>${s.estado === 'realizada' ? `<td class="mono">${falto ? '<span class="pp-e pp-e--danger">Faltó</span>' : r && r.folio ? esc(r.folio) : '—'}</td>` : ''}<td class="pp-firma"></td></tr>`; }).join('')}</tbody></table>
        ${i === Math.ceil(gente.length / POR) - 1 || gente.length === 0 ? `<div class="pp-firmas"><div><i></i><span>Instructor · ${esc(s.instructor || '')}</span></div><div><i></i><span>Seguridad Industrial</span></div><div><i></i><span>Recursos Humanos</span></div></div>` : ''}
      </div>`);
    }
    return { pags, charts: [], nombre: `NUTRIKOWI-Lista-${s.id}.pdf`, titulo: 'Lista de asistencia', sub: `${s.id} · ${c.nombre}`, pie: PIE, portada: false };
  }

  // ------------------------------------------------------------------
  // Kardex del trabajador
  // ------------------------------------------------------------------
  function docKardex(t) {
    const { l, n } = CAP.resumenTrab(t);
    const regs = CAP.registrosDe(t.id);
    const sig = CAP.siguiente(t);
    const pags = [`<div class="pp-body">
      <div class="pp-kx"><div><span>Kardex de capacitación</span><h1>${esc(t.nombre)}</h1><p>No. ${esc(t.num)} · ${esc(CAP.puesto(t.puesto).nombre)} · ${esc(CAP.grupo(t.grupo).nombre)}</p><p>Ingreso: ${f.date(t.ingreso)}${t.curp ? ` · CURP ${esc(t.curp)}` : ''}${t.activo === false ? ` · Baja: ${f.date(t.baja)}` : ''}</p></div>
        <div class="pp-kx__c"><b>${f.n(n.cumple)}<i>%</i></b><span>al día · ${n.vigente + n.porvencer} de ${n.total}</span>${barra(n)}</div></div>
      <h2 class="pp-s">Cursos que le corresponden</h2>
      <table class="pp-t"><thead><tr><th>Curso</th><th>Tipo</th><th>Última vez</th><th>Vence</th><th>Folio DC-3</th><th>Estado</th></tr></thead>
      <tbody>${[...l].sort((a, b) => a.e.orden - b.e.orden).map(({ c, e }) => `<tr><td><b>${esc(c.nombre)}</b><small>${esc(c.clave || '')}</small></td><td>${c.tipo === 'externo' ? 'Externo' : 'Interno'}</td><td class="mono nw">${e.reg ? f.date(e.reg.fecha) : '—'}</td><td class="mono nw">${e.reg ? (e.reg.vence ? f.date(e.reg.vence) : 'No vence') : '—'}</td><td class="mono nw">${e.reg && e.reg.folio ? esc(e.reg.folio) : '—'}</td><td>${est(e)}</td></tr>`).join('')}</tbody></table>
      ${sig.length ? `<h2 class="pp-s">Lo que sigue</h2><ol class="pp-lec">${sig.slice(0, 4).map((x) => `<li class="n${x.e.id === 'vencido' ? 3 : x.e.id === 'porvencer' ? 2 : 1}"><b>${esc(x.c.nombre)}</b><span>${esc(CAP.estadoTxt(x.e))}${x.e.prog ? ` · programado para el ${f.date(x.e.prog.fecha)} (${x.e.prog.id})` : ' · sin programar'}</span></li>`).join('')}</ol>` : '<p class="pp-ok">Tiene al día todos los cursos de su puesto.</p>'}
      <h2 class="pp-s">Historial <small>(${regs.length} registros · ${f.n(regs.reduce((a, r) => a + (r.horas || 0), 0))} horas)</small></h2>
      <table class="pp-t"><thead><tr><th>Fecha</th><th>Curso</th><th>Instructor</th><th class="r">Horas</th><th>Folio DC-3</th></tr></thead>
      <tbody>${regs.slice(0, 16).map((r) => `<tr><td class="mono nw">${f.date(r.fecha)}</td><td>${esc(CAP.curso(r.curso).nombre)}</td><td>${esc(r.instructor || '')}</td><td class="r mono">${f.n1(r.horas || 0)}</td><td class="mono nw">${esc(r.folio || '—')}</td></tr>`).join('')}</tbody></table>
      ${regs.length > 16 ? `<p class="pp-n">Y ${regs.length - 16} registros anteriores.</p>` : ''}
      <div class="pp-firmas"><div><i></i><span>Trabajador · ${esc(t.nombre)}</span></div><div><i></i><span>Seguridad Industrial</span></div><div><i></i><span>Recursos Humanos</span></div></div>
    </div>`];
    return { pags, charts: [], nombre: `NUTRIKOWI-Kardex-${t.num}.pdf`, titulo: 'Kardex de capacitación', sub: `${t.nombre} · No. ${t.num}`, pie: PIE, portada: false };
  }

  // ------------------------------------------------------------------
  // Reporte de cumplimiento
  // ------------------------------------------------------------------
  function docReporte() {
    const d = CAP.datosTablero();
    const { n } = d;
    const hoy = CAP.hoy();
    const prox = CAP.proximas().filter((s) => s.fecha >= hoy).slice(0, 8);
    const venc = CAP.vencimientos(hoy, CAP.masDias(hoy, 60));
    const nec = CAP.necesidades();
    const sub = `Corte al ${f.date(hoy)}`;
    const pags = [];
    const charts = [];
    pags.push(`${MP.pdfPortada('Capacitación · Seguridad industrial', 'Reporte de cumplimiento de capacitación', sub)}
      <div class="pp-body">
        <div class="pp-kpis">
          <div class="pp-kpi"><span>Personal al día</span><b>${f.n(n.cumple)}<i>%</i></b><small>${n.vigente + n.porvencer} de ${n.total} cursos</small></div>
          <div class="pp-kpi pp-kpi--d"><span>Vencidos</span><b>${n.vencido}</b><small>${new Set(d.m.filter((x) => x.e.id === 'vencido').map((x) => x.t.id)).size} personas</small></div>
          <div class="pp-kpi"><span>Nunca tomados</span><b>${n.pendiente}</b><small>${new Set(d.m.filter((x) => x.e.id === 'pendiente').map((x) => x.t.id)).size} personas</small></div>
          <div class="pp-kpi"><span>Por vencer</span><b>${n.porvencer}</b><small>en ${CAP.store.state.ajustes.avisoDias} días</small></div>
          <div class="pp-kpi"><span>Horas-hombre ${d.año}</span><b>${f.n(d.horasAño)}</b><small>${d.dc3Año} DC-3 emitidas</small></div>
        </div>
        <h2 class="pp-s">Cumplimiento por área</h2><p class="pp-n">Cursos requeridos de cada grupo por estado; al final, el porcentaje al día.</p>
        <div class="pp-chart" style="height:${d.porGrupo.length * 30 + 44}px"><canvas data-c="grupo"></canvas></div>${ley()}
        <h2 class="pp-s">Personal al día, fin de cada mes</h2>
        <div class="pp-chart" style="height:200px"><canvas data-c="hist"></canvas></div>
      </div>`);
    charts.push(['grupo', CAP.cfg.estados(d.porGrupo, true, true)], ['hist', CAP.cfg.cumplimiento(d.hist, true)]);

    pags.push(`<div class="pp-body">
      <h2 class="pp-s">Estado por curso</h2><p class="pp-n">Personas a las que les corresponde cada curso; el número al final es el total.</p>
      <div class="pp-chart" style="height:${d.porCurso.length * 27 + 44}px"><canvas data-c="curso"></canvas></div>${ley()}
      <h2 class="pp-s">Necesidades sin programar</h2>
      ${nec.length ? `<table class="pp-t"><thead><tr><th>Curso</th><th>Tipo</th><th class="r">Vencidos</th><th class="r">Pendientes</th><th class="r">Por vencer</th><th>Quiénes</th></tr></thead>
      <tbody>${nec.slice(0, 10).map((x) => `<tr><td><b>${esc(x.c.nombre)}</b><small>${esc(x.c.clave || '')}</small></td><td>${x.c.tipo === 'externo' ? 'Externo' : 'Interno'}</td><td class="r mono ${x.venc ? 'v-d' : ''}">${x.venc}</td><td class="r mono">${x.pend}</td><td class="r mono">${x.porv}</td><td>${x.sin.slice(0, 3).map((y) => esc(y.t.nombre.split(' ').slice(0, 2).join(' '))).join(', ')}${x.sin.length > 3 ? ` y ${x.sin.length - 3} más` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="pp-ok">Todas las necesidades están programadas.</p>'}
    </div>`);
    charts.push(['curso', CAP.cfg.estados(d.porCurso, false, true)]);

    // Personas con pendientes
    const gente = d.gente;
    const POR = 15;
    for (let i = 0; i < Math.max(1, Math.ceil(gente.length / POR)); i++) {
      const l = gente.slice(i * POR, (i + 1) * POR);
      pags.push(`<div class="pp-body">
        <h2 class="pp-s">Personas con cursos vencidos o pendientes${i ? ' (continuación)' : ''}</h2>
        ${i ? '' : `<p class="pp-n">${gente.length} personas. Primero quien tiene más vencidos.</p>`}
        ${l.length ? `<table class="pp-t"><thead><tr><th>No.</th><th>Trabajador</th><th>Grupo</th><th class="r">Al día</th><th class="r">Venc.</th><th class="r">Pend.</th><th>Lo que sigue</th></tr></thead>
        <tbody>${l.map(({ t, n: nn, sig }) => `<tr><td class="mono">${esc(t.num)}</td><td><b>${esc(t.nombre)}</b><small>${esc(CAP.puesto(t.puesto).nombre)}</small></td><td>${esc(CAP.grupo(t.grupo).nombre)}</td><td class="r mono nw">${f.n(nn.cumple)} %</td><td class="r mono ${nn.vencido ? 'v-d' : ''}">${nn.vencido}</td><td class="r mono">${nn.pendiente}</td><td>${esc(sig[0].c.nombre)}<small>${est(sig[0].e)}</small></td></tr>`).join('')}</tbody></table>` : '<p class="pp-ok">Todo el personal está al día.</p>'}
      </div>`);
    }

    pags.push(`<div class="pp-body">
      <h2 class="pp-s">Próximas sesiones</h2>
      ${prox.length ? `<table class="pp-t"><thead><tr><th>Sesión</th><th>Fecha</th><th>Curso</th><th>Instructor y lugar</th><th class="r">Convocados</th></tr></thead>
      <tbody>${prox.map((s) => `<tr><td class="mono nw">${esc(s.id)}</td><td class="mono nw">${f.date(s.fecha)}<small>${esc(s.hora)}</small></td><td><b>${esc(CAP.curso(s.curso).nombre)}</b></td><td>${esc(s.instructor)}<small>${esc(s.lugar)}</small></td><td class="r mono">${s.participantes.length}</td></tr>`).join('')}</tbody></table>` : '<p class="pp-n">No hay sesiones programadas.</p>'}
      <h2 class="pp-s">Vencimientos de los próximos 60 días</h2>
      ${venc.length ? `<table class="pp-t"><thead><tr><th>Vence</th><th>Trabajador</th><th>Curso</th><th>Situación</th></tr></thead>
      <tbody>${venc.slice(0, 18).map((v) => `<tr><td class="mono nw">${f.date(v.r.vence)}</td><td><b>${esc(v.t.nombre)}</b><small>${esc(CAP.puesto(v.t.puesto).nombre)}</small></td><td>${esc(v.c.nombre)}</td><td>${v.prog ? `<span class="pp-e pp-e--info">Programado ${f.dateS(v.prog.fecha)}</span>` : '<span class="pp-e pp-e--warn">Sin programar</span>'}</td></tr>`).join('')}</tbody></table>${venc.length > 18 ? `<p class="pp-n">Y ${venc.length - 18} más.</p>` : ''}` : '<p class="pp-ok">Nada vence en los próximos 60 días.</p>'}
    </div>`);
    return { pags, charts, nombre: `NUTRIKOWI-Capacitacion-${hoy}.pdf`, titulo: 'Reporte de capacitación', sub, pie: PIE, portada: true };
  }

  CAP.pdfLista = (id, b) => { const s = CAP.sesion(id); if (s) MP.pdfDoc(docLista(s), b); };
  CAP.pdfKardex = (id, b) => { const t = CAP.store.state.trabajadores.find((x) => x.id === id); if (t) MP.pdfDoc(docKardex(t), b); };
  CAP.pdfReporte = (b) => MP.pdfDoc(docReporte(), b);
  CAP._docs = { lista: (id) => docLista(CAP.sesion(id)), kardex: (id) => docKardex(CAP.trab(id)), reporte: docReporte };
})();
