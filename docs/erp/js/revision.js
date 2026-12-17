/* Vista del Jefe de Seguridad Industrial: bandeja de revisión, contexto y dictamen. */
(function () {
  const MP = window.MP, f = MP.f, esc = MP.esc;
  const S = { filtro: 'pendientes', orden: 'severidad', q: '', sel: null };

  MP.views.revision = {
    titulo: 'Revisión',
    render(main, params) {
      if (params && params.get('id')) { S.sel = params.get('id'); S.filtro = 'todas'; }
      const st = MP.store.state;
      const todas = st.recepciones;
      const conH = todas.map((x) => { const h = MP.detectar(x, todas); return { x, c: MP.calc(x), h, nivel: MP.nivelMax(h) }; });
      const pend = conH.filter((r) => r.x.estado === 'pendiente');
      const sinH = pend.filter((r) => r.nivel === 0);

      let lista = conH.filter((r) => (S.filtro === 'pendientes' ? r.x.estado === 'pendiente' : S.filtro === 'revisadas' ? r.x.estado === 'revisado' : true));
      if (S.q) { const q = MP.norm(S.q); lista = lista.filter((r) => MP.norm([r.x.id, r.x.chofer, r.x.placas, MP.proc(r.x.procedencia).nombre, MP.prod(r.x.producto).nombre, r.x.guardia, ...(r.x.remisiones || [])].join(' ')).includes(q)); }
      lista.sort((a, b) => (S.orden === 'severidad' ? b.nivel - a.nivel || (a.x.descarga < b.x.descarga ? 1 : -1) : a.x.descarga < b.x.descarga ? 1 : -1));
      lista = lista.slice(0, S.filtro === 'pendientes' ? 999 : 150);
      if (!S.sel || !conH.some((r) => r.x.id === S.sel)) S.sel = (lista[0] && lista[0].x.id) || null;
      const pendCrit = pend.filter((r) => r.nivel >= 2).length;

      main.innerHTML = `
      <section class="rev">
        <div class="pag__head">
          <div><h1>Revisión de recepciones</h1>
          <p class="lead">${pend.length ? `${pend.length} pendientes: <b>${pendCrit}</b> con hallazgos que requieren dictamen y ${sinH.length} dentro de tolerancia.` : 'No hay recepciones pendientes. Todo está revisado.'}</p></div>
          ${sinH.length ? `<button class="btn btn--ghost" id="btn-lote">${MP.icon('list-checks')}Validar ${sinH.length} sin hallazgos</button>` : ''}
        </div>
        <div class="rev__grid">
          <div class="cola">
            <div class="cola__bar">
              <div class="seg seg--sm" role="tablist" aria-label="Filtrar">
                ${[['pendientes', `Pendientes <b>${pend.length}</b>`], ['revisadas', 'Revisadas'], ['todas', 'Todas']].map(([k, t]) => `<button role="tab" type="button" class="seg__b${S.filtro === k ? ' is-on' : ''}" aria-selected="${S.filtro === k}" data-f="${k}">${t}</button>`).join('')}
              </div>
              <label class="buscar">${MP.icon('search')}<input type="search" id="q" placeholder="Chofer, placas, guardia, remisión…" value="${esc(S.q)}" aria-label="Buscar recepción"></label>
              <label class="orden"><span class="sr-only">Ordenar</span><select id="orden"><option value="severidad"${S.orden === 'severidad' ? ' selected' : ''}>Más graves primero</option><option value="fecha"${S.orden === 'fecha' ? ' selected' : ''}>Más recientes primero</option></select></label>
            </div>
            <ul class="cola__list" id="cola" role="listbox" aria-label="Recepciones">
              ${lista.length ? lista.map((r) => itemCola(r)).join('') : `<li>${MP.empty('inbox', 'Nada por aquí', S.q ? 'Ninguna recepción coincide con la búsqueda.' : 'No hay recepciones en esta lista.')}</li>`}
            </ul>
          </div>
          <div class="det" id="det"></div>
        </div>
      </section>`;
      MP.icons(main);

      const det = main.querySelector('#det');
      const pintar = () => { const r = conH.find((k) => k.x.id === S.sel); if (r) detalle(det, r, conH); else det.innerHTML = MP.empty('clipboard-check', 'Sin selección', 'Elige una recepción de la lista.'); MP.icons(det); };
      pintar();

      main.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { S.filtro = b.dataset.f; S.sel = null; MP.refresh(); }));
      main.querySelector('#orden').addEventListener('change', (e) => { S.orden = e.target.value; MP.refresh(); });
      let tq; main.querySelector('#q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { S.q = e.target.value; S.sel = null; MP.refresh(); const q = document.getElementById('q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 220); });
      main.querySelector('#cola').addEventListener('click', (e) => {
        const it = e.target.closest('[data-id]'); if (!it) return;
        S.sel = it.dataset.id;
        main.querySelectorAll('.ci').forEach((n) => { const on = n.dataset.id === S.sel; n.classList.toggle('is-sel', on); n.setAttribute('aria-selected', on); });
        MP.destroyCharts('main'); pintar();
        if (window.matchMedia('(max-width: 1020px)').matches) det.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const lote = main.querySelector('#btn-lote');
      if (lote) lote.addEventListener('click', () => {
        sinH.forEach((r) => { r.x.estado = 'revisado'; r.x.revision = { causa: 'merma-natural', dictamen: 'aceptada', observaciones: `Dentro de tolerancia (${f.pct(r.c.pct)}). Validada en lote.`, por: MP.quien('Jefe de Seguridad Industrial'), fecha: MP.iso(new Date()) }; });
        MP.store.save(); MP.toast(`${sinH.length} recepciones validadas`, 'Quedaron como aceptadas sin castigo.'); S.sel = null; MP.refresh(); MP.updateTabs();
      });
    },
  };

  function itemCola(r) {
    const { x, c, nivel } = r;
    return `<li class="ci${x.id === S.sel ? ' is-sel' : ''}" data-id="${esc(x.id)}" role="option" aria-selected="${x.id === S.sel}" tabindex="0">
      <span class="ci__lvl lvl${nivel}" title="${MP.NIVEL[nivel].t}">${MP.icon(nivel >= 3 ? 'octagon-alert' : nivel === 2 ? 'triangle-alert' : nivel === 1 ? 'info' : 'check')}</span>
      <div class="ci__main">
        <strong>${esc(x.chofer)}</strong>
        <span><span class="mono">${esc(x.placas)}</span> · ${esc(MP.proc(x.procedencia).nombre)}</span>
        <span class="muted">${esc(MP.prod(x.producto).nombre)} · ${f.dt(x.descarga)}</span>
      </div>
      <div class="ci__dif num ${MP.difCls(c)}">${f.kg(c.dif * 1000)}<small>${x.estado === 'revisado' ? 'revisada' : f.pct(c.pct)}</small></div>
    </li>`;
  }

  function detalle(el, r, conH) {
    const { x, c, h, nivel } = r;
    const p = c.prod;
    const rev = x.revision;
    const causaSug = MP.sugerirCausa(h, x), dicSug = MP.sugerirDictamen(h);
    const histCh = conH.filter((k) => k.x.chofer === x.chofer);
    const histPr = conH.filter((k) => k.x.procedencia === x.procedencia);
    const rc = MP.resumen(histCh.map((k) => k.x)), rp = MP.resumen(histPr.map((k) => k.x));

    el.innerHTML = `
      <article class="det__in">
        <header class="det__head">
          ${MP.svgCamion({ color: p.color, placas: x.placas, estado: c.estadoTol, carga: 0.95, w: 210 })}
          <div class="det__tit">
            <div class="det__chips">${MP.chipNivel(nivel)} ${x.estado === 'revisado' ? MP.chip('ok', 'Revisada', 'check') : MP.chip('muted', 'Pendiente', 'clock')}</div>
            <h2>${esc(p.nombre)} desde ${esc(MP.proc(x.procedencia).nombre)}</h2>
            <p class="muted"><span class="mono">${esc(x.id)}</span> · ${esc(x.capturo || '')} · capturada ${f.dt(x.creado || x.descarga)}</p>
          </div>
        </header>

        <div class="lectura">
          <div><span>Enviado</span><b class="num">${f.t(c.env)}</b></div>
          <div><span>Recibido</span><b class="num">${f.t(c.rec)}</b></div>
          <div class="${MP.difCls(c)}"><span>Diferencia</span><b class="num">${f.kg(c.dif * 1000)}</b><small class="num">${f.pct(c.pct)}</small></div>
          <div class="${c.castigo$ > 0 ? 'v-danger' : ''}"><span>Castigo</span><b class="num">${c.castigoT > 0 && !p.precio ? 'Falta precio' : c.castigo$ > 0 ? f.money(c.castigo$) : '$0'}</b><small class="num">${c.castigoT > 0 ? f.kgAbs(c.castigoT * 1000) + ' sobre tolerancia' : 'sin castigo'}</small></div>
        </div>
        <div class="det__med">${MP.svgMedidor({ pct: c.pct, tol: p.tol, env: c.env, w: 520 })}<p class="explica">${MP.icon('info')}${esc(MP.explicaTol(c))}</p></div>

        <dl class="datos">
          <div><dt>Chofer</dt><dd><button class="link" data-ficha="chofer" data-k="${esc(x.chofer)}">${MP.avatar(x.chofer, 'avatar--sm')}${esc(x.chofer)}</button></dd></div>
          <div><dt>Placas</dt><dd><button class="link mono" data-ficha="placas" data-k="${esc(x.placas)}">${esc(x.placas)}</button></dd></div>
          <div><dt>Pesó</dt><dd>${x.guardia ? `<button class="link" data-ficha="guardia" data-k="${esc(x.guardia)}">${esc(x.guardia)}</button>` : '<span class="muted">Sin registrar</span>'}</dd></div>
          <div><dt>Llegada</dt><dd>${f.dt(x.llegada)}</dd></div>
          <div><dt>Descarga</dt><dd>${f.dt(x.descarga)} <span class="muted">(${c.espera != null ? f.horas(c.espera) : '—'} de espera)</span></dd></div>
          <div><dt>Remisiones</dt><dd class="mono">${(x.remisiones || []).map(esc).join(', ')}</dd></div>
          <div><dt>Propiedad</dt><dd>${esc(MP.prop(x.propiedad).nombre)}</dd></div>
        </dl>

        <section class="bloque">
          <h3>Lo que encontró el sistema</h3>
          ${h.length ? `<ul class="hall">${h.map((k) => `<li class="hall__it n${k.nivel}">${MP.icon(k.nivel >= 3 ? 'octagon-alert' : k.nivel === 2 ? 'triangle-alert' : 'info')}<div><strong>${esc(k.titulo)}</strong><p>${esc(k.detalle)}</p>${k.ref && k.ref.tipo === 'catalogo' ? `<a class="link" href="#/catalogos?t=${esc(k.ref.id)}">Abrir catálogo ${MP.icon('arrow-right')}</a>` : k.ref && k.ref.tipo !== 'recepcion' ? `<button class="link" data-ficha="${k.ref.tipo}" data-k="${esc(k.ref.id)}">Ver ficha ${MP.icon('arrow-right')}</button>` : k.ref ? `<a class="link" href="#/revision?id=${esc(k.ref.id)}">Abrir ${esc(k.ref.id)} ${MP.icon('arrow-right')}</a>` : ''}</div></li>`).join('')}</ul>` : `<p class="ok-line">${MP.icon('circle-check')}Dentro de tolerancia y sin antecedentes. Se puede aceptar.</p>`}
        </section>

        <section class="bloque contexto">
          <div class="ctx">
            <div class="ctx__head">${MP.avatar(x.chofer)}<div><strong>${esc(x.chofer)}</strong><span class="muted">${rc.n} viajes · ${rc.fuera} fuera de tolerancia · merma ${f.pct(rc.merma)}</span></div></div>
            <div class="ctx__chart"><canvas id="cv-ch" aria-label="Diferencia por viaje del chofer"></canvas></div>
            <button class="link" data-ficha="chofer" data-k="${esc(x.chofer)}">Ficha del chofer ${MP.icon('arrow-right')}</button>
          </div>
          <div class="ctx">
            <div class="ctx__head"><span class="ctx__ico">${MP.icon('warehouse')}</span><div><strong>${esc(MP.proc(x.procedencia).nombre)}</strong><span class="muted">${rp.n} recepciones · ${rp.fuera} fuera · merma ${f.pct(rp.merma)}</span></div></div>
            <div class="ctx__chart"><canvas id="cv-pr" aria-label="Diferencia por recepción de la procedencia"></canvas></div>
            <button class="link" data-ficha="procedencia" data-k="${esc(x.procedencia)}">Ficha de la procedencia ${MP.icon('arrow-right')}</button>
          </div>
        </section>

        <form class="bloque dictamen" id="f-dic">
          <h3>Dictamen</h3>
          ${rev ? `<p class="muted small">Revisada por ${esc(rev.por)} el ${f.dt(rev.fecha)}. Puedes corregirla.</p>` : ''}
          <div class="campos campos--2">
            <label class="campo"><span>Causa probable</span>
              <select name="causa">${MP.CAUSAS.filter((k) => k.activo !== false || (rev ? rev.causa : causaSug) === k.id).map((k) => `<option value="${k.id}"${(rev ? rev.causa : causaSug) === k.id ? ' selected' : ''}>${esc(k.nombre)}${!rev && k.id === causaSug ? ' · sugerida' : ''}</option>`).join('')}</select>
            </label>
            <div class="campo"><span id="lbl-dic">Decisión</span>
              <div class="dics" role="radiogroup" aria-labelledby="lbl-dic">${MP.DICTAMENES.filter((k) => k.activo !== false || (rev && rev.dictamen === k.id)).map((k) => `<label class="dic dic--${k.tono}"><input type="radio" name="dictamen" value="${k.id}"${(rev ? rev.dictamen : dicSug) === k.id ? ' checked' : ''}><span>${esc(k.nombre)}</span></label>`).join('')}</div>
            </div>
          </div>
          <label class="campo"><span>Observaciones</span>
            <textarea name="obs" rows="5" maxlength="1200">${esc(rev ? rev.observaciones : MP.sugerirObs(x, h))}</textarea>
            <small class="hint">${rev ? '' : 'El texto es una sugerencia del sistema: complétalo con lo que viste en rampa (sellos, lona, estado de la tolva, versión del chofer).'}</small>
          </label>
          <div class="dictamen__acc">
            <button type="submit" class="btn btn--primary">${MP.icon('check')}${rev ? 'Actualizar dictamen' : 'Guardar dictamen y seguir'}</button>
          </div>
        </form>
      </article>`;
    MP.icons(el);

    mini(el.querySelector('#cv-ch'), histCh, x.id);
    mini(el.querySelector('#cv-pr'), histPr, x.id);

    el.querySelectorAll('[data-ficha]').forEach((b) => b.addEventListener('click', () => MP.ficha(b.dataset.ficha, b.dataset.k)));
    el.querySelector('#f-dic').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const obs = String(fd.get('obs') || '').trim();
      if (!obs) { MP.toast('Falta la observación', 'Escribe al menos una línea de lo que encontraste.', 'warn'); e.target.elements.obs.focus(); return; }
      const nuevo = !x.revision;
      x.revision = { causa: fd.get('causa'), dictamen: fd.get('dictamen'), observaciones: obs, por: MP.quien('Jefe de Seguridad Industrial'), fecha: MP.iso(new Date()) };
      x.estado = 'revisado';
      MP.store.save();
      MP.toast(`${x.id} revisada`, MP.DICTAMENES.find((k) => k.id === x.revision.dictamen).nombre);
      if (nuevo && S.filtro === 'pendientes') {
        const sig = [...document.querySelectorAll('.ci')].map((n) => n.dataset.id).filter((id) => id !== x.id);
        const idx = [...document.querySelectorAll('.ci')].findIndex((n) => n.dataset.id === x.id);
        S.sel = sig[Math.min(idx, sig.length - 1)] || null;
      }
      MP.refresh(); MP.updateTabs();
    });
  }

  // Puntos: diferencia % por viaje en el tiempo, con banda de tolerancia
  function mini(cv, hist, idSel) {
    if (!cv) return;
    const ordered = hist.map((k) => k.x).sort((a, b) => (a.descarga < b.descarga ? -1 : 1));
    const pts = ordered.map((x) => ({ x: new Date(x.descarga).getTime(), y: MP.calc(x).pct, id: x.id, r: x }));
    const tol = ordered.length ? MP.prod(ordered[ordered.length - 1].producto).tol : 0.25;
    MP.chart(cv, {
      type: 'scatter',
      data: { datasets: [{
        data: pts,
        pointRadius: (c) => (c.raw && c.raw.id === idSel ? 7 : 4),
        pointHoverRadius: 7,
        pointBackgroundColor: (c) => { const k = c.raw && MP.calc(c.raw.r); return !k ? '#999' : k.estadoTol === 'grave' ? MP.COL.danger : k.estadoTol === 'fuera' ? MP.COL.warn : k.estadoTol === 'sobrante' ? MP.COL.steel : '#8DBA9F'; },
        pointBorderColor: (c) => (c.raw && c.raw.id === idSel ? MP.COL.ink : '#fff'),
        pointBorderWidth: (c) => (c.raw && c.raw.id === idSel ? 2.5 : 1.5),
      }] },
      options: {
        maintainAspectRatio: false, animation: false,
        scales: {
          x: { type: 'linear', ticks: { maxTicksLimit: 4, callback: (v) => f.dateS(v) }, grid: { display: false } },
          y: { suggestedMin: -1.2, suggestedMax: 0.6, ticks: { maxTicksLimit: 4, callback: (v) => f.n1(v) + '%' } },
        },
        plugins: {
          tooltip: { callbacks: { title: (i) => `${i[0].raw.id} · ${f.date(i[0].raw.x)}`, label: (i) => `${f.pct(i.raw.y)} · ${i.raw.r.chofer}` } },
        },
      },
      plugins: [bandaTol(tol)],
    });
  }

  // Dibuja la banda de tolerancia detrás de los puntos
  function bandaTol(tol) {
    return { id: 'banda', beforeDatasetsDraw(ch) {
      const { ctx, chartArea: a, scales: { y } } = ch;
      ctx.save();
      ctx.fillStyle = 'rgba(35,119,74,.09)';
      ctx.fillRect(a.left, y.getPixelForValue(tol), a.right - a.left, y.getPixelForValue(-tol) - y.getPixelForValue(tol));
      ctx.strokeStyle = 'rgba(24,34,43,.25)'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(a.left, y.getPixelForValue(0)); ctx.lineTo(a.right, y.getPixelForValue(0)); ctx.stroke();
      ctx.restore();
    } };
  }
  MP.bandaTol = bandaTol;
})();
