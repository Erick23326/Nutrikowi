/* Ficha de detalle en panel lateral: historial completo de un chofer, unidad, procedencia, producto o propiedad. */
(function () {
  const MP = window.MP, f = MP.f, esc = MP.esc;

  const DESGLOSE = { guardia: ['chofer', 'procedencia'], chofer: ['procedencia', 'placas', 'guardia'], placas: ['chofer', 'procedencia'], procedencia: ['chofer', 'producto'], producto: ['procedencia', 'chofer'], propiedad: ['procedencia', 'producto'] };

  MP.ficha = function (dim, key) {
    const D = MP.DIMS[dim];
    const todas = MP.store.state.recepciones;
    const lista = todas.filter((x) => D.key(x) === key).sort((a, b) => (a.descarga < b.descarga ? 1 : -1));
    if (!lista.length) { MP.toast('Sin datos', 'No hay recepciones para mostrar.', 'info'); return; }
    const s = MP.resumen(lista);
    const resto = MP.resumen(todas.filter((x) => D.key(x) !== key));
    const rein = MP.esReincidente(s);
    const label = D.label(key);
    const ilus = dim === 'chofer' || dim === 'guardia' ? MP.avatar(key, 'avatar--lg') : dim === 'placas' ? MP.svgCamion({ color: MP.prod(lista[0].producto).color, placas: key, estado: rein ? 'grave' : s.fuera ? 'fuera' : 'ok', carga: 0.9, w: 150 }) : dim === 'producto' ? MP.svgProducto(key, 52) : `<span class="ficha__ico">${MP.icon(D.icon)}</span>`;
    const veces = resto.merma < 0 ? s.merma / resto.merma : null;
    const revisadas = lista.filter((x) => x.revision);
    const castigos = revisadas.filter((x) => x.revision.dictamen === 'castigo-transportista').length;

    let lectura;
    if (rein) lectura = `${s.fuera} de ${s.n} recepciones fuera de tolerancia (${f.pctAbs(s.pctFuera)}). Es un patrón repetido, no un evento aislado.`;
    else if (s.fuera) lectura = `${s.fuera} de ${s.n} recepciones fuera de tolerancia (${f.pctAbs(s.pctFuera)}). Por ahora no alcanza para considerarse reincidencia.`;
    else lectura = `Sus ${s.n} recepciones están dentro de tolerancia.`;

    MP.openSheet(`
      <header class="ficha__head">
        <div class="ficha__ilus">${ilus}</div>
        <div class="ficha__tit">
          <span class="muted small">${esc(D.t)}</span>
          <h2 id="sheet-title" class="${dim === 'placas' ? 'mono' : ''}">${esc(label)}</h2>
          <div class="det__chips">${rein ? MP.chip('danger', 'Reincidente', 'repeat') : s.fuera ? MP.chip('warn', 'Con faltantes', 'triangle-alert') : MP.chip('ok', 'Sin faltantes', 'circle-check')}${castigos ? MP.chip('muted', `${castigos} castigo${castigos > 1 ? 's' : ''} aplicado${castigos > 1 ? 's' : ''}`) : ''}</div>
        </div>
        <button class="icon-btn" data-close aria-label="Cerrar ficha">${MP.icon('x')}</button>
      </header>

      <p class="ficha__lectura">${esc(lectura)}${veces && veces > 1.4 && s.merma < -0.2 ? ` Su merma (${f.pct(s.merma)}) es <b>${f.n1(veces)} veces</b> la del resto (${f.pct(resto.merma)}).` : ''}</p>

      <div class="lectura lectura--ficha">
        <div><span>Recepciones</span><b class="num">${s.n}</b><small>última ${f.dateS(s.ultima)}</small></div>
        <div><span>Merma</span><b class="num ${s.merma < -0.25 ? 'v-warn' : ''}">${f.pct(s.merma)}</b><small>resto: ${f.pct(resto.merma)}</small></div>
        <div><span>Faltante</span><b class="num">${f.t2(s.faltante)}</b><small>${f.money(s.perdida$)}</small></div>
        <div><span>Castigo cobrable</span><b class="num ${s.castigo$ > 0 ? 'v-danger' : ''}">${f.money(s.castigo$)}</b><small>${f.t2(s.castigoT)} sobre tolerancia</small></div>
      </div>

      <figure class="graf graf--sheet"><figcaption>Diferencia de cada recepción en el tiempo</figcaption><div class="graf__c"><canvas id="cv-ficha"></canvas></div>
        <div class="leyenda"><span class="sw" style="--c:#8DBA9F"></span>Dentro <span class="sw" style="--c:${MP.COL.warn}"></span>Faltante <span class="sw" style="--c:${MP.COL.danger}"></span>Grave <span class="sw" style="--c:${MP.COL.steel}"></span>Sobrante</div></figure>

      <div class="desg">${DESGLOSE[dim].map((d2) => desglose(lista, d2)).join('')}</div>

      <section class="bloque">
        <h3>Recepciones</h3>
        <ul class="fl">${lista.slice(0, 25).map((x) => { const c = MP.calc(x); return `<li><a href="#/revision?id=${esc(x.id)}" data-close>
          <span class="fl__f">${f.dateS(x.descarga)}</span>
          <span class="fl__m"><b>${esc(MP.prod(x.producto).nombre)}</b><small>${esc(dim === 'chofer' ? MP.proc(x.procedencia).nombre + ' · ' + x.placas : x.chofer + ' · ' + MP.proc(x.procedencia).nombre)}</small></span>
          <span class="fl__d num ${MP.difCls(c)}">${f.kg(c.dif * 1000)}<small>${f.pct(c.pct)}</small></span>
          <span class="fl__s">${x.revision ? MP.chipDictamen(x.revision.dictamen) : MP.chip('muted', 'Pendiente')}</span></a></li>`; }).join('')}</ul>
        ${lista.length > 25 ? `<p class="muted small">Se muestran las 25 más recientes de ${lista.length}.</p>` : ''}
      </section>`, (root) => {
      const pts = [...lista].reverse().map((x) => ({ x: new Date(x.descarga).getTime(), y: MP.calc(x).pct, r: x }));
      MP.chart(root.querySelector('#cv-ficha'), {
        type: 'scatter',
        data: { datasets: [{ data: pts, pointRadius: 5, pointHoverRadius: 8, pointBorderColor: '#fff', pointBorderWidth: 1.5,
          pointBackgroundColor: (c) => { const k = c.raw && MP.calc(c.raw.r); return !k ? '#999' : k.estadoTol === 'grave' ? MP.COL.danger : k.estadoTol === 'fuera' ? MP.COL.warn : k.estadoTol === 'sobrante' ? MP.COL.steel : '#8DBA9F'; } }] },
        options: { maintainAspectRatio: false,
          onClick: (e, els) => { if (els[0]) { MP.closeSheet(); location.hash = `#/revision?id=${pts[els[0].index].r.id}`; } },
          scales: { x: { type: 'linear', ticks: { maxTicksLimit: 6, callback: (v) => f.dateS(v) }, grid: { display: false } }, y: { suggestedMin: -1.2, suggestedMax: 0.6, ticks: { callback: (v) => f.n1(v) + '%', maxTicksLimit: 6 } } },
          plugins: { tooltip: { callbacks: { title: (i) => `${i[0].raw.r.id} · ${f.date(i[0].raw.x)}`, label: (i) => [`${f.pct(i.raw.y)} (${f.kg((i.raw.r.recibido - i.raw.r.enviado) * 1000)})`, `${i.raw.r.chofer} · ${MP.proc(i.raw.r.procedencia).nombre}`] } } } },
        plugins: [MP.bandaTol(lista[0] ? MP.prod(lista[0].producto).tol : 0.25)],
      }, 'sheet');
      root.querySelectorAll('[data-ficha]').forEach((b) => b.addEventListener('click', () => MP.ficha(b.dataset.ficha, b.dataset.k)));
    });
  };

  function desglose(lista, dim) {
    const g = MP.agrupar(lista, dim).sort((a, b) => a.merma - b.merma);
    const max = Math.max(0.6, ...g.map((r) => Math.abs(Math.min(0, r.merma))));
    return `<section class="bloque"><h3>Por ${esc(MP.DIMS[dim].t.toLowerCase())}</h3>
      <ul class="dbar">${g.map((r) => `<li><button class="dbar__t link" data-ficha="${dim}" data-k="${esc(r.key)}"><span class="${dim === 'placas' ? 'mono' : ''}">${esc(r.label)}</span></button>
        <span class="dbar__b" title="${f.pct(r.merma)}"><i style="width:${(Math.abs(Math.min(0, r.merma)) / max) * 100}%; background:${MP.colorMerma(r.merma)}"></i></span>
        <span class="dbar__v num">${f.pct(r.merma)}</span><span class="dbar__n muted small">${r.fuera}/${r.n}</span></li>`).join('')}</ul></section>`;
  }
})();
