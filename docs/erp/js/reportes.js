/* Reportes interactivos: resumen, hallazgos, reincidencia, tendencia, matriz, distribución y causas. */
(function () {
  const MP = window.MP, f = MP.f, esc = MP.esc, C = () => MP.COL;
  const R = { periodo: '90', producto: '', procedencia: '', dim: 'chofer', orden: 'perdida$', dir: -1 };
  const D = 86400000;

  function filtrar(desde, hasta) {
    return MP.store.state.recepciones.filter((x) => {
      const t = new Date(x.descarga).getTime();
      return t >= desde && t < hasta && (!R.producto || x.producto === R.producto) && (!R.procedencia || x.procedencia === R.procedencia);
    });
  }
  function rango() {
    const fin = MP.TODAY.getTime() + D;
    if (R.periodo === 'todo') return { desde: 0, hasta: fin, prev: null };
    const dias = +R.periodo;
    // Sólo se compara contra el periodo anterior si hay datos que lo cubran completo
    const primera = MP.store.state.recepciones.reduce((m, x) => Math.min(m, new Date(x.descarga).getTime()), Infinity);
    const prev = [fin - 2 * dias * D, fin - dias * D];
    return { desde: fin - dias * D, hasta: fin, prev: primera <= prev[0] + 3 * D ? prev : null };
  }

  MP.views.reportes = {
    titulo: 'Reportes',
    render(main) {
      const rg = rango();
      const lista = filtrar(rg.desde, rg.hasta);
      const prev = rg.prev ? filtrar(rg.prev[0], rg.prev[1]) : null;
      const s = MP.resumen(lista), sp = prev && prev.length ? MP.resumen(prev) : null;
      const hall = MP.hallazgos(lista);
      const pend = MP.store.state.recepciones.filter((x) => x.estado === 'pendiente').length;

      main.innerHTML = `
      <section class="rep">
        <div class="pag__head">
          <div><h1>¿Dónde se está perdiendo materia prima?</h1>
          <p class="lead">${s.n} recepciones · ${f.n(s.env)} t enviadas · ${R.periodo === 'todo' ? 'todo el historial' : `últimos ${R.periodo} días`}${R.producto ? ` · ${esc(MP.prod(R.producto).nombre)}` : ''}${R.procedencia ? ` · ${esc(MP.proc(R.procedencia).nombre)}` : ''}</p></div>
        </div>

        <div class="filtros" role="group" aria-label="Filtros del reporte">
          <div class="seg seg--sm" role="radiogroup" aria-label="Periodo">
            ${[['30', '30 días'], ['90', '90 días'], ['todo', 'Todo']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${R.periodo === k ? ' is-on' : ''}" aria-checked="${R.periodo === k}" data-per="${k}">${t}</button>`).join('')}
          </div>
          <label class="sel">${MP.icon('wheat')}<select id="fp" aria-label="Producto"><option value="">Todos los productos</option>${MP.PRODUCTOS.map((p) => `<option value="${p.id}"${R.producto === p.id ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
          <label class="sel">${MP.icon('warehouse')}<select id="fo" aria-label="Procedencia"><option value="">Todas las procedencias</option>${MP.PROCEDENCIAS.map((p) => `<option value="${p.id}"${R.procedencia === p.id ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
          ${R.producto || R.procedencia ? `<button class="link" id="fx">${MP.icon('x')}Quitar filtros</button>` : ''}
        </div>

        ${!lista.length ? MP.empty('search-x', 'Sin recepciones', 'No hay recepciones con estos filtros. Prueba con otro periodo o quita filtros.') : `
        <div class="cifras">
          ${cifra('Valor del faltante', f.money(s.perdida$), `${f.t2(s.faltante)} que no llegaron`, sp && delta(s.perdida$, sp.perdida$, true), 'v-danger')}
          ${cifra('Castigo cobrable', f.money(s.castigo$), `${f.t2(s.castigoT)} por encima de la tolerancia`, sp && delta(s.castigo$, sp.castigo$, true))}
          ${cifra('Merma ponderada', f.pct(s.merma), `${f.kgAbs(-s.dif * 1000)} netos de diferencia`, sp && deltaPts(s.merma, sp.merma))}
          ${cifra('Fuera de tolerancia', `${s.fuera} <small>de ${s.n}</small>`, `${f.pctAbs(s.pctFuera)} de las recepciones · ${s.sobrantes} con sobrante`, sp && delta(s.pctFuera, sp.pctFuera, true, true))}
          <a class="cifra cifra--link" href="#/revision">${MP.icon('clipboard-check')}<span><b>${pend}</b> pendientes de revisión</span>${MP.icon('arrow-right')}</a>
        </div>

        <section class="sec">
          <div class="sec__head"><h2>Lo que está pasando</h2><p>El sistema cruza chofer, unidad, procedencia y tiempos para separar la merma normal de los patrones que cuestan dinero.</p></div>
          ${hall.length ? `<ol class="hz">${hall.slice(0, 7).map((h, i) => `
            <li class="hz__it n${h.nivel}">
              <span class="hz__ico">${MP.icon(h.icon)}</span>
              <div class="hz__body"><strong>${esc(h.titulo)}</strong><p>${esc(h.texto)}</p></div>
              ${h.id && ['chofer', 'placas', 'procedencia', 'guardia'].includes(h.tipo) ? `<button class="btn btn--ghost btn--sm" data-ficha="${h.tipo}" data-k="${esc(h.id)}">Ver ficha${MP.icon('arrow-right')}</button>` : h.tipo === 'recepcion' ? `<a class="btn btn--ghost btn--sm" href="#/revision?id=${esc(h.id)}">Abrir${MP.icon('arrow-right')}</a>` : ''}
            </li>`).join('')}</ol>` : `<p class="ok-line">${MP.icon('circle-check')}No se detectaron patrones en este periodo: las diferencias están dentro de lo normal.</p>`}
        </section>

        <section class="sec">
          <div class="sec__head sec__head--row">
            <div><h2>Reincidencia por ${esc(MP.DIMS[R.dim].t.toLowerCase())}</h2><p>Quién o qué concentra el faltante. Toca una fila para ver su ficha completa.</p></div>
            <div class="seg seg--sm" role="tablist" aria-label="Agrupar por">
              ${Object.entries(MP.DIMS).map(([k, d]) => `<button type="button" role="tab" class="seg__b${R.dim === k ? ' is-on' : ''}" aria-selected="${R.dim === k}" data-dim="${k}">${MP.icon(d.icon)}${d.t}</button>`).join('')}
            </div>
          </div>
          <div class="rein">
            <figure class="graf graf--tall"><figcaption>Valor del faltante, mayores 10</figcaption><div class="graf__c"><canvas id="cv-rank"></canvas></div>
              <div class="leyenda">${MP.chip('danger', 'Reincidente', 'repeat')}<span class="muted small">${MP.store.state.ajustes.reincidenciaEventos} o más faltantes y al menos 40 % de sus viajes</span></div></figure>
            <div class="tabla-wrap">${tabla(lista)}</div>
          </div>
        </section>

        <section class="sec">
          <div class="sec__head"><h2>Cómo va semana a semana</h2><p>Si la pérdida sube, algo cambió: una ruta, una báscula o un chofer.</p></div>
          <div class="dos">
            <figure class="graf"><figcaption>Valor del faltante por semana</figcaption><div class="graf__c"><canvas id="cv-sem"></canvas></div></figure>
            <figure class="graf"><figcaption>Recepciones fuera de tolerancia por semana</figcaption><div class="graf__c"><canvas id="cv-semp"></canvas></div></figure>
          </div>
        </section>

        <section class="sec">
          <div class="sec__head"><h2>Chofer × procedencia</h2><p>Merma promedio de cada chofer en cada origen. Una fila oscura es un chofer; una columna oscura es una bodega o proveedor.</p></div>
          ${matriz(lista)}
        </section>

        <section class="sec">
          <div class="dos">
            <figure class="graf"><figcaption>Cómo se reparten las diferencias</figcaption><div class="graf__c"><canvas id="cv-dist"></canvas></div>
              <div class="leyenda"><span class="sw" style="--c:#8DBA9F"></span>Dentro de tolerancia <span class="sw" style="--c:${C().warn}"></span>Faltante <span class="sw" style="--c:${C().danger}"></span>Faltante grave <span class="sw" style="--c:${C().steel}"></span>Sobrante</div></figure>
            <figure class="graf"><figcaption>Horas de espera contra diferencia</figcaption><div class="graf__c"><canvas id="cv-esp"></canvas></div>
              <div class="leyenda"><span class="muted small">Cada punto es una recepción. La franja verde es la tolerancia.</span></div></figure>
          </div>
        </section>

        <section class="sec">
          <div class="sec__head"><h2>Causas según los dictámenes</h2><p>Lo que concluyó el Jefe de Seguridad Industrial en las recepciones fuera de tolerancia ya revisadas.</p></div>
          ${causas(lista)}
        </section>`}
      </section>`;
      MP.icons(main);
      if (lista.length) graficas(main, lista);

      main.querySelectorAll('[data-per]').forEach((b) => b.addEventListener('click', () => { R.periodo = b.dataset.per; MP.refresh(); }));
      main.querySelectorAll('[data-dim]').forEach((b) => b.addEventListener('click', () => { R.dim = b.dataset.dim; MP.refresh(); }));
      const fp = main.querySelector('#fp'), fo = main.querySelector('#fo'), fx = main.querySelector('#fx');
      fp.addEventListener('change', () => { R.producto = fp.value; MP.refresh(); });
      fo.addEventListener('change', () => { R.procedencia = fo.value; MP.refresh(); });
      if (fx) fx.addEventListener('click', () => { R.producto = ''; R.procedencia = ''; MP.refresh(); });
      main.querySelectorAll('[data-ficha]').forEach((b) => b.addEventListener('click', () => MP.ficha(b.dataset.ficha, b.dataset.k)));
      main.querySelectorAll('[data-ord]').forEach((b) => b.addEventListener('click', () => { if (R.orden === b.dataset.ord) R.dir *= -1; else { R.orden = b.dataset.ord; R.dir = -1; } MP.refresh(); }));
      main.querySelectorAll('tr[data-k]').forEach((tr) => {
        const go = () => MP.ficha(R.dim, tr.dataset.k);
        tr.addEventListener('click', go);
        tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
    },
  };

  function cifra(t, v, sub, d, cls = '') {
    return `<div class="cifra"><span class="cifra__t">${t}</span><b class="cifra__v num ${cls}">${v}</b><span class="cifra__s">${sub}</span>${d || ''}</div>`;
  }
  // Variación contra el periodo anterior. "malo" = subir es malo.
  function delta(a, b, malo, pts) {
    if (!b) return '';
    const v = pts ? a - b : ((a - b) / Math.abs(b)) * 100;
    if (Math.abs(v) < 0.5) return `<span class="delta">Igual que el periodo anterior</span>`;
    const peor = malo ? v > 0 : v < 0;
    return `<span class="delta ${peor ? 'delta--mal' : 'delta--bien'}">${MP.icon(v > 0 ? 'arrow-up-right' : 'arrow-down-right')}${f.n(Math.abs(v))} ${pts ? 'puntos' : '%'} contra el periodo anterior</span>`;
  }
  function deltaPts(a, b) {
    const v = a - b; if (Math.abs(v) < 0.01) return '<span class="delta">Igual que el periodo anterior</span>';
    const peor = v < 0;
    return `<span class="delta ${peor ? 'delta--mal' : 'delta--bien'}">${MP.icon(peor ? 'arrow-down-right' : 'arrow-up-right')}${f.n2(Math.abs(v))} puntos ${peor ? 'más merma' : 'menos merma'}</span>`;
  }

  function grupos(lista) {
    const g = MP.agrupar(lista, R.dim);
    // dir -1 = "lo peor primero": más valor, más faltante, más merma negativa
    g.sort((a, b) => (R.orden === 'label' ? a.label.localeCompare(b.label) * -R.dir : R.orden === 'merma' ? (a.merma - b.merma) * -R.dir : (b[R.orden] - a[R.orden]) * -R.dir));
    return g;
  }

  function tabla(lista) {
    const g = grupos(lista);
    const th = (k, t, num) => `<th scope="col" class="${num ? 'r' : ''}" aria-sort="${R.orden === k ? (R.dir === -1 ? 'descending' : 'ascending') : 'none'}"><button type="button" data-ord="${k}">${t}${R.orden === k ? MP.icon(R.dir === -1 ? 'chevron-down' : 'chevron-up') : ''}</button></th>`;
    const dim = MP.DIMS[R.dim];
    return `<table class="tabla">
      <caption class="sr-only">Reincidencia por ${dim.t.toLowerCase()}</caption>
      <thead><tr>${th('label', dim.t)}${th('n', 'Recep.', 1)}${th('fuera', 'Fuera de tol.', 1)}${th('merma', 'Merma', 1)}${th('faltante', 'Faltante', 1)}${th('perdida$', 'Valor', 1)}</tr></thead>
      <tbody>${g.map((r) => {
        const rein = MP.esReincidente(r);
        return `<tr data-k="${esc(r.key)}" tabindex="0" class="${rein ? 'is-rein' : ''}">
          <th scope="row"><span class="ent">${R.dim === 'chofer' || R.dim === 'guardia' ? MP.avatar(r.key, 'avatar--sm') : R.dim === 'producto' ? MP.svgProducto(r.key, 22) : ''}<span class="${R.dim === 'placas' ? 'mono' : ''}">${esc(r.label)}</span>${rein ? `<span class="tag-rein" title="Reincidente">${MP.icon('repeat')}</span>` : ''}</span></th>
          <td class="r num">${r.n}</td>
          <td class="r"><span class="barra" style="--p:${r.pctFuera}%"><span class="num">${r.fuera}</span><i></i><small class="num">${f.pctAbs(r.pctFuera)}</small></span></td>
          <td class="r num ${r.merma < -0.25 ? 'v-warn' : ''}">${f.pct(r.merma)}</td>
          <td class="r num">${f.t2(r.faltante)}</td>
          <td class="r num"><b>${f.money(r.perdida$)}</b></td>
        </tr>`;
      }).join('')}</tbody></table>`;
  }

  // Rampa secuencial de un solo tono (naranja), de claro a oscuro, para la merma
  const RAMPA = ['#FBF6EF', '#FBE2CB', '#F6BE8C', '#EE9246', '#D9660A', '#A84A06', '#6E2F03'];
  MP.colorMerma = (m) => { if (m >= 0) return RAMPA[0]; const i = Math.min(RAMPA.length - 1, Math.floor((-m / 1.0) * (RAMPA.length - 1) + 0.5)); return RAMPA[Math.max(0, i)]; };

  function matriz(lista) {
    const chs = MP.agrupar(lista, 'chofer').sort((a, b) => b.n - a.n).slice(0, 14).sort((a, b) => a.merma - b.merma);
    const ors = MP.agrupar(lista, 'procedencia').sort((a, b) => a.merma - b.merma);
    return `<div class="mtx-wrap"><table class="mtx">
      <caption class="sr-only">Merma promedio por chofer y procedencia</caption>
      <thead><tr><th scope="col"></th>${ors.map((o) => `<th scope="col"><button class="mtx__h" data-ficha="procedencia" data-k="${esc(o.key)}">${esc(o.label)}</button></th>`).join('')}<th scope="col" class="mtx__tot">Total</th></tr></thead>
      <tbody>${chs.map((c) => `<tr><th scope="row"><button class="mtx__h mtx__h--row" data-ficha="chofer" data-k="${esc(c.key)}">${esc(c.key)}</button></th>${ors.map((o) => {
        const l = c.lista.filter((x) => x.procedencia === o.key);
        if (!l.length) return '<td class="mtx__na"><span class="sr-only">sin viajes</span></td>';
        const s = MP.resumen(l); const bg = MP.colorMerma(s.merma); const dark = s.merma < -0.55;
        return `<td style="--bg:${bg}" class="${dark ? 'is-dark' : ''}" title="${esc(c.key)} desde ${esc(o.label)}: ${f.pct(s.merma)} en ${s.n} viajes, ${s.fuera} fuera de tolerancia"><span class="num">${f.n2(s.merma)}</span><small>${s.n} viaje${s.n > 1 ? 's' : ''}</small></td>`;
      }).join('')}<td class="mtx__tot ${c.merma < -0.55 ? 'is-dark' : ''}" style="--bg:${MP.colorMerma(c.merma)}"><span class="num">${f.n2(c.merma)}</span><small>${c.n}</small></td></tr>`).join('')}</tbody>
    </table>
    <div class="rampa" aria-hidden="true"><span>0 %</span>${RAMPA.map((c) => `<i style="background:${c}"></i>`).join('')}<span>−1 % o más</span></div></div>`;
  }

  function causas(lista) {
    const rev = lista.filter((x) => x.revision && MP.calc(x).fuera);
    if (!rev.length) return `<p class="muted">Todavía no hay dictámenes en este periodo.</p>`;
    const m = new Map();
    rev.forEach((x) => { const k = x.revision.causa; if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    const rows = [...m.entries()].map(([k, l]) => ({ k, n: l.length, s: MP.resumen(l) })).sort((a, b) => b.s.perdida$ - a.s.perdida$);
    const max = rows[0].s.perdida$ || 1;
    const dics = new Map(); rev.forEach((x) => dics.set(x.revision.dictamen, (dics.get(x.revision.dictamen) || 0) + 1));
    return `<div class="causas">
      <ul class="cbar">${rows.map((r) => `<li><span class="cbar__t">${esc((MP.CAUSAS.find((c) => c.id === r.k) || { nombre: r.k }).nombre)}</span><span class="cbar__b"><i style="width:${(r.s.perdida$ / max) * 100}%"></i></span><span class="cbar__v num">${f.money(r.s.perdida$)}</span><span class="cbar__n muted small">${r.n} recep.</span></li>`).join('')}</ul>
      <div class="dicres"><h3>Decisiones tomadas</h3><ul>${[...dics.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li>${MP.chipDictamen(k)}<b class="num">${n}</b></li>`).join('')}</ul></div>
    </div>`;
  }

  function graficas(main, lista) {
    const col = C();
    // Ranking
    const g = MP.agrupar(lista, R.dim).sort((a, b) => b.perdida$ - a.perdida$).slice(0, 10);
    MP.chart(main.querySelector('#cv-rank'), {
      type: 'bar',
      data: { labels: g.map((r) => r.label), datasets: [{ data: g.map((r) => r.perdida$), backgroundColor: g.map((r) => (MP.esReincidente(r) ? col.danger : col.steel2)), hoverBackgroundColor: g.map((r) => (MP.esReincidente(r) ? '#8E1B12' : col.steel)), borderRadius: 4, borderSkipped: 'start', barThickness: 16 }] },
      options: {
        indexAxis: 'y', maintainAspectRatio: false,
        onClick: (e, els) => { if (els[0]) MP.ficha(R.dim, g[els[0].index].key); },
        onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
        scales: { x: { ticks: { callback: (v) => f.moneyK(v), maxTicksLimit: 5 }, grid: { color: col.grid } }, y: { grid: { display: false }, ticks: { color: col.ink2, font: { size: 12 } } } },
        plugins: { tooltip: { callbacks: { label: (i) => { const r = g[i.dataIndex]; return [`Valor: ${f.money(r.perdida$)}`, `Faltante: ${f.t2(r.faltante)}`, `${r.fuera} de ${r.n} fuera de tolerancia`]; } } } },
      },
    });

    // Semanas
    const sem = MP.semanas(lista);
    const labels = sem.map((s) => f.dateS(s.semana + 'T00:00'));
    MP.chart(main.querySelector('#cv-sem'), {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Valor del faltante', data: sem.map((s) => s.perdida$), backgroundColor: col.brand, hoverBackgroundColor: '#B4520A', borderRadius: 4, borderSkipped: 'start', maxBarThickness: 22 }] },
      options: { maintainAspectRatio: false, scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } }, y: { ticks: { callback: (v) => f.moneyK(v), maxTicksLimit: 5 } } },
        plugins: { tooltip: { callbacks: { title: (i) => `Semana del ${i[0].label}`, label: (i) => { const s = sem[i.dataIndex]; return [`Valor: ${f.money(s.perdida$)}`, `Faltante: ${f.t2(s.faltante)} en ${s.n} recepciones`]; } } } } },
    });
    MP.chart(main.querySelector('#cv-semp'), {
      type: 'line',
      data: { labels, datasets: [{ label: '% fuera de tolerancia', data: sem.map((s) => s.pctFuera), borderColor: col.steel, backgroundColor: 'rgba(47,93,124,.08)', fill: true, tension: 0.3, borderWidth: 2, pointRadius: 3, pointHoverRadius: 6, pointBackgroundColor: col.steel }] },
      options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } }, y: { min: 0, ticks: { callback: (v) => v + ' %', maxTicksLimit: 5 } } },
        plugins: { tooltip: { callbacks: { title: (i) => `Semana del ${i[0].label}`, label: (i) => { const s = sem[i.dataIndex]; return `${s.fuera} de ${s.n} recepciones (${f.pctAbs(s.pctFuera)})`; } } } } },
    });

    // Distribución
    const bins = []; for (let v = -1.4; v < 1.0 - 1e-9; v += 0.1) bins.push(Math.round(v * 10) / 10);
    const cnt = bins.map(() => 0);
    let tolRef = 0.25;
    lista.forEach((x) => { const p = MP.calc(x).pct; let i = Math.floor((p + 1.4) / 0.1); i = Math.max(0, Math.min(bins.length - 1, i)); cnt[i]++; });
    if (R.producto) tolRef = MP.prod(R.producto).tol;
    const binCol = bins.map((b) => { const mid = b + 0.05; return mid < -2 * tolRef ? col.danger : mid < -tolRef ? col.warn : mid > tolRef ? col.steel : '#8DBA9F'; });
    MP.chart(main.querySelector('#cv-dist'), {
      type: 'bar',
      data: { labels: bins.map((b) => f.n1(b)), datasets: [{ data: cnt, backgroundColor: binCol, borderRadius: 3, borderSkipped: 'start', categoryPercentage: 0.92, barPercentage: 0.95 }] },
      options: { maintainAspectRatio: false, scales: { x: { grid: { display: false }, title: { display: true, text: 'Diferencia (%)' }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 9 } }, y: { title: { display: true, text: 'Recepciones' }, ticks: { precision: 0, maxTicksLimit: 5 } } },
        plugins: { tooltip: { callbacks: { title: (i) => { const b = bins[i[0].dataIndex]; return `De ${f.n1(b)} % a ${f.n1(b + 0.1)} %`; }, label: (i) => `${i.raw} recepciones` } } } },
    });

    // Espera vs diferencia
    const pts = lista.map((x) => { const c = MP.calc(x); return { x: Math.max(0, c.espera || 0), y: c.pct, r: x, c }; });
    const aj = MP.store.state.ajustes;
    MP.chart(main.querySelector('#cv-esp'), {
      type: 'scatter',
      data: { datasets: [{ data: pts, pointRadius: 3.5, pointHoverRadius: 7, pointBackgroundColor: (c) => (c.raw && c.raw.x > aj.esperaHoras ? 'rgba(238,120,20,.8)' : 'rgba(47,93,124,.55)'), pointBorderColor: '#fff', pointBorderWidth: 1 }] },
      options: { maintainAspectRatio: false,
        onClick: (e, els) => { if (els[0]) location.hash = `#/revision?id=${pts[els[0].index].r.id}`; },
        scales: { x: { title: { display: true, text: 'Horas entre llegada y descarga' }, ticks: { maxTicksLimit: 7 }, grid: { color: col.grid } }, y: { suggestedMin: -1.2, suggestedMax: 0.8, title: { display: true, text: 'Diferencia (%)' }, ticks: { callback: (v) => f.n1(v) + '%', maxTicksLimit: 6 } } },
        plugins: { tooltip: { callbacks: { title: (i) => `${i[0].raw.r.id} · ${i[0].raw.r.chofer}`, label: (i) => [`Espera: ${f.horas(i.raw.x)}`, `Diferencia: ${f.pct(i.raw.y)}`, MP.prod(i.raw.r.producto).nombre] } } } },
      plugins: [MP.bandaTol(tolRef), umbral(aj.esperaHoras)],
    });
  }

  function umbral(h) {
    return { id: 'umbral', afterDatasetsDraw(ch) {
      const { ctx, chartArea: a, scales: { x } } = ch; const px = x.getPixelForValue(h);
      if (px < a.left || px > a.right) return;
      ctx.save(); ctx.strokeStyle = 'rgba(238,120,20,.7)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#B4520A'; ctx.font = '600 11px "Fira Sans"'; ctx.fillText(`${h} h`, px + 5, a.top + 12); ctx.restore();
    } };
  }
})();
