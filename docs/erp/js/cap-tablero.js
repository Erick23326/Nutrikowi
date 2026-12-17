/* ERP · Capacitación: tablero (cumplimiento, quién necesita qué, próximas sesiones y vencimientos). */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  const EST4 = ['vigente', 'porvencer', 'vencido', 'pendiente'];

  // Datos agrupados para gráficas (los usa también el PDF)
  CAP.datosTablero = function () {
    const m = CAP.matriz();
    const n = CAP.cuenta(m);
    const porGrupo = CAP.store.state.listas.grupos.map((g) => { const l = m.filter((x) => x.t.grupo === g.id); return { k: g.nombre, id: g.id, n: CAP.cuenta(l), personas: new Set(l.map((x) => x.t.id)).size }; }).filter((x) => x.n.total);
    const porCurso = CAP.cursosActivos().map((c) => { const l = m.filter((x) => x.c.id === c.id); return { k: c.nombre, id: c.id, c, n: CAP.cuenta(l) }; }).filter((x) => x.n.total);
    const hoy = CAP.hoy();
    const año = hoy.slice(0, 4);
    const regsAño = CAP.store.state.registros.filter((r) => r.fecha.slice(0, 4) === año);
    // Personas con más pendientes
    const gente = CAP.activos().map((t) => { const r = CAP.resumenTrab(t); return { t, n: r.n, sig: CAP.siguiente(t) }; })
      .filter((x) => x.sig.length).sort((a, b) => b.n.vencido - a.n.vencido || b.n.pendiente - a.n.pendiente || a.n.cumple - b.n.cumple);
    return { m, n, porGrupo, porCurso, gente, hist: CAP.historico(12), horasAño: regsAño.reduce((a, r) => a + (r.horas || 0), 0), dc3Año: regsAño.filter((r) => r.folio).length, regsAño: regsAño.length, año };
  };

  // Configuración de gráficas (estática para el PDF)
  CAP.cfg = {
    estados(filas, pct, estatico) {
      return {
        type: 'bar',
        data: { labels: filas.map((x) => x.k), datasets: EST4.map((k) => ({ label: CAP.EST[k].nombre, data: filas.map((x) => (pct ? (x.n[k] / (x.n.total || 1)) * 100 : x.n[k])), backgroundColor: CAP.EST[k].color, borderColor: '#fff', borderWidth: { right: 2 }, borderSkipped: false, barThickness: 18, _n: filas.map((x) => x.n[k]) })) },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: estatico ? false : undefined, devicePixelRatio: estatico ? 2.5 : undefined,
          layout: { padding: { right: pct ? 44 : 30 } },
          scales: { x: { stacked: true, max: pct ? 100 : undefined, grid: { color: MP.COL.grid }, border: { display: false }, ticks: { callback: (v) => (pct ? v + ' %' : v) } }, y: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: MP.COL.ink2, font: { size: 12 }, callback(v) { const s = this.getLabelForValue(v); return s.length > 30 ? s.slice(0, 29) + '…' : s; } } } },
          plugins: {
            tooltip: { enabled: !estatico, callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.dataset._n[ctx.dataIndex]} (${f.n((ctx.dataset._n[ctx.dataIndex] / (filas[ctx.dataIndex].n.total || 1)) * 100)} %)` } },
            kpTotal: { on: true, pct, filas },
          },
        },
      };
    },
    cumplimiento(hist, estatico) {
      return {
        type: 'line',
        data: { labels: hist.map((h) => h.etiqueta), datasets: [{ label: 'Al día', data: hist.map((h) => +h.pct.toFixed(1)), borderColor: '#EE7814', backgroundColor: 'rgba(238,120,20,.10)', fill: true, borderWidth: 2.5, pointRadius: 3, pointBackgroundColor: '#EE7814', cubicInterpolationMode: 'monotone' }] },
        options: { responsive: true, maintainAspectRatio: false, animation: estatico ? false : undefined, devicePixelRatio: estatico ? 2.5 : undefined,
          scales: { y: { min: Math.max(0, Math.floor(Math.min(...hist.map((h) => h.pct)) / 10) * 10 - 10), max: 100, ticks: { callback: (v) => v + ' %' }, grid: { color: MP.COL.grid }, border: { display: false } }, x: { grid: { display: false } } },
          plugins: { tooltip: { enabled: !estatico, callbacks: { label: (c) => ` ${f.n1(c.parsed.y)} % al día` } } } },
      };
    },
    horas(hist, estatico) {
      return {
        type: 'bar',
        data: { labels: hist.map((h) => h.etiqueta), datasets: [{ label: 'Horas-hombre', data: hist.map((h) => h.horas), backgroundColor: '#2F6DA5', borderRadius: 3, maxBarThickness: 26 }] },
        options: { responsive: true, maintainAspectRatio: false, animation: estatico ? false : undefined, devicePixelRatio: estatico ? 2.5 : undefined,
          scales: { y: { beginAtZero: true, grid: { color: MP.COL.grid }, border: { display: false } }, x: { grid: { display: false } } },
          plugins: { tooltip: { enabled: !estatico, callbacks: { label: (c) => ` ${f.n(c.parsed.y)} horas-hombre` } } } },
      };
    },
  };
  // Total o % al día al final de cada barra
  if (window.Chart) Chart.register({
    id: 'kpTotal',
    afterDatasetsDraw(chart, a, o) {
      if (!o || !o.on) return;
      const { ctx } = chart; const meta = chart.getDatasetMeta(chart.data.datasets.length - 1);
      ctx.save(); ctx.font = '600 12px "Fira Sans", sans-serif'; ctx.fillStyle = MP.COL.ink2; ctx.textBaseline = 'middle';
      meta.data.forEach((bar, i) => { const x = o.filas[i]; const t = o.pct ? `${f.n(x.n.cumple)} %` : String(x.n.total); ctx.fillText(t, bar.x + 6, bar.y); });
      ctx.restore();
    },
  });

  MP.views.cap = {
    titulo: 'Tablero',
    render(main) {
      const d = CAP.datosTablero();
      const { n } = d;
      const prox = CAP.proximas();
      const por = CAP.porCerrar();
      const futuras = prox.filter((s) => s.fecha >= CAP.hoy());
      const prox30 = futuras.filter((s) => s.fecha <= CAP.masDias(CAP.hoy(), 30));
      const venc = CAP.vencimientos(CAP.hoy(), CAP.masDias(CAP.hoy(), 60));
      const nec = CAP.necesidades();
      const personasVenc = new Set(d.m.filter((x) => x.e.id === 'vencido').map((x) => x.t.id)).size;
      const personasPend = new Set(d.m.filter((x) => x.e.id === 'pendiente').map((x) => x.t.id)).size;
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>Capacitación</h1><p class="lead">Quién ya tomó cada curso, qué le falta y qué sigue. El sistema calcula el estado de cada trabajador según su puesto y la vigencia de cada curso.</p></div>
          <div class="kp-acc"><button type="button" class="btn btn--ghost" id="kp-pdf">${MP.icon('file-down')}Reporte PDF</button><a class="btn btn--primary" href="#/cap-registro">${MP.icon('clipboard-plus')}Registrar capacitación</a></div></div>

        <div class="kp-hero">
          <div class="kp-hero__c kp-c--${CAP.cumpleCls(n.cumple)}">
            <span class="kp-hero__k">Personal al día</span>
            <b class="num">${f.n(n.cumple)}<i>%</i></b>
            <span class="kp-hero__s">${n.vigente + n.porvencer} de ${n.total} cursos requeridos vigentes · ${CAP.activos().length} trabajadores activos</span>
            ${CAP.barra(n, true)}
            ${CAP.leyenda()}
          </div>
          <div class="pt-kpis kp-kpis">
            <a class="pt-kpi pt-kpi--danger" href="#/cap-personal?e=vencido"><span class="pt-kpi__t">${MP.icon('calendar-x-2')}Vencidos</span><b class="num">${n.vencido}</b><span>${personasVenc} persona${personasVenc === 1 ? '' : 's'}</span></a>
            <a class="pt-kpi kp-kpi--pend" href="#/cap-personal?e=pendiente"><span class="pt-kpi__t">${MP.icon('circle-dashed')}Nunca tomados</span><b class="num">${n.pendiente}</b><span>${personasPend} persona${personasPend === 1 ? '' : 's'}</span></a>
            <a class="pt-kpi pt-kpi--warn" href="#/cap-calendario"><span class="pt-kpi__t">${MP.icon('calendar-clock')}Vencen en ${CAP.store.state.ajustes.avisoDias} días</span><b class="num">${n.porvencer}</b><span>${venc.length} en los próximos 60 días</span></a>
            <a class="pt-kpi kp-kpi--prog" href="#/cap-programa"><span class="pt-kpi__t">${MP.icon('calendar-plus')}Sesiones próximas</span><b class="num">${prox30.length}</b><span>${prox30.reduce((a, s) => a + s.participantes.length, 0)} convocados en 30 días</span></a>
            <div class="pt-kpi"><span class="pt-kpi__t">${MP.icon('award')}En ${d.año}</span><b class="num">${f.n(d.horasAño)}</b><span>horas-hombre · ${d.dc3Año} DC-3 emitidas</span></div>
          </div>
        </div>

        ${por.length ? `<div class="kp-aviso">${MP.icon('clipboard-check')}<span><b>${por.length === 1 ? 'Hay 1 sesión' : `Hay ${por.length} sesiones`} sin pasar lista.</b> ${por.map((s) => `${esc(CAP.curso(s.curso).nombre)} (${f.dateS(s.fecha)})`).join(', ')}. Hasta que registres la asistencia, esas personas no cuentan como capacitadas.</span><button type="button" class="btn btn--sm btn--primary" data-ses="${esc(por[0].id)}">Pasar lista</button></div>` : ''}

        <div class="dos kp-dos">
          <div class="sec kp-sec">
            <div class="sec__head sec__head--row"><div><h2>Atender primero</h2><p>Personas con cursos vencidos o que nunca han tomado. Toca para ver su kardex.</p></div><a class="link" href="#/cap-personal?e=atencion">Ver todos (${d.gente.length})</a></div>
            <ul class="kp-gente">${d.gente.slice(0, 7).map(({ t, n: nn, sig }) => `<li data-trab="${esc(t.id)}" tabindex="0">
              ${MP.avatar(t.nombre, 'avatar--sm')}<span class="kp-gente__n"><b>${esc(t.nombre)}</b><small>${esc(CAP.puesto(t.puesto).nombre)}</small></span>
              <span class="kp-gente__s"><small>Sigue</small>${CAP.icoCurso(sig[0].c)}<span>${esc(sig[0].c.nombre)}</span></span>
              ${CAP.chip(sig[0].e)}
              <span class="kp-gente__c">${nn.vencido ? `<b class="v-d">${nn.vencido}</b> venc.` : ''}${nn.vencido && nn.pendiente ? ' · ' : ''}${nn.pendiente ? `<b>${nn.pendiente}</b> pend.` : ''}</span></li>`).join('')}</ul>
          </div>
          <div class="sec kp-sec">
            <div class="sec__head sec__head--row"><div><h2>Próximas sesiones</h2><p>Lo que ya está en el calendario.</p></div><a class="link" href="#/cap-calendario">Calendario</a></div>
            ${futuras.length ? `<ul class="kp-prox">${futuras.slice(0, 5).map((s) => { const c = CAP.curso(s.curso); return `<li data-ses="${esc(s.id)}" tabindex="0">${CAP.fechaBloque(s.fecha)}<span><b>${esc(c.nombre)}</b><small>${esc(s.hora)} · ${esc(s.lugar)} · ${esc(s.instructor)}</small></span><span class="kp-prox__n">${MP.icon('users')}${s.participantes.length}</span>${CAP.chipSes(s)}</li>`; }).join('')}</ul>` : MP.empty('calendar', 'Sin sesiones programadas', 'Programa una desde “Programa”.')}
            ${nec.length ? `<a class="kp-nec" href="#/cap-programa">${MP.icon('list-todo')}<span><b>${nec.reduce((a, x) => a + x.sin.length, 0)} necesidades sin programar</b> en ${nec.length} curso${nec.length === 1 ? '' : 's'}: ${nec.slice(0, 3).map((x) => esc(x.c.nombre)).join(', ')}${nec.length > 3 ? '…' : ''}</span>${MP.icon('chevron-right')}</a>` : ''}
          </div>
        </div>

        <div class="sec">
          <div class="sec__head"><h2>¿Qué tan al día está cada área?</h2><p>Cursos requeridos de cada grupo, por estado. El número al final es el porcentaje al día.</p></div>
          <figure class="graf"><div class="graf__c" style="height:${d.porGrupo.length * 34 + 50}px"><canvas id="g-grupo" aria-label="Estado de la capacitación por grupo"></canvas></div>${CAP.leyenda()}</figure>
        </div>
        <div class="sec">
          <div class="sec__head"><h2>¿Qué curso hace más falta?</h2><p>Personas a las que les corresponde cada curso. El número al final es el total; lo rojo y gris es lo que hay que programar.</p></div>
          <figure class="graf"><div class="graf__c" style="height:${d.porCurso.length * 30 + 50}px"><canvas id="g-curso" aria-label="Estado por curso"></canvas></div>${CAP.leyenda()}</figure>
        </div>

        <div class="dos">
          <figure class="graf"><figcaption>Personal al día, fin de cada mes</figcaption><div class="graf__c" style="height:230px"><canvas id="g-hist" aria-label="Porcentaje al día por mes"></canvas></div></figure>
          <figure class="graf"><figcaption>Horas-hombre de capacitación por mes</figcaption><div class="graf__c" style="height:230px"><canvas id="g-horas" aria-label="Horas-hombre por mes"></canvas></div></figure>
        </div>

        <div class="sec">
          <div class="sec__head sec__head--row"><div><h2>Vencimientos de los próximos 60 días</h2><p>Si ya están en una sesión programada, aparece en azul.</p></div></div>
          ${venc.length ? `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla kp-tabla"><thead><tr><th scope="col">Vence</th><th scope="col">Trabajador</th><th scope="col">Curso</th><th scope="col">Situación</th></tr></thead>
          <tbody>${venc.slice(0, 14).map((v) => `<tr data-trab="${esc(v.t.id)}" tabindex="0"><td class="mono">${f.date(v.r.vence)}<small class="kp-sub">en ${CAP.diasTxt(CAP.diasEntre(CAP.hoy(), v.r.vence))}</small></td><td><span class="ent">${MP.avatar(v.t.nombre, 'avatar--sm')}<span>${esc(v.t.nombre)}<small>${esc(CAP.puesto(v.t.puesto).nombre)}</small></span></span></td><td><span class="ent">${CAP.icoCurso(v.c)}${esc(v.c.nombre)}</span></td><td>${v.prog ? `<span class="kp-st kp-st--prog">${MP.icon(CAP.PROG.icon)}Programado ${f.dateS(v.prog.fecha)}</span>` : `<span class="kp-st kp-st--porvencer">${MP.icon('calendar-clock')}Sin programar</span>`}</td></tr>`).join('')}</tbody></table></div>${venc.length > 14 ? `<p class="muted small">Y ${venc.length - 14} más en el calendario.</p>` : ''}` : MP.empty('calendar-check-2', 'Nada vence pronto', 'No hay cursos que venzan en los próximos 60 días.')}
        </div>
      </section>`;
      MP.icons(main);
      MP.chart(main.querySelector('#g-grupo'), CAP.cfg.estados(d.porGrupo, true));
      MP.chart(main.querySelector('#g-curso'), CAP.cfg.estados(d.porCurso, false));
      MP.chart(main.querySelector('#g-hist'), CAP.cfg.cumplimiento(d.hist));
      MP.chart(main.querySelector('#g-horas'), CAP.cfg.horas(d.hist));
      main.querySelector('#kp-pdf').addEventListener('click', (e) => CAP.pdfReporte(e.currentTarget));
      main.querySelectorAll('.kp-gente li, .kp-prox li').forEach((li) => li.addEventListener('keydown', (e) => { if (e.key === 'Enter') li.click(); }));
    },
  };
})();
