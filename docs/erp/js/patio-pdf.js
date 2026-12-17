/* ERP · Supervisión de patio: genera el PDF del reporte (semanal o mensual) y el de una orden.
   Arma páginas A4 en HTML fuera de la vista, dibuja las gráficas sin animación, las convierte
   en imagen y las junta en un PDF que se descarga directo. */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;
  const W = 794, H = 1123; // A4 a 96 ppp

  const logo = () => (document.querySelector('.brand img') || {}).src || '';
  const hoyTxt = () => { const d = new Date(); return `${d.getDate()} ${MP.MES[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  function etapa() {
    let s = document.getElementById('pdf-stage');
    if (!s) { s = document.createElement('div'); s.id = 'pdf-stage'; s.setAttribute('aria-hidden', 'true'); document.body.appendChild(s); }
    s.innerHTML = '';
    return s;
  }

  const head = (titulo, sub) => `<header class="pp-h"><img src="${logo()}" alt="" class="pp-h__logo"><div class="pp-h__t"><b>${esc(titulo)}</b><span>${esc(sub)}</span></div></header>`;
  const foot = (i, n, txt, pie) => `<footer class="pp-f"><span>NUTRIKOWI · ${esc(pie || 'Seguridad industrial y mantenimiento')} · ${esc(txt)}</span><span>Página ${i} de ${n}</span></footer>`;
  const urgPill = (id) => { const u = PAT.urg(id); return `<span class="pp-u" style="--u:${u.color}">${esc(u.nombre)}</span>`; };
  const estTxt = (h) => (h.estado === 'cerrada' ? (PAT.aTiempo(h) ? 'Cerrada a tiempo' : 'Cerrada tarde') : PAT.vencida(h) ? 'Vencida' : h.estado === 'proceso' ? 'En proceso' : 'Abierta');
  const estCls = (h) => (h.estado === 'cerrada' ? (PAT.aTiempo(h) ? 'ok' : 'warn') : PAT.vencida(h) ? 'danger' : h.estado === 'proceso' ? 'info' : 'muted');
  const ley = () => `<div class="pp-ley">${PAT.store.state.urgencias.map((u) => `<span><i style="background:${u.color}"></i>${esc(u.nombre)}</span>`).join('')}</div>`;

  // ------------------------------------------------------------------
  // Páginas del reporte
  // ------------------------------------------------------------------
  function paginasReporte(modo, off) {
    const d = PAT.datos(modo, off);
    const { p, s, sa } = d;
    const num = PAT.semanaNum(p.ini);
    const titulo = modo === 'semana' ? `Reporte semanal · Semana ${num}` : `Reporte mensual · ${p.corto.replace(/^\w/, (c) => c.toUpperCase())}`;
    const per = modo === 'semana' ? p.etiqueta.replace('Semana del ', 'Del ') : p.etiqueta;
    const dl = (v, va, malo) => { if (!d.hayAnt || va == null || (!v && !va)) return ''; if (v === va) return '<em>igual que el anterior</em>'; const sube = v > va; const mal = malo === 'sube' ? sube : !sube; return `<em class="${mal ? 'mal' : 'bien'}">${sube ? '▲' : '▼'} ${va ? f.n(Math.abs((v - va) / va * 100)) + ' %' : '+' + v} vs. ${esc(d.vsTxt)}</em>`; };
    const pags = [];
    const charts = [];

    // 1 · Portada y resumen
    pags.push(`
      <div class="pp-cover">
        <img src="${logo()}" alt="" class="pp-cover__logo">
        <p class="pp-cover__k">Supervisión de patio · Seguridad industrial y mantenimiento</p>
        <h1>${esc(titulo)}</h1>
        <p class="pp-cover__p">${esc(per)}${p.enCurso ? ' · periodo en curso' : ''}</p>
        <div class="pp-cover__m"><span>Generado el ${hoyTxt()}</span><span>Elaboró: Jefe de Seguridad Industrial</span></div>
      </div>
      <div class="pp-body">
        <div class="pp-kpis">
          <div class="pp-kpi"><span>Hallazgos nuevos</span><b>${s.nuevos.length}</b><small>${s.criticas} crítico${s.criticas === 1 ? '' : 's'}</small>${dl(s.nuevos.length, sa.nuevos.length, 'sube')}</div>
          <div class="pp-kpi"><span>Órdenes cerradas</span><b>${s.cerrados.length}</b><small>${s.diasProm != null ? `${f.n1(s.diasProm)} días promedio` : '—'}</small>${dl(s.cerrados.length, sa.cerrados.length, 'baja')}</div>
          <div class="pp-kpi"><span>Cerradas a tiempo</span><b>${s.pctATiempo != null ? f.n(s.pctATiempo) + '<i>%</i>' : '—'}</b><small>de ${s.cerrados.length} cerradas</small></div>
          <div class="pp-kpi"><span>Activas al cierre</span><b>${s.pendientes.length}</b><small>${(() => { const c = s.pendientes.filter((h) => h.urgencia === 'critica').length; return `${c} crítica${c === 1 ? '' : 's'}`; })()}</small></div>
          <div class="pp-kpi pp-kpi--d"><span>Vencidas</span><b>${s.vencidas.length}</b><small>fuera de fecha compromiso</small></div>
        </div>
        <h2 class="pp-s">Resumen</h2>
        ${d.lectura.length ? `<ol class="pp-lec">${d.lectura.slice(0, 5).map((h) => `<li class="n${h.nivel}"><b>${esc(h.titulo)}</b><span>${esc(h.texto)}</span></li>`).join('')}</ol>` : '<p class="pp-ok">Sin pendientes graves en el periodo.</p>'}
        <h2 class="pp-s">Tendencia de ${modo === 'semana' ? 'las últimas 12 semanas' : 'los últimos 12 meses'}</h2>
        <div class="pp-chart" style="height:250px"><canvas data-c="tend"></canvas></div>
        <div class="pp-ley"><span><i style="background:${PAT.COL.nuevos}"></i>Nuevos</span><span><i style="background:${PAT.COL.cerrados}"></i>Cerrados</span><span><i class="ln" style="background:${PAT.COL.activas}"></i>Activas al cierre</span></div>
      </div>`);
    charts.push(['tend', PAT.cfg.tendencia(d, true)]);

    // 2 · Dónde y qué
    const hA = Math.max(150, Math.min(10, d.porArea.length) * 30 + 40), hC = Math.max(150, Math.min(10, d.porCat.length) * 30 + 40);
    pags.push(`<div class="pp-body">
      <h2 class="pp-s">¿Dónde se encontró?</h2><p class="pp-n">Hallazgos nuevos del periodo por área, separados por urgencia.</p>
      ${d.porArea.length ? `<div class="pp-chart" style="height:${hA}px"><canvas data-c="area"></canvas></div>${ley()}` : '<p class="pp-ok">Sin hallazgos nuevos.</p>'}
      <h2 class="pp-s">¿Qué tipo de hallazgo?</h2>
      ${d.porCat.length ? `<div class="pp-chart" style="height:${hC}px"><canvas data-c="cat"></canvas></div>${ley()}` : ''}
      <h2 class="pp-s">Antigüedad de las órdenes activas al cierre</h2><p class="pp-n">Cuántos días llevan abiertas las ${s.pendientes.length} órdenes que siguen activas.</p>
      <div class="pp-chart" style="height:${Math.max(170, 900 - hA - hC - 330)}px"><canvas data-c="ant"></canvas></div>${ley()}
    </div>`);
    if (d.porArea.length) charts.push(['area', PAT.cfg.porGrupo(d.porArea, true)]);
    if (d.porCat.length) charts.push(['cat', PAT.cfg.porGrupo(d.porCat, true)]);
    charts.push(['ant', PAT.cfg.antiguedad(d, true)]);

    // 3 · Órdenes activas por prioridad (varias páginas si hace falta)
    const venceAl = (h) => h.compromiso < s.corte;
    const act = [...s.pendientes].sort((a, b) => PAT.urgRank(a.urgencia) - PAT.urgRank(b.urgencia) || venceAl(b) - venceAl(a) || (a.compromiso < b.compromiso ? -1 : 1));
    const estCorte = (h) => (venceAl(h) ? ['danger', 'Vencida'] : h.inicio && h.inicio < s.corte ? ['info', 'En proceso'] : ['muted', 'Abierta']);
    const POR = 15;
    for (let i = 0; i < Math.max(1, Math.ceil(act.length / POR)); i++) {
      const l = act.slice(i * POR, (i + 1) * POR);
      pags.push(`<div class="pp-body">
        <h2 class="pp-s">Órdenes activas por prioridad${i ? ' (continuación)' : ''}</h2>
        ${i ? '' : `<p class="pp-n">${act.length} órdenes sin cerrar al cierre del periodo. Orden: urgencia, vencidas y fecha compromiso más cercana.</p>`}
        ${l.length ? `<table class="pp-t pp-t--ot"><thead><tr><th>#</th><th>Orden</th><th>Hallazgo</th><th>Urgencia</th><th>Responsable</th><th>Compromiso</th><th>Estado</th></tr></thead>
        <tbody>${l.map((h, k) => `<tr><td class="r">${i * POR + k + 1}</td><td class="nw"><b class="mono">${esc(h.id)}</b><small>${f.dateS(h.fecha)}</small></td><td><span class="pp-desc">${esc(h.descripcion)}</span><small>${esc(PAT.area(h.area).nombre)} · ${esc(PAT.equipo(h.equipo).nombre)}</small></td><td>${urgPill(h.urgencia)}</td><td>${esc(h.responsable)}</td><td class="mono">${f.dateS(h.compromiso)}</td><td><span class="pp-e pp-e--${estCorte(h)[0]}">${estCorte(h)[1]}</span></td></tr>`).join('')}</tbody></table>` : '<p class="pp-ok">No quedaron órdenes activas.</p>'}
      </div>`);
    }

    // 4 · Evidencia fotográfica
    const ev = d.evidencia.slice(0, 6);
    if (ev.length) pags.push(`<div class="pp-body">
      <h2 class="pp-s">Evidencia fotográfica</h2><p class="pp-n">Hallazgos del periodo, primero los más urgentes${d.evidencia.length > 6 ? ` (6 de ${d.evidencia.length})` : ''}.</p>
      <div class="pp-ev">${ev.map((h) => `<article class="pp-evc" style="--u:${PAT.urg(h.urgencia).color}"><div class="pp-evc__img"><img data-foto="${esc(h.fotos[0])}" alt=""></div>
        <div class="pp-evc__b"><div class="pp-evc__top"><b class="mono">${esc(h.id)}</b>${urgPill(h.urgencia)}<span class="pp-e pp-e--${estCls(h)}">${estTxt(h)}</span></div>
        <p>${esc(h.descripcion)}</p><small>${esc(PAT.area(h.area).nombre)} · ${esc(PAT.equipo(h.equipo).nombre)}</small>
        <div class="pp-evc__acc"><b>Acción:</b> ${esc(h.accion)}</div>
        <small>${esc(h.responsable)} · compromiso ${f.dateS(h.compromiso)}</small></div></article>`).join('')}</div>
    </div>`);

    // 5 · Desempeño, equipos y antes/después
    const ad = d.antesDespues.slice(0, 3);
    pags.push(`<div class="pp-body">
      <h2 class="pp-s">Desempeño por responsable</h2>
      <table class="pp-t"><thead><tr><th>Responsable</th><th class="r">Nuevas</th><th class="r">Cerradas</th><th class="r">A tiempo</th><th class="r">Días para cerrar</th><th class="r">Activas</th><th class="r">Vencidas</th></tr></thead>
      <tbody>${d.resp.slice(0, 9).map((r) => `<tr><td><b>${esc(r.n)}</b><small>${esc(r.puesto || '')}</small></td><td class="r mono">${r.nuevas}</td><td class="r mono">${r.cerradas}</td><td class="r mono">${r.aTiempo != null ? f.n(r.aTiempo) + ' %' : '—'}</td><td class="r mono">${r.dias != null ? f.n1(r.dias) : '—'}</td><td class="r mono">${r.activas}</td><td class="r mono ${r.vencidas ? 'v-d' : ''}">${r.vencidas}</td></tr>`).join('')}</tbody></table>
      <h2 class="pp-s">Equipos que más se repiten <small>(90 días)</small></h2>
      ${d.equipos.length ? `<table class="pp-t"><thead><tr><th>Equipo</th><th>Área</th><th class="r">Hallazgos</th><th>Lo más común</th><th class="r">Activas</th></tr></thead>
      <tbody>${d.equipos.slice(0, 6).map((e) => `<tr><td><b>${esc(e.n)}</b></td><td>${esc(e.area)}</td><td class="r"><span class="pp-bar"><span class="pp-bar__t"><i style="width:${e.total / d.equipos[0].total * 100}%;background:${e.total >= 4 ? '#B42318' : '#1F6AA5'}"></i></span><b class="mono">${e.total}</b></span></td><td>${esc(e.cat)}</td><td class="r mono">${e.abiertas}</td></tr>`).join('')}</tbody></table>` : '<p class="pp-ok">Ningún equipo repite hallazgos.</p>'}
      ${ad.length ? `<h2 class="pp-s">Antes y después</h2><div class="pp-ad">${ad.map((h) => `<figure><div class="pp-ad__f"><div><img data-foto="${esc(h.fotos[0])}" alt=""><span>Antes</span></div><div><img data-foto="${esc(h.cierre.fotos[0])}" alt=""><span class="ok">Después</span></div></div><figcaption><b class="mono">${esc(h.id)}</b> ${esc(h.descripcion.replace(/[.;].*$/, ''))}<small>Cerrada ${f.dateS(h.cierre.fecha)} por ${esc(h.cierre.por || h.responsable)}</small></figcaption></figure>`).join('')}</div>` : ''}
    </div>`);

    return { pags, charts, nombre: `NUTRIKOWI-Supervision-${modo === 'semana' ? `Semana-${num}-${p.ini.slice(0, 4)}` : p.ini.slice(0, 7)}.pdf`, sub: per, titulo };
  }

  // ------------------------------------------------------------------
  // Página de una orden de trabajo (para entregar e imprimir con firmas)
  // ------------------------------------------------------------------
  function paginaOrden(h) {
    const u = PAT.urg(h.urgencia);
    const fotos = h.fotos.slice(0, 3);
    return {
      pags: [`<div class="pp-ot" style="--u:${u.color}">
        <div class="pp-ot__band"><div><span>Orden de trabajo</span><b class="mono">${esc(h.id)}</b></div><div class="pp-ot__u">Urgencia ${esc(u.nombre.toLowerCase())}<small>${PAT.plazoTxt(u)}</small></div></div>
        <div class="pp-body">
          <h1 class="pp-ot__t">${esc(h.descripcion)}</h1>
          <div class="pp-ot__fotos pp-ot__fotos--${fotos.length}">${fotos.map((r) => `<div><img data-foto="${esc(r)}" alt=""></div>`).join('')}</div>
          <table class="pp-kv"><tbody>
            <tr><th>Área</th><td>${esc(PAT.area(h.area).nombre)}</td><th>Equipo</th><td>${esc(PAT.equipo(h.equipo).nombre)}</td></tr>
            <tr><th>Tipo</th><td>${esc(PAT.tipo(h.tipo).nombre)} · ${esc(PAT.cat(h.categoria).nombre)}</td><th>Fecha del hallazgo</th><td>${f.dt(h.fecha)}</td></tr>
            <tr><th>Responsable</th><td>${esc(h.responsable)}${PAT.resp(h.responsable).puesto ? ` · ${esc(PAT.resp(h.responsable).puesto)}` : ''}</td><th>Fecha compromiso</th><td><b>${f.date(h.compromiso)}</b></td></tr>
            <tr><th>Reportó</th><td>${esc(h.reporto || 'Jefe de Seguridad Industrial')}</td><th>Estado</th><td>${estTxt(h)}</td></tr>
          </tbody></table>
          <div class="pp-ot__acc"><b>Acción correctiva recomendada</b><p>${esc(h.accion)}</p></div>
          <div class="pp-ot__notas"><b>Trabajo realizado / material utilizado</b>${h.cierre && h.cierre.nota ? `<p>${esc(h.cierre.nota)}</p>` : '<i></i><i></i><i></i>'}</div>
          <div class="pp-firmas"><div><i></i><span>Realizó · ${esc(h.responsable)}</span></div><div><i></i><span>Verificó · Seguridad Industrial</span></div><div><i></i><span>Fecha de cierre</span></div></div>
        </div></div>`],
      charts: [], nombre: `NUTRIKOWI-${h.id}.pdf`, sub: `${h.id} · ${PAT.area(h.area).nombre}`, titulo: 'Orden de trabajo',
    };
  }

  // ------------------------------------------------------------------
  // Motor: HTML → imagen → PDF (lo usan también otros módulos con MP.pdfDoc)
  // doc: { pags:[html], charts:[[clave,cfg]], nombre, titulo, sub, pie?, portada? (la 1.ª página sin encabezado) }
  // ------------------------------------------------------------------
  const conPortada = (doc) => (doc.portada != null ? doc.portada : doc.titulo !== 'Orden de trabajo');
  const armar = (doc) => doc.pags.map((html, i) => `<section class="pp">${i === 0 && conPortada(doc) ? '' : head(doc.titulo, doc.sub)}${html}${foot(i + 1, doc.pags.length, doc.sub, doc.pie)}</section>`).join('');
  MP.pdfPortada = (k, titulo, per, autor) => `<div class="pp-cover"><img src="${logo()}" alt="" class="pp-cover__logo"><p class="pp-cover__k">${esc(k)}</p><h1>${esc(titulo)}</h1><p class="pp-cover__p">${esc(per)}</p><div class="pp-cover__m"><span>Generado el ${hoyTxt()}</span><span>Elaboró: ${esc(autor || 'Jefe de Seguridad Industrial')}</span></div></div>`;
  async function generar(doc, boton) {
    if (!window.jspdf || !window.html2canvas) { MP.toast('No se pudo generar el PDF', 'Faltan las librerías del generador.', 'warn'); return; }
    const txt = boton ? boton.innerHTML : '';
    if (boton) { boton.disabled = true; boton.innerHTML = '<span class="spin spin--btn" aria-hidden="true"></span>Generando PDF…'; }
    const st = etapa();
    const n = doc.pags.length;
    st.innerHTML = armar(doc);
    const charts = [];
    try {
      doc.charts.forEach(([k, cfg]) => { const cv = st.querySelector(`[data-c="${k}"]`); if (cv) charts.push(new Chart(cv, cfg)); });
      // Fotos
      await Promise.all([...st.querySelectorAll('img[data-foto]')].map(async (img) => { img.src = img.dataset.foto.startsWith('data:') ? img.dataset.foto : await PAT.fotos.get(img.dataset.foto); try { await img.decode(); } catch (e) { /* sin foto */ } }));
      await Promise.all([...st.querySelectorAll('img:not([data-foto])')].map((img) => img.decode().catch(() => {})));
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      const secs = [...st.querySelectorAll('.pp')];
      for (let i = 0; i < secs.length; i++) {
        const cv = await window.html2canvas(secs[i], { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true, width: W, height: H, windowWidth: W });
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }
      pdf.setProperties({ title: `${doc.titulo} · ${doc.sub}`, author: 'NUTRIKOWI · Seguridad Industrial', creator: 'Nutrikowi ERP' });
      pdf.save(doc.nombre);
      MP.ultimoPDF = PAT.ultimoPDF = { nombre: doc.nombre, paginas: n };
      MP.toast('PDF listo', `${doc.nombre} · ${n} página${n === 1 ? '' : 's'}.`);
    } catch (e) {
      console.warn(e);
      MP.toast('No se pudo generar el PDF', String(e.message || e), 'warn');
    } finally {
      charts.forEach((c) => c.destroy());
      st.innerHTML = '';
      if (boton) { boton.disabled = false; boton.innerHTML = txt; }
    }
  }

  MP.pdfDoc = generar;
  PAT.pdfReporte = (modo, off, boton) => generar(paginasReporte(modo, off), boton);
  PAT.pdfOrden = (id, boton) => { const h = PAT.store.state.ordenes.find((x) => x.id === id); return h ? generar(paginaOrden(h), boton) : Promise.resolve(); };
  // Para revisar el diseño sin descargar (pruebas)
  PAT._paginasReporte = paginasReporte; PAT._paginaOrden = paginaOrden;
  PAT._montar = MP.pdfMontar = function (doc) { const st = etapa(); st.classList.add('is-vis'); st.innerHTML = armar(doc); doc.charts.forEach(([k, cfg]) => { const cv = st.querySelector(`[data-c="${k}"]`); if (cv) new Chart(cv, cfg); }); st.querySelectorAll('img[data-foto]').forEach(async (img) => (img.src = await PAT.fotos.get(img.dataset.foto))); };
})();
