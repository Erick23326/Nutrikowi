/* ERP · Supervisión de patio: órdenes de trabajo (lista por prioridad y tablero), ficha de la
   orden con fotos, historial, avance y cierre con evidencia. */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;
  const F = { estado: 'activas', area: '', resp: '', urg: '', q: '', vista: 'lista' };

  const chipUrg = (id) => { const u = PAT.urg(id); return `<span class="pt-chip" style="--u:${u.color}">${MP.icon(u.icon)}${esc(u.nombre)}</span>`; };
  PAT.chipUrg = chipUrg;
  const chipEstado = (h) => h.estado === 'cerrada' ? MP.chip('ok', 'Cerrada', 'circle-check') : h.estado === 'proceso' ? MP.chip('info', 'En proceso', 'loader') : MP.chip('muted', 'Abierta', 'circle-dashed');
  PAT.chipEstado = chipEstado;
  const plazo = (h) => { const p = PAT.plazoTexto(h); return `<span class="pt-plazo pt-plazo--${p.c}">${MP.icon(p.c === 'danger' ? 'calendar-x-2' : p.c === 'ok' ? 'calendar-check-2' : 'calendar-clock')}${esc(p.t)}</span>`; };
  PAT.plazo = plazo;

  // Tarjetas con foto (últimos hallazgos, galerías)
  PAT.tarjetas = (l) => l.length ? `<div class="pt-cards">${l.map((h) => `<button type="button" class="pt-card" data-orden="${esc(h.id)}" style="--u:${PAT.urg(h.urgencia).color}">
      ${PAT.img(h.fotos[0], h.descripcion, 'pt-card__img')}
      <span class="pt-card__b"><span class="pt-card__top"><b class="mono">${esc(h.id)}</b>${chipUrg(h.urgencia)}</span>
      <span class="pt-card__d">${esc(h.descripcion)}</span>
      <span class="pt-card__m">${esc(PAT.area(h.area).nombre)} · ${f.dateS(h.fecha)}</span>
      <span class="pt-card__f">${chipEstado(h)}</span></span></button>`).join('')}</div>` : MP.empty('clipboard-list', 'Sin hallazgos', 'Registra el primero con la foto y la descripción.');

  // Clic en cualquier orden abre su ficha
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-orden]');
    if (o && !e.target.closest('[data-accion]')) { e.preventDefault(); PAT.fichaOrden(o.dataset.orden); }
  });
  document.addEventListener('keydown', (e) => { const o = e.target.closest && e.target.closest('tr[data-orden]'); if (o && e.key === 'Enter') PAT.fichaOrden(o.dataset.orden); });

  const filtrar = () => {
    const q = MP.norm(F.q);
    return PAT.store.state.ordenes.filter((h) => (F.estado === 'todas' || (F.estado === 'activas' && h.estado !== 'cerrada') || (F.estado === 'vencidas' && PAT.vencida(h)) || (F.estado === 'cerradas' && h.estado === 'cerrada'))
      && (!F.area || h.area === F.area) && (!F.resp || h.responsable === F.resp) && (!F.urg || h.urgencia === F.urg)
      && (!q || MP.norm(`${h.id} ${h.descripcion} ${h.accion} ${PAT.equipo(h.equipo).nombre} ${PAT.area(h.area).nombre} ${h.responsable}`).includes(q)))
      .sort(F.estado === 'cerradas' ? (a, b) => (a.cierre.fecha < b.cierre.fecha ? 1 : -1) : PAT.ordenar);
  };

  MP.views['patio-ordenes'] = {
    titulo: 'Órdenes de trabajo',
    render(main) {
      const st = PAT.store.state;
      const act = PAT.activas();
      const venc = act.filter(PAT.vencida), crit = act.filter((h) => h.urgencia === 'critica');
      const pronto = act.filter((h) => !PAT.vencida(h) && PAT.restante(h) < 48);
      const sem = PAT.periodo('semana', 0);
      const cerrSem = st.ordenes.filter((h) => h.estado === 'cerrada' && h.cierre.fecha >= sem.ini);
      const lista = filtrar();
      const resps = [...new Set(st.ordenes.map((h) => h.responsable))].sort((a, b) => a.localeCompare(b, 'es'));
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Órdenes de trabajo</h1><p class="lead">Cada hallazgo es una orden. Están ordenadas por prioridad: primero la urgencia, luego las vencidas y después la fecha compromiso más cercana.</p></div>
          <a class="btn btn--primary" href="#/patio">${MP.icon('clipboard-plus')}Registrar hallazgo</a></div>
        <div class="pt-kpis">
          <button type="button" class="pt-kpi" data-est="activas"><span class="pt-kpi__t">Activas</span><b class="num">${act.length}</b><span>${act.filter((h) => h.estado === 'proceso').length} en proceso</span></button>
          <button type="button" class="pt-kpi pt-kpi--danger" data-est="vencidas"><span class="pt-kpi__t">${MP.icon('calendar-x-2')}Vencidas</span><b class="num">${venc.length}</b><span>pasaron su fecha compromiso</span></button>
          <button type="button" class="pt-kpi pt-kpi--crit" data-urgk="critica"><span class="pt-kpi__t">${MP.icon('siren')}Críticas abiertas</span><b class="num">${crit.length}</b><span>${crit.length ? 'aislar y corregir hoy' : 'ninguna'}</span></button>
          <div class="pt-kpi pt-kpi--warn"><span class="pt-kpi__t">${MP.icon('calendar-clock')}Vencen en 48 h</span><b class="num">${pronto.length}</b><span>${pronto.slice(0, 2).map((h) => h.id).join(', ') || '—'}</span></div>
          <button type="button" class="pt-kpi pt-kpi--ok" data-est="cerradas"><span class="pt-kpi__t">${MP.icon('circle-check')}Cerradas esta semana</span><b class="num">${cerrSem.length}</b><span>${cerrSem.filter(PAT.aTiempo).length} a tiempo</span></button>
        </div>

        <div class="filtros pt-filtros" role="group" aria-label="Filtros">
          <div class="seg seg--sm" role="radiogroup" aria-label="Estado">${[['activas', 'Activas'], ['vencidas', 'Vencidas'], ['cerradas', 'Cerradas'], ['todas', 'Todas']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${F.estado === k ? ' is-on' : ''}" aria-checked="${F.estado === k}" data-estado="${k}">${t}</button>`).join('')}</div>
          <label class="sel"><span class="sr-only">Área</span><select id="f-area"><option value="">Todas las áreas</option>${st.listas.areas.map((a) => `<option value="${a.id}"${F.area === a.id ? ' selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></label>
          <label class="sel"><span class="sr-only">Responsable</span><select id="f-resp"><option value="">Todos los responsables</option>${resps.map((r) => `<option${F.resp === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
          <label class="sel"><span class="sr-only">Urgencia</span><select id="f-urg"><option value="">Toda urgencia</option>${st.urgencias.map((u) => `<option value="${u.id}"${F.urg === u.id ? ' selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select></label>
          <label class="sel sel--q">${MP.icon('search')}<span class="sr-only">Buscar</span><input id="f-q" type="search" placeholder="Buscar OT, equipo, texto…" value="${esc(F.q)}"></label>
          <div class="seg seg--sm pt-vista" role="radiogroup" aria-label="Vista">${[['lista', 'Lista', 'list'], ['tablero', 'Tablero', 'square-kanban']].map(([k, t, i]) => `<button type="button" role="radio" class="seg__b${F.vista === k ? ' is-on' : ''}" aria-checked="${F.vista === k}" data-vista="${k}">${MP.icon(i)}${t}</button>`).join('')}</div>
        </div>
        <p class="muted small pt-cuenta">${lista.length} ${lista.length === 1 ? 'orden' : 'órdenes'}${F.area || F.resp || F.urg || F.q ? ` · <button type="button" class="link" id="f-limpiar">Quitar filtros</button>` : ''}</p>
        <div id="ot-cont">${F.vista === 'tablero' ? tablero(lista) : tabla(lista)}</div>
      </section>`;
      MP.icons(main); PAT.pintarFotos(main);
      main.querySelectorAll('[data-estado]').forEach((b) => b.addEventListener('click', () => { F.estado = b.dataset.estado; MP.refresh(); }));
      main.querySelectorAll('[data-est]').forEach((b) => b.addEventListener('click', () => { F.estado = b.dataset.est; F.urg = ''; MP.refresh(); }));
      main.querySelectorAll('[data-urgk]').forEach((b) => b.addEventListener('click', () => { F.estado = 'activas'; F.urg = b.dataset.urgk; MP.refresh(); }));
      main.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => { F.vista = b.dataset.vista; MP.refresh(); }));
      main.querySelector('#f-area').addEventListener('change', (e) => { F.area = e.target.value; MP.refresh(); });
      main.querySelector('#f-resp').addEventListener('change', (e) => { F.resp = e.target.value; MP.refresh(); });
      main.querySelector('#f-urg').addEventListener('change', (e) => { F.urg = e.target.value; MP.refresh(); });
      let tq; main.querySelector('#f-q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; const c = main.querySelector('#ot-cont'); const l = filtrar(); c.innerHTML = F.vista === 'tablero' ? tablero(l) : tabla(l); main.querySelector('.pt-cuenta').firstChild.textContent = `${l.length} ${l.length === 1 ? 'orden' : 'órdenes'}`; MP.icons(c); PAT.pintarFotos(c); }, 180); });
      const fl = main.querySelector('#f-limpiar'); if (fl) fl.addEventListener('click', () => { F.area = F.resp = F.urg = F.q = ''; MP.refresh(); });
      main.querySelectorAll('[data-accion]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); accion(b.dataset.accion, b.dataset.id); }));
    },
  };

  function tabla(l) {
    if (!l.length) return MP.empty('circle-check', 'Nada con estos filtros', F.estado === 'vencidas' ? 'No hay órdenes vencidas. Buen trabajo.' : 'Cambia los filtros para ver otras órdenes.');
    let n = 0;
    return `<div class="tabla-wrap"><table class="tabla pt-tabla"><thead><tr><th scope="col" class="r">#</th><th scope="col">Orden</th><th scope="col">Hallazgo</th><th scope="col">Urgencia</th><th scope="col">Responsable</th><th scope="col">Plazo</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
      <tbody>${l.slice(0, 120).map((h) => `<tr data-orden="${esc(h.id)}" tabindex="0" class="${PAT.vencida(h) ? 'is-venc' : ''}" style="--u:${PAT.urg(h.urgencia).color}">
        <td class="r num pt-prio">${h.estado === 'cerrada' ? '' : ++n}</td>
        <td><span class="pt-ot">${PAT.img(h.fotos[0], '', 'pt-thumb')}<span><b class="mono">${esc(h.id)}</b><small class="muted">${f.dateS(h.fecha)}</small></span></span></td>
        <td class="pt-hz"><span class="pt-hz__d">${esc(h.descripcion)}</span><small class="muted">${MP.icon(PAT.cat(h.categoria).icon)}${esc(PAT.area(h.area).nombre)} · ${esc(PAT.equipo(h.equipo).nombre)}</small></td>
        <td>${chipUrg(h.urgencia)}</td>
        <td><span class="ent">${MP.avatar(h.responsable, 'avatar--sm')}<span class="small">${esc(h.responsable)}</span></span></td>
        <td>${plazo(h)}</td><td>${chipEstado(h)}</td>
        <td class="r">${h.estado === 'abierta' ? `<button type="button" class="btn btn--ghost btn--sm" data-accion="iniciar" data-id="${esc(h.id)}" title="Iniciar trabajo" aria-label="Iniciar trabajo de ${esc(h.id)}">${MP.icon('play')}</button>` : h.estado === 'proceso' ? `<button type="button" class="btn btn--ghost btn--sm" data-accion="cerrar" data-id="${esc(h.id)}" title="Cerrar con evidencia" aria-label="Cerrar ${esc(h.id)} con evidencia">${MP.icon('check-check')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${l.length > 120 ? `<p class="muted small">Se muestran 120 de ${l.length}. Usa los filtros para acotar.</p>` : ''}`;
  }

  function tablero(l) {
    const cols = [['abierta', 'Abiertas', 'circle-dashed'], ['proceso', 'En proceso', 'loader'], ['cerrada', 'Cerradas', 'circle-check']];
    return `<div class="pt-board">${cols.map(([k, t, i]) => {
      const c = l.filter((h) => h.estado === k);
      const ver = k === 'cerrada' ? c.slice(0, 12) : c;
      return `<section class="pt-col pt-col--${k}"><h2 class="pt-col__h">${MP.icon(i)}${t}<span class="num">${c.length}</span></h2>
        <div class="pt-col__l">${ver.map((h) => `<article class="pt-kcard${PAT.vencida(h) ? ' is-venc' : ''}" data-orden="${esc(h.id)}" tabindex="0" style="--u:${PAT.urg(h.urgencia).color}">
          ${PAT.img(h.fotos[0], '', 'pt-kcard__img')}
          <div class="pt-kcard__b"><div class="pt-card__top"><b class="mono">${esc(h.id)}</b>${chipUrg(h.urgencia)}</div>
          <p>${esc(h.descripcion)}</p><small class="muted">${esc(PAT.equipo(h.equipo).nombre)}</small>
          <div class="pt-kcard__f"><span class="ent">${MP.avatar(h.responsable, 'avatar--sm')}<span class="small">${esc(h.responsable.split(' ').slice(0, 2).join(' '))}</span></span>${plazo(h)}</div>
          ${k !== 'cerrada' ? `<button type="button" class="btn btn--ghost btn--sm pt-kcard__acc" data-accion="${k === 'abierta' ? 'iniciar' : 'cerrar'}" data-id="${esc(h.id)}">${MP.icon(k === 'abierta' ? 'play' : 'check-check')}${k === 'abierta' ? 'Iniciar trabajo' : 'Cerrar orden'}</button>` : ''}</div></article>`).join('') || `<p class="pt-col__v">Sin órdenes</p>`}
        ${k === 'cerrada' && c.length > 12 ? `<p class="muted small">y ${c.length - 12} más</p>` : ''}</div></section>`;
    }).join('')}</div>`;
  }

  function accion(a, id) {
    const h = PAT.store.state.ordenes.find((x) => x.id === id);
    if (a === 'iniciar') { PAT.iniciar(h); MP.toast(`${h.id} en proceso`, `${h.responsable} comenzó el trabajo.`); MP.refresh(); }
    if (a === 'cerrar') PAT.fichaOrden(id, 'cerrar');
  }

  // ------------------------------------------------------------------
  // Ficha de la orden
  // ------------------------------------------------------------------
  let cierreFotos = [];
  PAT.fichaOrden = function (id, modo) {
    const h = PAT.store.state.ordenes.find((x) => x.id === id);
    if (!h) return;
    const u = PAT.urg(h.urgencia), eq = PAT.equipo(h.equipo);
    const hist = PAT.historialEquipo(h.equipo, 180, h.id);
    const todas = [...h.fotos, ...(h.cierre ? h.cierre.fotos : [])];
    const icoEv = { alta: 'clipboard-plus', inicio: 'play', nota: 'message-square-text', cierre: 'circle-check', reabre: 'rotate-ccw', edicion: 'pencil', aprobada: 'badge-check' };
    cierreFotos = [];
    MP.openSheet(`
      <div class="pt-fi" style="--u:${u.color}">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <div class="pt-fi__head"><span class="mono pt-fi__id">${esc(h.id)}</span>${chipUrg(h.urgencia)}${chipEstado(h)}${plazo(h)}</div>
        <h2 class="pt-fi__t">${esc(h.descripcion)}</h2>
        <p class="pt-fi__m">${MP.icon('map-pin')}${esc(PAT.area(h.area).nombre)} · <b>${esc(eq.nombre)}</b> · ${MP.icon(PAT.cat(h.categoria).icon)}${esc(PAT.cat(h.categoria).nombre)} · ${esc(PAT.tipo(h.tipo).nombre)}</p>

        <div class="pt-gal">
          <div class="pt-gal__main" id="gal-main">${PAT.img(todas[0], 'Foto del hallazgo')}</div>
          ${todas.length > 1 ? `<div class="pt-gal__th">${todas.map((r, i) => `<button type="button" class="pt-gal__b${i === 0 ? ' is-on' : ''}" data-g="${i}" aria-label="Ver foto ${i + 1}${i >= h.fotos.length ? ' (evidencia de cierre)' : ''}">${PAT.img(r, '')}${i >= h.fotos.length ? `<span class="pt-gal__tag">${MP.icon('circle-check')}Cierre</span>` : ''}</button>`).join('')}</div>` : ''}
        </div>

        <dl class="pt-fi__dl">
          <div><dt>Hallazgo</dt><dd>${f.dt(h.fecha)}<small>Reportó ${esc(h.reporto || 'Jefe de Seguridad Industrial')}</small></dd></div>
          <div><dt>Responsable</dt><dd><span class="ent">${MP.avatar(h.responsable, 'avatar--sm')}<span>${esc(h.responsable)}<small>${esc(PAT.resp(h.responsable).puesto || '')}</small></span></span></dd></div>
          <div><dt>Fecha compromiso</dt><dd>${f.date(h.compromiso)}<small>${esc(u.nombre)}: ${PAT.plazoTxt(u).toLowerCase()}</small></dd></div>
          <div><dt>${h.estado === 'cerrada' ? 'Cerrada' : 'Días abierta'}</dt><dd>${h.estado === 'cerrada' ? `${f.dt(h.cierre.fecha)}<small>en ${PAT.tiempo(PAT.diasAbierta(h) * 24)}</small>` : `<span class="num">${f.n1(PAT.diasAbierta(h))}</span><small>desde el hallazgo</small>`}</dd></div>
        </dl>
        <div class="pt-fi__acc"><h3>${MP.icon('wrench')}Acción correctiva recomendada</h3><p>${esc(h.accion)}</p></div>

        <div class="pt-fi__btns" id="fi-btns">
          ${h.estado === 'abierta' ? `<button type="button" class="btn btn--primary" id="fi-ini">${MP.icon('play')}Iniciar trabajo</button>` : ''}
          ${h.estado !== 'cerrada' ? `<button type="button" class="btn ${h.estado === 'proceso' ? 'btn--primary' : 'btn--ghost'}" id="fi-cer">${MP.icon('check-check')}Cerrar con evidencia</button><button type="button" class="btn btn--ghost" id="fi-nota">${MP.icon('message-square-plus')}Agregar avance</button>` : `<button type="button" class="btn btn--ghost" id="fi-reab">${MP.icon('rotate-ccw')}Reabrir</button>`}
          <button type="button" class="btn btn--ghost" id="fi-pdf">${MP.icon('file-down')}Orden en PDF</button>
          <button type="button" class="btn btn--ghost" id="fi-ed">${MP.icon('pencil')}Corregir datos</button>
        </div>

        <form class="pt-cierre" id="fi-fcierre" hidden>
          <h3>${MP.icon('circle-check')}Cerrar la orden</h3>
          <p class="muted small">Sube la foto de cómo quedó. Es la prueba de que el riesgo se eliminó.</p>
          <div class="pt-fotos pt-fotos--sm" id="cie-fotos"></div>
          <label class="btn btn--ghost btn--sm pt-cam">${MP.icon('camera')}Agregar foto de evidencia<input type="file" accept="image/*" multiple id="cie-in" class="sr-only"></label>
          <label class="campo"><span>¿Qué se hizo?</span><textarea id="cie-nota" rows="2" maxlength="300" placeholder="Ej.: Se cambió el retén y se limpió el área."></textarea></label>
          <small class="err" id="cie-err"></small>
          <div class="alta__acc"><button type="button" class="btn btn--ghost" id="cie-cancel">Cancelar</button><button type="submit" class="btn btn--primary">${MP.icon('check')}Cerrar orden</button></div>
        </form>
        <form class="pt-cierre" id="fi-fnota" hidden>
          <label class="campo"><span>Avance o comentario</span><textarea id="nota-t" rows="2" maxlength="300" placeholder="Ej.: Se pidió el retén al proveedor; llega el jueves."></textarea></label>
          <div class="alta__acc"><button type="button" class="btn btn--ghost" id="nota-cancel">Cancelar</button><button type="submit" class="btn btn--primary">${MP.icon('save')}Guardar avance</button></div>
        </form>

        <section class="sec"><h3 class="h3">Historial de la orden</h3>
          <ol class="pt-tl">${[...h.eventos].reverse().map((e) => `<li class="pt-tl__it pt-tl__it--${e.t}">${MP.icon(icoEv[e.t] || 'dot')}<div><b>${f.dt(e.fecha)}</b><p>${esc(e.texto)}</p></div></li>`).join('')}</ol></section>

        ${hist.length ? `<section class="sec"><h3 class="h3">Otros hallazgos de ${esc(eq.nombre)} <span class="muted">(${hist.length} en 6 meses)</span></h3>
          <ul class="pt-mini">${hist.slice(0, 6).map((x) => `<li><button type="button" class="pt-mini__b" data-orden="${esc(x.id)}">${PAT.img(x.fotos[0], '', 'pt-thumb')}<span><b class="mono">${esc(x.id)}</b> · ${f.dateS(x.fecha)}<small>${esc(x.descripcion)}</small></span>${chipEstado(x)}</button></li>`).join('')}</ul></section>` : ''}
      </div>`, (d) => {
      PAT.pintarFotos(d);
      const main = d.querySelector('#gal-main');
      d.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
        d.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('is-on', x === b));
        main.innerHTML = PAT.img(todas[+b.dataset.g], 'Foto del hallazgo'); PAT.pintarFotos(main);
      }));
      const $ = (s) => d.querySelector(s);
      const re = () => { MP.refresh(); PAT.fichaOrden(h.id); };
      if ($('#fi-ini')) $('#fi-ini').addEventListener('click', () => { PAT.iniciar(h); MP.toast(`${h.id} en proceso`, `${h.responsable} comenzó el trabajo.`); re(); });
      if ($('#fi-reab')) $('#fi-reab').addEventListener('click', () => { PAT.reabrir(h, ''); MP.toast(`${h.id} reabierta`, 'Vuelve a la lista de activas.', 'info'); re(); });
      $('#fi-ed').addEventListener('click', () => PAT.editarOrden(h.id));
      $('#fi-pdf').addEventListener('click', (e) => PAT.pdfOrden(h.id, e.currentTarget));
      const fc = $('#fi-fcierre'), fn = $('#fi-fnota');
      const abrir = (form) => { [fc, fn].forEach((x) => (x.hidden = x !== form)); $('#fi-btns').hidden = !!form; if (form) { form.scrollIntoView({ block: 'center', behavior: 'smooth' }); form.querySelector('textarea').focus({ preventScroll: true }); } };
      if ($('#fi-cer')) $('#fi-cer').addEventListener('click', () => abrir(fc));
      if ($('#fi-nota')) $('#fi-nota').addEventListener('click', () => abrir(fn));
      $('#cie-cancel').addEventListener('click', () => { cierreFotos.forEach((r) => PAT.fotos.del(r)); cierreFotos = []; pintarCie(); abrir(null); });
      $('#nota-cancel').addEventListener('click', () => abrir(null));
      const pintarCie = () => { $('#cie-fotos').innerHTML = cierreFotos.map((r, i) => `<figure class="pt-foto">${PAT.img(r, `Evidencia ${i + 1}`)}<button type="button" class="pt-foto__x" data-q="${i}" aria-label="Quitar">${MP.icon('x')}</button></figure>`).join(''); MP.icons($('#cie-fotos')); PAT.pintarFotos($('#cie-fotos')); $('#cie-fotos').querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { PAT.fotos.del(cierreFotos.splice(+b.dataset.q, 1)[0]); pintarCie(); })); };
      $('#cie-in').addEventListener('change', async (e) => { for (const file of [...e.target.files].slice(0, 4)) { try { cierreFotos.push(await PAT.fotos.put(await PAT.comprimir(file))); } catch (x) { /* no imagen */ } } e.target.value = ''; $('#cie-err').textContent = ''; pintarCie(); });
      fc.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!cierreFotos.length) { $('#cie-err').textContent = 'Agrega al menos una foto de cómo quedó.'; return; }
        PAT.cerrar(h, { nota: $('#cie-nota').value.trim(), fotos: [...cierreFotos] }); cierreFotos = [];
        MP.toast(`${h.id} cerrada`, PAT.aTiempo(h) ? 'Se cerró dentro del plazo.' : 'Se cerró fuera del plazo; queda en el reporte.', PAT.aTiempo(h) ? 'ok' : 'warn'); re();
      });
      fn.addEventListener('submit', (e) => { e.preventDefault(); const t = $('#nota-t').value.trim(); if (!t) return; PAT.evento(h, 'nota', t); PAT.store.save(); MP.toast('Avance guardado', h.id); re(); });
      if (modo === 'cerrar' && $('#fi-cer')) abrir(fc);
    });
  };
})();
