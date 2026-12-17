/* ERP · Capacitación: calendario mensual con sesiones y vencimientos, y vista de agenda. */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  const C = { mes: null, sel: null, vista: 'mes', curso: '', grupo: '', venc: true };
  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function eventos(a, b) {
    const st = CAP.store.state;
    const ses = st.sesiones.filter((s) => s.fecha >= a && s.fecha <= b && (!C.curso || s.curso === C.curso)
      && (!C.grupo || s.participantes.some((tid) => CAP.trab(tid).grupo === C.grupo)));
    const ven = C.venc ? CAP.vencimientos(a, b).filter((v) => (!C.curso || v.c.id === C.curso) && (!C.grupo || v.t.grupo === C.grupo)) : [];
    const porDia = new Map();
    const add = (d, k, x) => { if (!porDia.has(d)) porDia.set(d, { s: [], v: [] }); porDia.get(d)[k].push(x); };
    ses.forEach((s) => add(s.fecha, 's', s));
    ven.forEach((v) => add(v.r.vence, 'v', v));
    porDia.forEach((x) => x.s.sort((p, q) => (p.hora < q.hora ? -1 : 1)));
    return porDia;
  }
  const corto = (c) => { const n = c.nombre.replace(/\s*\(.*\)$/, ''); return n.length > 26 ? n.slice(0, 25) + '…' : n; };

  function panelDia(dia, ev) {
    const x = ev.get(dia) || { s: [], v: [] };
    const d = CAP.deDia(dia);
    return `<div class="kp-dia">
      <h3>${['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}${dia === CAP.hoy() ? ' <span class="kp-hoy">Hoy</span>' : ''}</h3>
      ${x.s.length ? `<ul class="kp-prox">${x.s.map((s) => { const c = CAP.curso(s.curso); return `<li data-ses="${esc(s.id)}" tabindex="0" class="is-${s.estado}">${CAP.icoCurso(c)}<span><b>${esc(c.nombre)}</b><small>${esc(s.hora)} · ${esc(s.lugar)} · ${esc(s.instructor)}</small></span><span class="kp-prox__n">${MP.icon('users')}${s.estado === 'realizada' ? s.asistentes.length : s.participantes.length}</span>${CAP.chipSes(s)}</li>`; }).join('')}</ul>` : '<p class="muted small">Sin sesiones este día.</p>'}
      ${x.v.length ? `<h4>${MP.icon('calendar-clock')}Vencen este día (${x.v.length})</h4><ul class="kp-vlist">${x.v.map((v) => `<li data-trab="${esc(v.t.id)}" tabindex="0">${MP.avatar(v.t.nombre, 'avatar--sm')}<span><b>${esc(v.t.nombre)}</b><small>${esc(v.c.nombre)}</small></span>${v.prog ? `<span class="kp-st kp-st--prog">${MP.icon(CAP.PROG.icon)}${f.dateS(v.prog.fecha)}</span>` : `<span class="kp-st kp-st--porvencer">${MP.icon('calendar-clock')}Sin programar</span>`}</li>`).join('')}</ul>` : ''}
      <a class="btn btn--ghost btn--sm" href="#/cap-registro?f=${dia}">${MP.icon('calendar-plus')}Programar este día</a>
    </div>`;
  }

  MP.views['cap-calendario'] = {
    titulo: 'Calendario',
    render(main) {
      const hoy = CAP.hoy();
      if (!C.mes) C.mes = hoy.slice(0, 7);
      if (!C.sel) C.sel = hoy;
      const [y, m] = C.mes.split('-').map(Number);
      const primero = new Date(y, m - 1, 1);
      const ini = new Date(primero); ini.setDate(1 - ((primero.getDay() + 6) % 7));
      const celdas = []; for (let i = 0; i < 42; i++) { const d = new Date(ini); d.setDate(ini.getDate() + i); celdas.push(d); }
      while (celdas.length > 35 && celdas[celdas.length - 7].getMonth() !== m - 1) celdas.splice(-7);
      const a = CAP.dia(celdas[0]), b = CAP.dia(celdas[celdas.length - 1]);
      const ev = eventos(a, b);
      const st = CAP.store.state;
      const delMes = [...ev.entries()].filter(([k]) => k.slice(0, 7) === C.mes);
      const sMes = delMes.reduce((t, [, x]) => t + x.s.filter((s) => s.estado !== 'cancelada').length, 0);
      const vMes = delMes.reduce((t, [, x]) => t + x.v.length, 0);
      const ag = C.vista === 'agenda' ? eventos(hoy, CAP.masDias(hoy, 90)) : null;
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>Calendario de capacitación</h1><p class="lead">Sesiones programadas y realizadas, y el día en que vence cada curso. Toca un día para ver el detalle.</p></div>
          <a class="btn btn--primary" href="#/cap-registro">${MP.icon('calendar-plus')}Programar sesión</a></div>
        <div class="filtros kp-filtros">
          <div class="seg seg--sm" role="radiogroup" aria-label="Vista">${[['mes', 'Mes', 'calendar-days'], ['agenda', 'Agenda', 'list']].map(([k, t, i]) => `<button type="button" role="radio" class="seg__b${C.vista === k ? ' is-on' : ''}" aria-checked="${C.vista === k}" data-v="${k}">${MP.icon(i)}${t}</button>`).join('')}</div>
          <label class="sel"><span class="sr-only">Curso</span><select id="c-curso"><option value="">Todos los cursos</option>${st.cursos.map((c) => `<option value="${esc(c.id)}"${C.curso === c.id ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
          <label class="sel"><span class="sr-only">Grupo</span><select id="c-grupo"><option value="">Todos los grupos</option>${st.listas.grupos.map((g) => `<option value="${esc(g.id)}"${C.grupo === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>
          <label class="kp-switch"><input type="checkbox" id="c-venc"${C.venc ? ' checked' : ''}><span>Mostrar vencimientos</span></label>
        </div>
        ${C.vista === 'mes' ? `
        <div class="kp-cal-wrap">
          <div class="kp-cal">
            <div class="kp-cal__bar">
              <button type="button" class="icon-btn" id="c-prev" aria-label="Mes anterior">${MP.icon('chevron-left')}</button>
              <h2>${MESES[m - 1].replace(/^\w/, (c) => c.toUpperCase())} ${y}</h2>
              <button type="button" class="icon-btn" id="c-next" aria-label="Mes siguiente">${MP.icon('chevron-right')}</button>
              <button type="button" class="btn btn--ghost btn--sm" id="c-hoy">Hoy</button>
              <span class="kp-cal__res">${sMes} sesion${sMes === 1 ? '' : 'es'} · ${vMes} vencimiento${vMes === 1 ? '' : 's'}</span>
            </div>
            <div class="kp-cal__g" role="grid" aria-label="Calendario de ${MESES[m - 1]} ${y}">
              ${DIAS.map((d) => `<div class="kp-cal__dh" role="columnheader">${d}</div>`).join('')}
              ${celdas.map((d) => { const k = CAP.dia(d); const x = ev.get(k) || { s: [], v: [] }; const fuera = d.getMonth() !== m - 1;
                return `<button type="button" role="gridcell" class="kp-cal__d${fuera ? ' is-fuera' : ''}${k === hoy ? ' is-hoy' : ''}${k === C.sel ? ' is-sel' : ''}${d.getDay() === 0 || d.getDay() === 6 ? ' is-fin' : ''}" data-d="${k}" aria-label="${d.getDate()} de ${MESES[d.getMonth()]}: ${x.s.length} sesiones, ${x.v.length} vencimientos">
                  <span class="kp-cal__n">${d.getDate()}</span>
                  ${x.s.slice(0, 3).map((s) => `<span class="kp-ev kp-ev--${s.estado}${s.estado === 'programada' && s.fecha < hoy ? ' kp-ev--tarde' : ''}">${MP.icon(CAP.curso(s.curso).icon || 'graduation-cap')}<span>${esc(corto(CAP.curso(s.curso)))}</span></span>`).join('')}
                  ${x.s.length > 3 ? `<span class="kp-ev kp-ev--mas">+${x.s.length - 3} más</span>` : ''}
                  ${x.v.length ? `<span class="kp-ev kp-ev--venc">${MP.icon('calendar-clock')}${x.v.length} vence${x.v.length === 1 ? '' : 'n'}</span>` : ''}
                </button>`; }).join('')}
            </div>
            <div class="leyenda kp-ley"><span><i class="sw" style="background:${CAP.PROG.color}"></i>Programada</span><span><i class="sw" style="background:${CAP.EST.vigente.color}"></i>Realizada</span><span><i class="sw" style="background:#A9B1BA"></i>Cancelada</span><span><i class="sw" style="background:${CAP.EST.porvencer.color}"></i>Vencimiento</span><span><i class="sw" style="background:#9A5D00"></i>Falta pasar lista</span></div>
          </div>
          <aside class="kp-cal__side" id="c-side">${panelDia(C.sel, eventos(C.sel, C.sel))}</aside>
        </div>` : `
        <div class="kp-agenda">${(() => {
          const dias = [...ag.keys()].sort();
          if (!dias.length) return MP.empty('calendar', 'Nada en los próximos 90 días', 'Programa una sesión para verla aquí.');
          let semAnt = '';
          return dias.map((k) => { const x = ag.get(k); const d = CAP.deDia(k); const lun = new Date(d); lun.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const sk = CAP.dia(lun);
            const h = sk !== semAnt ? `<h3 class="kp-agenda__sem">Semana del ${lun.getDate()} de ${MESES[lun.getMonth()]}</h3>` : ''; semAnt = sk;
            return `${h}<div class="kp-agenda__d">${CAP.fechaBloque(k)}<div>
              ${x.s.map((s) => { const c = CAP.curso(s.curso); return `<div class="kp-agenda__it is-${s.estado}" data-ses="${esc(s.id)}" tabindex="0">${CAP.icoCurso(c)}<span><b>${esc(c.nombre)}</b><small>${esc(s.hora)} · ${esc(s.lugar)} · ${s.participantes.length} convocados</small></span>${CAP.chipSes(s)}</div>`; }).join('')}
              ${x.v.length ? `<div class="kp-agenda__v">${MP.icon('calendar-clock')}<span><b>Vencen ${x.v.length}:</b> ${x.v.map((v) => `<button type="button" class="link" data-trab="${esc(v.t.id)}">${esc(v.t.nombre.split(' ').slice(0, 2).join(' '))}</button> (${esc(corto(v.c))}${v.prog ? ', programado' : ''})`).join(', ')}</span></div>` : ''}
            </div></div>`; }).join('');
        })()}</div>`}
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { C.vista = b.dataset.v; MP.refresh(); }));
      main.querySelector('#c-curso').addEventListener('change', (e) => { C.curso = e.target.value; MP.refresh(); });
      main.querySelector('#c-grupo').addEventListener('change', (e) => { C.grupo = e.target.value; MP.refresh(); });
      main.querySelector('#c-venc').addEventListener('change', (e) => { C.venc = e.target.checked; MP.refresh(); });
      if (C.vista !== 'mes') return;
      const mover = (n) => { const d = new Date(y, m - 1 + n, 1); C.mes = CAP.dia(d).slice(0, 7); MP.refresh(); };
      main.querySelector('#c-prev').addEventListener('click', () => mover(-1));
      main.querySelector('#c-next').addEventListener('click', () => mover(1));
      main.querySelector('#c-hoy').addEventListener('click', () => { C.mes = hoy.slice(0, 7); C.sel = hoy; MP.refresh(); });
      main.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        C.sel = b.dataset.d;
        if (C.sel.slice(0, 7) !== C.mes) { C.mes = C.sel.slice(0, 7); MP.refresh(); return; }
        main.querySelectorAll('.kp-cal__d.is-sel').forEach((x) => x.classList.remove('is-sel')); b.classList.add('is-sel');
        const side = main.querySelector('#c-side'); side.innerHTML = panelDia(C.sel, eventos(C.sel, C.sel)); MP.icons(side);
        if (window.matchMedia('(max-width: 900px)').matches) side.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }));
    },
  };
})();
