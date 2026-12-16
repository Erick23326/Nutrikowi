/* ERP · Supervisión de patio: reportes semanal y mensual. Los cálculos y las gráficas se
   comparten con el PDF (patio-pdf.js). */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;
  const R = { modo: 'semana', off: 0 };
  PAT.R = R;
  const D = 864e5;

  // Colores: nuevos (naranja de marca) y cerrados (azul acero) validados como par; activas en gris tinta.
  PAT.COL = { nuevos: '#D9660A', cerrados: '#1F6AA5', activas: '#8D97A2' };
  const urgCol = () => PAT.store.state.urgencias.map((u) => u.color);

  // ------------------------------------------------------------------
  // Datos del reporte de un periodo
  // ------------------------------------------------------------------
  PAT.datos = function (modo, off) {
    const st = PAT.store.state;
    const p = PAT.periodo(modo, off), pa = PAT.periodo(modo, off + 1);
    const s = PAT.resumen(p);
    // Periodo en curso: se compara contra los mismos días del anterior
    const paC = p.enCurso ? { ...pa, fin: MP.iso(new Date(new Date(pa.ini).getTime() + (MP.TODAY - new Date(p.ini)))), enCurso: false } : pa;
    const sa = PAT.resumen(paC);
    const primera = st.ordenes.reduce((m, h) => (h.fecha < m ? h.fecha : m), '9999');
    const hayAnt = primera <= pa.ini;
    const lectura = PAT.lectura(p, s, hayAnt ? sa : null);

    // Tendencia de 12 periodos
    const pers = []; for (let i = off + 11; i >= off; i--) { const q = PAT.periodo(modo, i); const r = PAT.resumen(q); pers.push({ i, p: q, nuevos: r.nuevos.length, cerrados: r.cerrados.length, activas: r.pendientes.length }); }

    // Por área y por tipo de hallazgo (lo nuevo del periodo), separado por urgencia
    const ids = st.urgencias.map((u) => u.id);
    const agrupa = (campo, nombre) => {
      const m = new Map(); s.nuevos.forEach((h) => { if (!m.has(h[campo])) m.set(h[campo], ids.map(() => 0)); m.get(h[campo])[PAT.urgRank(h.urgencia)]++; });
      return [...m.entries()].map(([k, v]) => ({ k, n: nombre(k), v, total: v.reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total || PAT.urgRank(a.k) - PAT.urgRank(b.k));
    };
    const porArea = agrupa('area', (k) => PAT.area(k).nombre);
    const porCat = agrupa('categoria', (k) => PAT.cat(k).nombre);

    // Antigüedad de las órdenes activas al corte
    const corteT = new Date(s.corte).getTime();
    const BK = [['0 a 3 días', 0, 3], ['4 a 7', 3, 7], ['8 a 15', 7, 15], ['16 a 30', 15, 30], ['Más de 30', 30, 1e9]];
    const antig = BK.map(([t, a, b]) => { const v = ids.map(() => 0); s.pendientes.forEach((h) => { const d = (corteT - new Date(h.fecha)) / D; if (d >= a && d < b) v[PAT.urgRank(h.urgencia)]++; }); return { t, v, total: v.reduce((x, y) => x + y, 0) }; });

    // Responsables: lo asignado en el periodo, lo cerrado, a tiempo y lo pendiente al corte
    const nombres = [...new Set([...s.nuevos, ...s.cerrados, ...s.pendientes].map((h) => h.responsable))];
    const resp = nombres.map((n) => {
      const cer = s.cerrados.filter((h) => h.responsable === n), pen = s.pendientes.filter((h) => h.responsable === n);
      const dias = cer.map((h) => (new Date(h.cierre.fecha) - new Date(h.fecha)) / D);
      return { n, puesto: PAT.resp(n).puesto, nuevas: s.nuevos.filter((h) => h.responsable === n).length, cerradas: cer.length, aTiempo: cer.length ? cer.filter(PAT.aTiempo).length / cer.length * 100 : null, activas: pen.length, vencidas: pen.filter((h) => h.compromiso < s.corte).length, dias: dias.length ? dias.reduce((a, b) => a + b, 0) / dias.length : null };
    }).sort((a, b) => b.vencidas - a.vencidas || b.activas - a.activas || b.cerradas - a.cerradas);

    // Equipos con más hallazgos en los 90 días previos al corte
    const desde = MP.iso(new Date(corteT - 90 * D));
    const eqM = new Map(); st.ordenes.filter((h) => h.fecha >= desde && h.fecha < s.corte && !['instalacion', 'extintores'].includes(h.equipo)).forEach((h) => { if (!eqM.has(h.equipo)) eqM.set(h.equipo, []); eqM.get(h.equipo).push(h); });
    const equipos = [...eqM.entries()].filter(([, l]) => l.length >= 2).map(([k, l]) => {
      const cats = new Map(); l.forEach((h) => cats.set(h.categoria, (cats.get(h.categoria) || 0) + 1));
      const top = [...cats.entries()].sort((a, b) => b[1] - a[1])[0];
      return { k, n: PAT.equipo(k).nombre, area: PAT.area(l[0].area).nombre, total: l.length, abiertas: l.filter((h) => PAT.activaEn(h, s.corte)).length, cat: PAT.cat(top[0]).nombre, catN: top[1], ultima: l.reduce((m, h) => (h.fecha > m ? h.fecha : m), '') };
    }).sort((a, b) => b.total - a.total).slice(0, 8);

    // Evidencia: lo más urgente que se encontró en el periodo
    const evidencia = [...s.nuevos].sort((a, b) => PAT.urgRank(a.urgencia) - PAT.urgRank(b.urgencia) || (a.fecha < b.fecha ? 1 : -1));
    const antesDespues = s.cerrados.filter((h) => h.cierre.fotos.length).sort((a, b) => PAT.urgRank(a.urgencia) - PAT.urgRank(b.urgencia));
    return { p, pa: paC, s, sa, hayAnt, lectura, pers, porArea, porCat, antig, resp, equipos, evidencia, antesDespues, vsTxt: p.enCurso ? `mismos días ${modo === 'semana' ? 'de la semana' : 'del mes'} anterior` : `${modo === 'semana' ? 'semana' : 'mes'} anterior` };
  };

  // ------------------------------------------------------------------
  // Gráficas (mismas en pantalla y en PDF)
  // ------------------------------------------------------------------
  // Etiqueta el total al final de cada barra (los PDF no tienen tooltip)
  const totales = {
    id: 'ptTotales',
    afterDatasetsDraw(chart, a, o) {
      if (!o || !o.on) return;
      const { ctx } = chart, hz = chart.options.indexAxis === 'y';
      const n = chart.data.labels.length;
      ctx.save(); ctx.font = `600 ${o.size || 11}px "Fira Code", monospace`; ctx.fillStyle = '#18222B';
      for (let i = 0; i < n; i++) {
        let tot = 0, end = null;
        chart.data.datasets.forEach((ds, k) => { if (ds.type === 'line' || chart.getDatasetMeta(k).hidden) return; const v = ds.data[i] || 0; tot += v; const el = chart.getDatasetMeta(k).data[i]; if (el && v) end = hz ? Math.max(end ?? -1, el.x) : Math.min(end ?? 1e9, el.y); });
        if (!tot || end == null) continue;
        const el = chart.getDatasetMeta(0).data[i];
        if (hz) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(String(tot), end + 6, el.y); } else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(String(tot), el.x, end - 4); }
      }
      ctx.restore();
    },
  };
  const base = (stat) => ({
    responsive: true, maintainAspectRatio: false, animation: stat ? false : undefined, devicePixelRatio: stat ? 2.5 : undefined,
    plugins: { ptTotales: { on: true, size: stat ? 12 : 11 }, tooltip: { enabled: !stat } },
  });
  const urgDatasets = (filas, stat, hz) => PAT.store.state.urgencias.map((u, k) => ({ label: u.nombre, data: filas.map((x) => x.v[k]), backgroundColor: u.color, borderColor: '#fff', borderWidth: hz ? { right: 2 } : { top: 2 }, borderSkipped: false, stack: 's', barPercentage: 0.78, categoryPercentage: 0.86 }));
  const tickPx = (stat) => (stat ? 12 : 12);

  PAT.cfg = {
    tendencia(d, stat, onClick) {
      return {
        type: 'bar',
        data: { labels: d.pers.map((x) => x.p.corto), datasets: [
          { label: 'Nuevos', data: d.pers.map((x) => x.nuevos), backgroundColor: PAT.COL.nuevos, borderRadius: 4, barPercentage: 0.82, categoryPercentage: 0.7 },
          { label: 'Cerrados', data: d.pers.map((x) => x.cerrados), backgroundColor: PAT.COL.cerrados, borderRadius: 4, barPercentage: 0.82, categoryPercentage: 0.7 },
          { type: 'line', label: 'Activas al cierre', data: d.pers.map((x) => x.activas), borderColor: PAT.COL.activas, backgroundColor: PAT.COL.activas, borderWidth: 2, pointRadius: 3.5, pointBackgroundColor: '#fff', pointBorderWidth: 2, cubicInterpolationMode: 'monotone' },
        ] },
        options: { ...base(stat), plugins: { ...base(stat).plugins, ptTotales: { on: false }, tooltip: { enabled: !stat, mode: 'index', intersect: false } },
          scales: { x: { grid: { display: false }, ticks: { font: { size: tickPx(stat) } } }, y: { beginAtZero: true, ticks: { precision: 0, font: { size: tickPx(stat) } }, title: { display: true, text: 'órdenes' } } },
          onClick: onClick ? (e, els) => { if (els[0]) onClick(d.pers[els[0].index].i); } : undefined },
      };
    },
    porGrupo(filas, stat, max = 10) {
      const l = filas.slice(0, max);
      return {
        type: 'bar', data: { labels: l.map((x) => x.n), datasets: urgDatasets(l, stat, true) },
        options: { ...base(stat), indexAxis: 'y', layout: { padding: { right: 26 } },
          plugins: { ...base(stat).plugins, tooltip: { enabled: !stat, mode: 'index', intersect: false, callbacks: { footer: (it) => `Total: ${it.reduce((a, b) => a + b.parsed.x, 0)}` } } },
          scales: { x: { stacked: true, beginAtZero: true, ticks: { precision: 0, font: { size: tickPx(stat) } }, grid: { color: 'rgba(24,34,43,.07)' } }, y: { stacked: true, grid: { display: false }, ticks: { font: { size: tickPx(stat) }, autoSkip: false } } } },
      };
    },
    antiguedad(d, stat) {
      return {
        type: 'bar', data: { labels: d.antig.map((x) => x.t), datasets: urgDatasets(d.antig, stat, false) },
        options: { ...base(stat), layout: { padding: { top: 18 } },
          plugins: { ...base(stat).plugins, tooltip: { enabled: !stat, mode: 'index', intersect: false } },
          scales: { x: { stacked: true, grid: { display: false }, ticks: { font: { size: tickPx(stat) } }, title: { display: true, text: 'días abierta' } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0, font: { size: tickPx(stat) } } } } },
      };
    },
  };
  if (window.Chart) Chart.register(totales);

  PAT.leyendaUrg = () => `<div class="leyenda">${PAT.store.state.urgencias.map((u) => `<span class="sw" style="--c:${u.color}"></span>${esc(u.nombre)}`).join(' ')}</div>`;
  PAT.leyendaTend = () => `<div class="leyenda"><span class="sw" style="--c:${PAT.COL.nuevos}"></span>Nuevos <span class="sw" style="--c:${PAT.COL.cerrados}"></span>Cerrados <span class="sw sw--line" style="--c:${PAT.COL.activas}"></span>Activas al cierre</div>`;

  // ------------------------------------------------------------------
  // Vista
  // ------------------------------------------------------------------
  MP.views['patio-reportes'] = {
    titulo: 'Reportes de supervisión',
    render(main) {
      const d = PAT.datos(R.modo, R.off);
      const { p, s, sa } = d;
      const delta = (v, va, malo) => { if (!d.hayAnt || va == null) return ''; if (!va && !v) return ''; if (v === va) return '<span class="delta">igual que el anterior</span>'; const sube = v > va; const mal = malo === 'sube' ? sube : !sube; return `<span class="delta ${mal ? 'delta--mal' : 'delta--bien'}">${MP.icon(sube ? 'trending-up' : 'trending-down')}${va ? `${f.n(Math.abs((v - va) / va * 100))} %` : `+${v}`} vs. ${d.vsTxt}</span>`; };
      const autos = PAT.semanasReporte(8);
      main.innerHTML = `
      <section class="rep">
        <div class="pag__head"><div><h1>Supervisión de patio</h1><p class="lead">Reporte ${R.modo === 'semana' ? 'semanal' : 'mensual'} de seguridad industrial y mantenimiento: lo que se encontró, lo que se corrigió y lo que sigue pendiente.</p></div>
          <button type="button" class="btn btn--primary btn--lg" id="btn-pdf">${MP.icon('file-down')}Generar PDF ${R.modo === 'semana' ? 'de la semana' : 'del mes'}</button></div>
        <div class="filtros" role="group" aria-label="Periodo del reporte">
          <div class="seg seg--sm" role="radiogroup" aria-label="Tipo de reporte">${[['semana', 'Semanal'], ['mes', 'Mensual']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${R.modo === k ? ' is-on' : ''}" aria-checked="${R.modo === k}" data-modo="${k}">${MP.icon(k === 'semana' ? 'calendar-range' : 'calendar')}${t}</button>`).join('')}</div>
          <div class="per"><button type="button" class="icon-btn" id="per-prev" aria-label="Periodo anterior">${MP.icon('chevron-left')}</button><strong class="per__t">${R.modo === 'semana' ? `Semana ${PAT.semanaNum(p.ini)} · ` : ''}${p.etiqueta}${p.enCurso ? ' <span class="chip chip--info">en curso</span>' : ''}</strong><button type="button" class="icon-btn" id="per-next" aria-label="Periodo siguiente"${R.off === 0 ? ' disabled' : ''}>${MP.icon('chevron-right')}</button></div>
        </div>

        <div class="cifras pt-cifras">
          <div class="cifra"><span class="cifra__t">Hallazgos nuevos</span><span class="cifra__v num">${s.nuevos.length}</span><span class="cifra__s">${s.criticas ? `<b class="v-danger">${s.criticas} crítico${s.criticas > 1 ? 's' : ''}</b> · ` : ''}${s.nuevos.filter((h) => h.tipo === 'seg').length} de seguridad, ${s.nuevos.filter((h) => h.tipo === 'mant').length} de mantenimiento</span>${delta(s.nuevos.length, sa.nuevos.length, 'sube')}</div>
          <div class="cifra"><span class="cifra__t">Órdenes cerradas</span><span class="cifra__v num">${s.cerrados.length}</span><span class="cifra__s">${s.diasProm != null ? `en ${f.n1(s.diasProm)} días en promedio` : 'ninguna en el periodo'}</span>${delta(s.cerrados.length, sa.cerrados.length, 'baja')}</div>
          <div class="cifra"><span class="cifra__t">Cerradas a tiempo</span><span class="cifra__v num ${s.pctATiempo != null && s.pctATiempo < 70 ? 'v-warn' : ''}">${s.pctATiempo != null ? f.n(s.pctATiempo) + ' <small>%</small>' : '—'}</span><span class="cifra__s">dentro de la fecha compromiso</span></div>
          <div class="cifra"><span class="cifra__t">Activas al cierre</span><span class="cifra__v num">${s.pendientes.length}</span><span class="cifra__s"><b class="${s.vencidas.length ? 'v-danger' : ''}">${s.vencidas.length} vencida${s.vencidas.length === 1 ? '' : 's'}</b> al ${f.dateS(new Date(new Date(s.corte).getTime() - 1))}</span></div>
          <a class="cifra cifra--link" href="#/patio-ordenes">${MP.icon('square-kanban')}<span><b>${PAT.activas().length}</b> órdenes activas hoy</span>${MP.icon('arrow-right')}</a>
        </div>

        <section class="sec"><div class="sec__head"><h2>Lo que está pasando</h2><p>Lectura automática: urgencias pendientes, plazos vencidos, equipos que se repiten y áreas que concentran hallazgos.</p></div>
          ${d.lectura.length ? `<ol class="hz">${d.lectura.slice(0, 6).map((h) => `<li class="hz__it n${h.nivel}"><span class="hz__ico">${MP.icon(h.icon)}</span><div class="hz__body"><strong>${esc(h.titulo)}</strong><p>${esc(h.texto)}</p></div>${h.ref ? `<button type="button" class="btn btn--ghost btn--sm" data-orden="${esc(h.ref)}">Ver ${esc(h.ref)}</button>` : ''}</li>`).join('')}</ol>` : `<p class="ok-line">${MP.icon('circle-check')}Sin pendientes graves en este periodo.</p>`}</section>

        <section class="sec"><div class="sec__head"><h2>Tendencia</h2><p>Hallazgos nuevos contra órdenes cerradas en ${R.modo === 'semana' ? 'las últimas 12 semanas' : 'los últimos 12 meses'}, y cuántas quedaron activas al cierre de cada una. Si la línea sube, se está encontrando más de lo que se corrige. Toca una barra para ver ese periodo.</p></div>
          <figure class="graf graf--tall"><figcaption>Órdenes por ${R.modo === 'semana' ? 'semana' : 'mes'}</figcaption><div class="graf__c"><canvas id="cv-tend" role="img" aria-label="Nuevos, cerrados y activas por periodo"></canvas></div>${PAT.leyendaTend()}</figure></section>

        <div class="dos sec">
          <figure class="graf"><figcaption>Hallazgos nuevos por área</figcaption><div class="graf__c graf__c--auto" style="height:${Math.max(160, Math.min(10, d.porArea.length) * 34 + 50)}px"><canvas id="cv-area" role="img" aria-label="Hallazgos por área y urgencia"></canvas></div>${PAT.leyendaUrg()}</figure>
          <figure class="graf"><figcaption>Por tipo de hallazgo</figcaption><div class="graf__c graf__c--auto" style="height:${Math.max(160, Math.min(10, d.porCat.length) * 34 + 50)}px"><canvas id="cv-cat" role="img" aria-label="Hallazgos por tipo y urgencia"></canvas></div>${PAT.leyendaUrg()}</figure>
        </div>

        <div class="dos sec">
          <figure class="graf"><figcaption>¿Cuánto llevan abiertas las órdenes activas?</figcaption><div class="graf__c"><canvas id="cv-ant" role="img" aria-label="Antigüedad de las órdenes activas"></canvas></div>${PAT.leyendaUrg()}</figure>
          <section><div class="sec__head"><h2 class="h3">Equipos que más se repiten</h2><p>Hallazgos en los 90 días previos. Si un equipo aparece seguido, corregir no basta: hay que atacar la causa.</p></div>
            ${d.equipos.length ? `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla"><thead><tr><th scope="col">Equipo</th><th scope="col" class="r">Hallazgos</th><th scope="col">Lo más común</th><th scope="col" class="r">Activas</th></tr></thead>
            <tbody>${d.equipos.map((e) => `<tr><th scope="row">${esc(e.n)}<small class="muted pt-blk">${esc(e.area)} · último ${f.dateS(e.ultima)}</small></th><td class="r num"><span class="lbar"><i style="--p:${e.total / d.equipos[0].total * 100}%;--c:${e.total >= 4 ? MP.COL.danger : MP.COL.steel}"></i><b>${e.total}</b></span></td><td class="small">${esc(e.cat)} (${e.catN})</td><td class="r num">${e.abiertas || '<span class="muted">0</span>'}</td></tr>`).join('')}</tbody></table></div>` : `<p class="ok-line">${MP.icon('circle-check')}Ningún equipo repite hallazgos.</p>`}
          </section>
        </div>

        <section class="sec"><div class="sec__head"><h2>Por responsable</h2><p>Órdenes asignadas en el periodo, cerradas, cerradas a tiempo y lo que tiene pendiente al cierre.</p></div>
          <div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--rep"><thead><tr><th scope="col">Responsable</th><th scope="col" class="r">Nuevas</th><th scope="col" class="r">Cerradas</th><th scope="col" class="r">A tiempo</th><th scope="col" class="r">Días para cerrar</th><th scope="col" class="r">Activas</th><th scope="col" class="r">Vencidas</th></tr></thead>
          <tbody>${d.resp.map((r) => `<tr><th scope="row"><span class="ent">${MP.avatar(r.n, 'avatar--sm')}<span>${esc(r.n)}<small class="muted pt-blk">${esc(r.puesto || '')}</small></span></span></th><td class="r num">${r.nuevas}</td><td class="r num">${r.cerradas}</td><td class="r num">${r.aTiempo != null ? `<span class="${r.aTiempo < 70 ? 'v-warn' : ''}">${f.n(r.aTiempo)} %</span>` : '<span class="muted">—</span>'}</td><td class="r num">${r.dias != null ? f.n1(r.dias) : '<span class="muted">—</span>'}</td><td class="r num">${r.activas}</td><td class="r num">${r.vencidas ? `<b class="v-danger">${r.vencidas}</b>` : '<span class="muted">0</span>'}</td></tr>`).join('')}</tbody></table></div></section>

        <section class="sec"><div class="sec__head sec__head--row"><div><h2>Evidencia del periodo</h2><p>Hallazgos del periodo, primero los más urgentes. Toca uno para ver su orden.</p></div></div>
          ${PAT.tarjetas(d.evidencia.slice(0, 8))}</section>

        <section class="sec pt-auto" id="auto"><div class="sec__head sec__head--row"><div><h2>Reporte semanal automático</h2><p>Cada ${PAT.DIAS[PAT.store.state.ajustes.reporteDia]} a las ${esc(PAT.store.state.ajustes.reporteHora)} se prepara el PDF de la semana anterior. Descárgalo con un clic.</p></div><a class="link" href="#/patio-catalogos?t=reporte">${MP.icon('settings-2')}Cambiar día y hora</a></div>
          <ul class="pt-semanas">${autos.map((w, i) => `<li class="pt-sem${i === 0 ? ' pt-sem--ult' : ''}">
            <span class="pt-sem__ico">${MP.icon('file-text')}</span>
            <span class="pt-sem__t"><b>Semana ${w.num}</b><small>${esc(w.p.etiqueta.replace('Semana del ', ''))}</small></span>
            <span class="pt-sem__n"><b class="num">${w.r.nuevos.length}</b> nuevos · <b class="num">${w.r.cerrados.length}</b> cerrados · <b class="num ${w.r.vencidas.length ? 'v-danger' : ''}">${w.r.vencidas.length}</b> vencidas</span>
            <span class="pt-sem__e">${w.listo ? `${MP.icon('circle-check')}Listo ${esc(w.listoTxt)}` : `${MP.icon('clock')}Se prepara ${esc(w.listoTxt)}`}</span>
            <button type="button" class="btn ${i === 0 ? 'btn--primary' : 'btn--ghost'} btn--sm" data-pdf-sem="${w.off}"${w.listo ? '' : ' disabled'}>${MP.icon('file-down')}Descargar PDF</button></li>`).join('')}</ul>
        </section>
      </section>`;
      MP.icons(main); PAT.pintarFotos(main);
      main.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { R.modo = b.dataset.modo; R.off = 0; MP.refresh(); }));
      main.querySelector('#per-prev').addEventListener('click', () => { R.off++; MP.refresh(); });
      main.querySelector('#per-next').addEventListener('click', () => { if (R.off > 0) { R.off--; MP.refresh(); } });
      main.querySelector('#btn-pdf').addEventListener('click', (e) => PAT.pdfReporte(R.modo, R.off, e.currentTarget));
      main.querySelectorAll('[data-pdf-sem]').forEach((b) => b.addEventListener('click', () => PAT.pdfReporte('semana', +b.dataset.pdfSem, b)));
      MP.chart(main.querySelector('#cv-tend'), PAT.cfg.tendencia(d, false, (i) => { R.off = i; MP.refresh(); }));
      MP.chart(main.querySelector('#cv-area'), PAT.cfg.porGrupo(d.porArea, false));
      MP.chart(main.querySelector('#cv-cat'), PAT.cfg.porGrupo(d.porCat, false));
      MP.chart(main.querySelector('#cv-ant'), PAT.cfg.antiguedad(d, false));
    },
  };

  // ------------------------------------------------------------------
  // Programa del reporte semanal
  // ------------------------------------------------------------------
  PAT.DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  // Momento en que queda listo el reporte de la semana que empieza en `ini`
  PAT.momentoReporte = function (ini) {
    const aj = PAT.store.state.ajustes;
    const fin = new Date(new Date(ini).getTime() + 7 * D); // lunes siguiente
    const d = new Date(fin); d.setDate(d.getDate() + ((aj.reporteDia - 1 + 7) % 7));
    const [hh, mm] = String(aj.reporteHora || '07:00').split(':').map(Number); d.setHours(hh || 0, mm || 0, 0, 0);
    return d;
  };
  PAT.semanasReporte = function (n) {
    const out = [];
    for (let off = 1; off <= n; off++) {
      const p = PAT.periodo('semana', off), cuando = PAT.momentoReporte(p.ini);
      const listo = cuando <= MP.TODAY;
      out.push({ off, p, num: PAT.semanaNum(p.ini), r: PAT.resumen(p), listo, listoTxt: `${PAT.DIAS[cuando.getDay()].slice(0, 3)} ${cuando.getDate()} ${MP.MES[cuando.getMonth()]} ${String(cuando.getHours()).padStart(2, '0')}:${String(cuando.getMinutes()).padStart(2, '0')}` });
    }
    // Si el de la semana pasada aún no está listo, la semana en curso no cuenta; se muestra la anterior primero
    return out;
  };
  // Al abrir el módulo: si ya pasó la hora y no se ha avisado, avisa que el reporte está listo
  PAT.revisarProgramado = function () {
    const st = PAT.store.state; if (!st.ajustes.reporteAuto) return;
    const w = PAT.semanasReporte(1)[0];
    if (!w.listo || st.reportes.some((x) => x.ini === w.p.ini)) return;
    st.reportes.push({ ini: w.p.ini, generado: MP.iso(PAT.momentoReporte(w.p.ini)), avisado: MP.iso(new Date()) });
    PAT.store.save(st.editado);
    setTimeout(() => {
      MP.toast(`Reporte de la semana ${w.num} listo`, `${w.r.nuevos.length} hallazgos nuevos, ${w.r.cerrados.length} cerrados. Descárgalo en Reportes.`, 'info');
    }, 600);
  };
})();
