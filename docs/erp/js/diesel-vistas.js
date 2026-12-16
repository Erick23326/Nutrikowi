/* ERP · Flejes y diésel: bitácora, unidades (registro individual), reportes semanal y mensual, y fichas. */
(function () {
  const MP = window.MP, DSL = MP.DSL, f = MP.f, esc = MP.esc;
  const aj = () => DSL.store.state.ajustes;
  const icoN = (n) => (n >= 3 ? 'octagon-alert' : n === 2 ? 'triangle-alert' : 'info');
  const chipN = (a) => !a || !a.alertas.length ? MP.chip('ok', 'Sin alertas', 'circle-check')
    : MP.chip(a.nivel >= 3 ? 'danger' : a.nivel === 2 ? 'warn' : 'info', a.alertas.length === 1 ? a.alertas[0].titulo : `${a.alertas.length} alertas`, icoN(a.nivel));
  const desvTxt = (d) => (d == null ? '<span class="muted">—</span>' : Math.abs(d) < 0.5 ? '<span>0 %</span>' : `<span class="${d <= -aj().graveRend ? 'v-danger' : d <= -aj().alertaRend ? 'v-warn' : d >= 8 ? 'v-info' : ''}">${d >= 0 ? '+' : '−'}${f.n(Math.abs(d))} %</span>`);
  const icoU = (u) => `<span class="cat__ico">${MP.icon(DSL.tipo(u.tipo).icon)}</span>`;

  // Tabla de cargas reutilizable (bitácora, ficha de unidad, últimas cargas)
  DSL.tablaCargas = function (lista, o = {}) {
    if (!lista.length) return MP.empty('fuel', 'Sin cargas', 'No hay cargas con estos filtros.');
    return `<div class="tabla-wrap${o.compacta ? ' tabla-wrap--auto' : ''}"><table class="tabla tabla--dsl"><thead><tr>
      <th scope="col">Fecha</th>${o.sinUnidad ? '' : '<th scope="col">Unidad</th>'}<th scope="col">Fleje anterior → nuevo</th><th scope="col">Actividad</th>
      <th scope="col" class="r">Litros</th><th scope="col" class="r">Lectura</th><th scope="col" class="r">Recorrido</th><th scope="col" class="r">Rendimiento</th><th scope="col" class="r">vs. normal</th>
      <th scope="col">Chofer</th>${o.compacta ? '' : '<th scope="col">Responsable</th>'}<th scope="col">Revisión</th></tr></thead><tbody>
      ${lista.map((c) => { const a = DSL.a(c) || {}; const u = DSL.unidad(c.unidad); const med = DSL.medidor(u); const malF = a.alertas && a.alertas.some((x) => x.codigo === 'fleje'); return `<tr data-carga="${esc(c.id)}" tabindex="0">
        <td class="num">${f.dt(c.fecha)}</td>
        ${o.sinUnidad ? '' : `<th scope="row"><span class="ent">${icoU(u)}<span><b class="mono">${esc(u.id)}</b> <small class="muted">${esc(u.desc)}</small></span></span></th>`}
        <td class="mono fl-cel"><span class="${malF ? 'v-danger' : 'muted'}">${esc(DSL.flejesTxt(c.flejesAnt))}</span> → ${esc(DSL.flejesTxt(c.flejes))}</td>
        <td>${esc(DSL.act(c.actividad).nombre)}</td>
        <td class="r num"><b>${f.n(c.litros)}</b></td>
        <td class="r num">${f.n(c.km)} ${med}</td>
        <td class="r num">${a.recorrido != null ? `${f.n(a.recorrido)} ${med}` : '<span class="muted">—</span>'}</td>
        <td class="r num">${DSL.rend(a.eff, med)}</td>
        <td class="r num">${desvTxt(a.desv)}</td>
        <td>${esc(c.chofer)}</td>${o.compacta ? '' : `<td>${esc(c.responsable || '')}</td>`}
        <td>${chipN(a)}${c.obs ? ` <span class="muted" title="${esc(c.obs)}">${MP.icon('message-square-text')}</span>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>`;
  };

  // Abrir ficha de carga desde cualquier tabla
  document.addEventListener('click', (e) => {
    const tr = e.target.closest && e.target.closest('tr[data-carga]');
    if (tr && !e.target.closest('a,button')) DSL.fichaCarga(tr.dataset.carga);
    const u = e.target.closest && e.target.closest('[data-unidad]');
    if (u) { e.preventDefault(); DSL.fichaUnidad(u.dataset.unidad); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-carga]')) DSL.fichaCarga(e.target.dataset.carga); });

  // ------------------------------------------------------------------
  // Bitácora de cargas
  // ------------------------------------------------------------------
  const BF = { unidad: '', solo: false, q: '', dias: '30' };
  MP.views['diesel-cargas'] = {
    titulo: 'Bitácora de cargas',
    render(main) {
      const st = DSL.store.state;
      const desde = BF.dias === 'todo' ? '' : MP.iso(new Date(MP.TODAY.getTime() - +BF.dias * 864e5));
      const q = MP.norm(BF.q);
      let lista = st.cargas.filter((c) => c.fecha >= desde && (!BF.unidad || c.unidad === BF.unidad));
      const conAlerta = lista.filter((c) => DSL.a(c).nivel >= 2).length;
      if (BF.solo) lista = lista.filter((c) => DSL.a(c).nivel >= 2);
      if (q) lista = lista.filter((c) => MP.norm([c.id, ...(c.flejes || []), ...(c.flejesAnt || []), c.chofer, c.responsable, c.obs, c.unidad].join(' ')).includes(q));
      lista.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      const s = DSL.resumen(lista);
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Bitácora de cargas</h1><p class="lead">Cada carga con su cadena de flejes, la lectura del tablero y el rendimiento contra lo normal de la unidad. Toca una carga para ver el detalle.</p></div>
          <a class="btn btn--primary" href="#/diesel">${MP.icon('plus')}Registrar carga</a></div>
        <div class="filtros" role="group" aria-label="Filtros">
          <div class="seg seg--sm" role="radiogroup" aria-label="Periodo">${[['7', '7 días'], ['30', '30 días'], ['90', '90 días'], ['todo', 'Todo']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${BF.dias === k ? ' is-on' : ''}" aria-checked="${BF.dias === k}" data-dias="${k}">${t}</button>`).join('')}</div>
          <label class="sel">${MP.icon('truck')}<select id="bf-u" aria-label="Unidad"><option value="">Todas las unidades</option>${st.unidades.map((u) => `<option value="${u.id}"${BF.unidad === u.id ? ' selected' : ''}>${esc(u.id)} · ${esc(u.desc)}</option>`).join('')}</select></label>
          <label class="sel cat__q">${MP.icon('search')}<input id="bf-q" type="search" placeholder="Fleje, chofer, observación…" value="${esc(BF.q)}" aria-label="Buscar"></label>
          <button type="button" class="seg__b chipbtn${BF.solo ? ' is-on' : ''}" id="bf-solo" aria-pressed="${BF.solo}">${MP.icon('triangle-alert')}Solo con alertas <b>${conAlerta}</b></button>
        </div>
        <p class="muted small bit__res">${f.n(lista.length)} cargas · ${f.n(s.litros)} L · ${f.money(s.costo)}</p>
        <div id="bf-tabla">${DSL.tablaCargas(lista.slice(0, 300))}</div>
        ${lista.length > 300 ? `<p class="muted small">Se muestran las 300 más recientes de ${f.n(lista.length)}.</p>` : ''}
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-dias]').forEach((b) => b.addEventListener('click', () => { BF.dias = b.dataset.dias; MP.refresh(); }));
      main.querySelector('#bf-u').addEventListener('change', (e) => { BF.unidad = e.target.value; MP.refresh(); });
      main.querySelector('#bf-solo').addEventListener('click', () => { BF.solo = !BF.solo; MP.refresh(); });
      let t; main.querySelector('#bf-q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { BF.q = e.target.value; MP.refresh(); const i = main.querySelector('#bf-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    },
  };

  // ------------------------------------------------------------------
  // Unidades: registro individual y catálogo
  // ------------------------------------------------------------------
  const UF = { form: null, err: '', baja: false };
  const spark = (vals, ref) => {
    const v = vals.filter((x) => x != null);
    if (v.length < 2) return '<svg class="spark" viewBox="0 0 120 32"></svg>';
    const mn = Math.min(...v, ref || Infinity) * 0.95, mx = Math.max(...v, ref || -Infinity) * 1.05;
    const X = (i) => (i / (v.length - 1)) * 118 + 1, Y = (y) => 31 - ((y - mn) / (mx - mn || 1)) * 30;
    return `<svg class="spark" viewBox="0 0 120 32" aria-hidden="true">${ref ? `<line x1="0" x2="120" y1="${Y(ref)}" y2="${Y(ref)}" stroke="#66727F" stroke-dasharray="3 3" stroke-width="1"/>` : ''}<polyline points="${v.map((y, i) => `${X(i)},${Y(y)}`).join(' ')}" fill="none" stroke="#EE7814" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${X(v.length - 1)}" cy="${Y(v[v.length - 1])}" r="2.6" fill="#EE7814"/></svg>`;
  };

  MP.views['diesel-unidades'] = {
    titulo: 'Unidades',
    render(main) {
      const st = DSL.store.state;
      const mes = DSL.periodo('mes', 0);
      const lista = st.unidades.filter((u) => UF.baja ? !u.activo : u.activo);
      const datos = lista.map((u) => {
        const todas = st.cargas.filter((c) => c.unidad === u.id).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
        const delMes = todas.filter((c) => c.fecha >= mes.ini && c.fecha < mes.fin);
        const r30 = DSL.resumen(todas.filter((c) => c.fecha >= MP.iso(new Date(MP.TODAY.getTime() - 30 * 864e5))));
        const normal = DSL.normal(u.id);
        const ult = todas[todas.length - 1];
        const alertas = todas.filter((c) => c.fecha >= MP.iso(new Date(MP.TODAY.getTime() - 30 * 864e5)) && DSL.a(c).nivel >= 2).length;
        const effs = todas.slice(-14).map((c) => DSL.a(c).eff);
        return { u, med: DSL.medidor(u), mes: DSL.resumen(delMes), r30, normal, ult, alertas, effs, desv: r30.eff && normal ? (r30.eff - normal) / normal * 100 : null };
      }).sort((a, b) => b.mes.litros - a.mes.litros);
      const totalMes = datos.reduce((s, d) => s + d.mes.litros, 0) || 1;
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Unidades</h1><p class="lead">El registro individual de cada unidad: cuánto diésel lleva en el mes, cómo rinde contra lo normal y cuál es el último fleje puesto. Ordenadas de la que más carga a la que menos.</p></div>
          <button type="button" class="btn btn--primary" id="u-add">${MP.icon('plus')}Agregar unidad</button></div>
        <div id="u-form">${UF.form ? formUnidad() : ''}</div>
        <div class="filtros"><div class="seg seg--sm" role="radiogroup" aria-label="Mostrar">${[[false, 'Activas'], [true, 'Dadas de baja']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${UF.baja === k ? ' is-on' : ''}" aria-checked="${UF.baja === k}" data-baja="${k}">${t}</button>`).join('')}</div>
          <span class="muted small">Litros y costo de ${mes.etiqueta.toLowerCase()} · rendimiento de los últimos 30 días</span></div>
        ${datos.length ? `<div class="ugrid">${datos.map((d) => `
          <article class="ucard${d.alertas ? ' has-alert' : ''}">
            <button type="button" class="ucard__main" data-unidad="${esc(d.u.id)}" aria-label="Abrir registro de ${esc(d.u.id)}">
              <header class="ucard__h"><span class="ucard__ico">${MP.icon(DSL.tipo(d.u.tipo).icon)}</span><span class="ucard__t"><b class="mono">${esc(d.u.id)}</b><small>${esc(d.u.desc)} · ${DSL.tipo(d.u.tipo).nombre}${d.u.placas ? ` · ${esc(d.u.placas)}` : ''}</small></span>
                ${d.alertas ? MP.chip('warn', `${d.alertas} alerta${d.alertas > 1 ? 's' : ''}`, 'triangle-alert') : d.u.nueva ? MP.chip('info', 'Nueva') : ''}</header>
              <div class="ucard__nums">
                <div><span>Litros del mes</span><b class="num">${f.n(d.mes.litros)}</b><i class="ucard__bar" style="--p:${(d.mes.litros / totalMes) * 100}%"></i><small>${f.n((d.mes.litros / totalMes) * 100)} % de la flotilla · ${f.money(d.mes.costo)}</small></div>
                <div><span>Rendimiento 30 días</span><b class="num">${DSL.rendCorto(d.r30.eff, d.med)} <small>${DSL.rendUnidad(d.med)}</small></b>${spark(d.effs.map((e) => (e ? (d.med === 'km' ? e : 1 / e) : null)), d.normal ? (d.med === 'km' ? d.normal : 1 / d.normal) : null)}<small>normal ${DSL.rend(d.normal, d.med)} · ${desvTxt(d.desv)}</small></div>
              </div>
              <footer class="ucard__f"><span>${MP.icon('tag')}<span class="mono">${d.ult ? esc(DSL.flejesTxt(d.ult.flejes)) : 'sin fleje'}</span></span><span>${MP.icon('gauge')}<span class="mono">${d.ult ? `${f.n(d.ult.km)} ${d.med}` : '—'}</span></span><span>${MP.icon('user-round')}${esc(d.u.chofer || 'Sin chofer asignado')}</span></footer>
            </button>
            <div class="ucard__acc"><button type="button" class="link" data-editar="${esc(d.u.id)}">${MP.icon('pencil')}Editar</button>${d.u.activo ? `<button type="button" class="link" data-baja-u="${esc(d.u.id)}">${MP.icon('circle-slash')}Dar de baja</button>` : `<button type="button" class="link" data-alta-u="${esc(d.u.id)}">${MP.icon('rotate-ccw')}Reactivar</button>`}</div>
          </article>`).join('')}</div>` : MP.empty('truck', UF.baja ? 'Ninguna unidad dada de baja' : 'Sin unidades', UF.baja ? 'Las unidades que des de baja aparecen aquí.' : 'Agrega la primera con el botón de arriba.')}
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-baja]').forEach((b) => b.addEventListener('click', () => { UF.baja = b.dataset.baja === 'true'; MP.refresh(); }));
      main.querySelector('#u-add').addEventListener('click', () => { UF.form = UF.form && !UF.form.id ? null : { id: null }; UF.err = ''; MP.refresh(); const i = main.querySelector('#uf-id'); if (i) i.focus(); });
      main.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => { UF.form = { id: b.dataset.editar }; UF.err = ''; MP.refresh(); window.scrollTo({ top: 0 }); }));
      main.querySelectorAll('[data-baja-u]').forEach((b) => b.addEventListener('click', () => { const u = DSL.unidad(b.dataset.bajaU); u.activo = false; u.baja = MP.iso(new Date()); DSL.store.save(); MP.toast(`${u.id} dada de baja`, 'Ya no aparece al registrar cargas. Su bitácora se conserva.', 'info'); MP.refresh(); }));
      main.querySelectorAll('[data-alta-u]').forEach((b) => b.addEventListener('click', () => { const u = DSL.unidad(b.dataset.altaU); u.activo = true; delete u.baja; DSL.store.save(); MP.toast(`${u.id} reactivada`, 'Vuelve a aparecer al registrar cargas.'); MP.refresh(); }));
      const fm = main.querySelector('#f-u');
      if (fm) {
        fm.querySelector('[data-cancel]').addEventListener('click', () => { UF.form = null; MP.refresh(); });
        fm.addEventListener('submit', (e) => {
          e.preventDefault();
          const g = (n) => fm.elements[n].value;
          if (UF.form.id) {
            const u = DSL.unidad(UF.form.id);
            if (!g('desc').trim()) { UF.err = 'Escribe marca y modelo.'; MP.refresh(); return; }
            Object.assign(u, { desc: g('desc').trim(), tipo: g('tipo'), placas: g('placas').trim().toUpperCase(), tanque: Math.max(0, +g('tanque') || 0), chofer: g('chofer').trim() });
            DSL.store.save(); MP.toast(`${u.id} actualizada`, 'Los cambios ya se ven en reportes.');
          } else {
            const r = DSL.altaUnidad({ id: g('id'), desc: g('desc'), tipo: g('tipo'), placas: g('placas'), tanque: g('tanque'), chofer: g('chofer') });
            if (r.error) { UF.err = r.error; MP.refresh(); return; }
            MP.toast(`Unidad ${r.unidad.id} dada de alta`, 'Su bitácora empieza con la primera carga que registres.');
          }
          UF.form = null; UF.err = ''; MP.refresh();
        });
      }
    },
  };

  function formUnidad() {
    const u = UF.form.id ? DSL.unidad(UF.form.id) : {};
    return `<form class="alta cat__form" id="f-u">
      <div class="alta__head">${MP.icon(u.id ? 'pencil' : 'truck')}<div><strong>${u.id ? `Editar ${esc(u.id)}` : 'Agregar unidad'}</strong><p>El tipo define si se mide por kilómetros o por horas de trabajo (montacargas, cargadores).</p></div></div>
      <div class="campos campos--3">
        <label class="campo"><span>Número económico</span><input name="id" id="uf-id" class="mono upper" maxlength="10" value="${esc(u.id || '')}" placeholder="U-12"${u.id ? ' disabled' : ''}></label>
        <label class="campo"><span>Marca y modelo</span><input name="desc" maxlength="40" value="${esc(u.desc || '')}" placeholder="Kenworth T370 2023"></label>
        <label class="campo"><span>Tipo</span><select name="tipo">${DSL.TIPOS.filter((t) => t.activo !== false || t.id === u.tipo).map((t) => `<option value="${t.id}"${u.tipo === t.id ? ' selected' : ''}>${t.nombre}${t.medidor === 'h' ? ' (horómetro)' : ''}</option>`).join('')}</select></label>
        <label class="campo"><span>Placas <em>si tiene</em></span><input name="placas" class="mono upper" maxlength="12" value="${esc(u.placas || '')}"></label>
        <label class="campo"><span>Capacidad del tanque</span><div class="unidad"><input name="tanque" class="mono" type="number" min="0" max="2000" value="${u.tanque || ''}"><b>L</b></div></label>
        <label class="campo"><span>Chofer asignado</span><input name="chofer" maxlength="60" value="${esc(u.chofer || '')}"></label>
      </div>
      <small class="err">${esc(UF.err)}</small>
      <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cancel>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('save')}${u.id ? 'Guardar' : 'Dar de alta'}</button></div>
    </form>`;
  }

  // ------------------------------------------------------------------
  // Ficha de una unidad: su bitácora individual
  // ------------------------------------------------------------------
  DSL.fichaUnidad = function (uid) {
    const st = DSL.store.state, u = DSL.unidad(uid), med = DSL.medidor(u);
    const todas = st.cargas.filter((c) => c.unidad === uid).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    const normal = DSL.normal(uid);
    const mes = DSL.resumen(DSL.enPeriodo(DSL.periodo('mes', 0)).filter((c) => c.unidad === uid));
    const mesAnt = DSL.resumen(DSL.enPeriodo(DSL.periodo('mes', 1)).filter((c) => c.unidad === uid));
    const r30 = DSL.resumen(todas.filter((c) => c.fecha >= MP.iso(new Date(MP.TODAY.getTime() - 30 * 864e5))));
    const tot = DSL.resumen(todas);
    const d30 = r30.eff && normal ? (r30.eff - normal) / normal * 100 : null;
    const ult = todas[todas.length - 1];
    // Por chofer en esta unidad
    const ch = new Map(); todas.forEach((c) => { const a = DSL.a(c); if (!ch.has(c.chofer)) ch.set(c.chofer, []); ch.get(c.chofer).push(c); });
    const choferes = [...ch.entries()].map(([n, l]) => ({ n, s: DSL.resumen(l) })).sort((a, b) => b.s.litros - a.s.litros);
    let lectura = `${u.id} lleva ${f.n(tot.litros)} L en ${tot.n} cargas registradas.`;
    if (d30 != null && d30 <= -aj().alertaRend) lectura += ` En los últimos 30 días rinde <b>${f.n(-d30)} % menos</b> de lo normal: unos ${f.n(r30.exceso)} L de más (${f.money(r30.exceso * aj().precioLitro)}).`;
    else if (d30 != null) lectura += ` En los últimos 30 días rinde dentro de lo normal (${desvTxt(d30)}).`;
    const flejesMal = todas.filter((c) => DSL.a(c).alertas.some((x) => x.codigo === 'fleje' || x.codigo === 'fleje-dup')).length;
    if (flejesMal) lectura += ` ${flejesMal} carga${flejesMal > 1 ? 's' : ''} con fleje que no cuadra.`;

    MP.openSheet(`
      <header class="ficha__head">
        <div class="ficha__ilus"><span class="ficha__ico">${MP.icon(DSL.tipo(u.tipo).icon)}</span></div>
        <div class="ficha__tit"><span class="muted small">${DSL.tipo(u.tipo).nombre}${u.placas ? ` · placas ${esc(u.placas)}` : ''} · tanque ${f.n(u.tanque)} L</span>
          <h2 id="sheet-title"><span class="mono">${esc(u.id)}</span> ${esc(u.desc)}</h2>
          <div class="det__chips">${MP.chip('muted', `Chofer asignado: ${u.chofer || '—'}`, 'user-round')}${ult ? MP.chip('muted', `${ult.flejes.length > 1 ? 'Flejes actuales' : 'Fleje actual'} ${DSL.flejesTxt(ult.flejes)}`, 'tag') : ''}${u.activo ? '' : MP.chip('muted', 'Dada de baja', 'circle-slash')}</div></div>
        <button class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button>
      </header>
      <p class="ficha__lectura">${lectura}</p>
      <div class="lectura lectura--ficha">
        <div><span>Litros este mes</span><b class="num">${f.n(mes.litros)}</b><small>mes pasado ${f.n(mesAnt.litros)}</small></div>
        <div><span>Costo este mes</span><b class="num">${f.money(mes.costo)}</b><small>${mes.n} cargas</small></div>
        <div><span>Rendimiento 30 días</span><b class="num ${d30 != null && d30 <= -aj().alertaRend ? 'v-warn' : ''}">${DSL.rend(r30.eff, med)}</b><small>normal ${DSL.rend(normal, med)}</small></div>
        <div><span>${med === 'km' ? 'Km' : 'Horas'} en 30 días</span><b class="num">${f.n(r30.recorrido)}</b><small>lectura actual ${ult ? f.n(ult.km) : '—'}</small></div>
      </div>
      <figure class="graf graf--sheet"><figcaption>Rendimiento de cada carga (${DSL.rendUnidad(med)})</figcaption><div class="graf__c"><canvas id="cv-u-rend"></canvas></div>
        <div class="leyenda"><span class="sw" style="--c:${MP.COL.brand}"></span>Cada carga <span class="sw" style="--c:rgba(35,119,74,.25)"></span>Rango normal (±${aj().alertaRend} %) <span class="sw" style="--c:${MP.COL.danger}"></span>Con alerta</div></figure>
      <figure class="graf graf--sheet"><figcaption>Litros por semana</figcaption><div class="graf__c"><canvas id="cv-u-sem"></canvas></div></figure>
      <section class="bloque"><h3>Quién la maneja</h3>
        <div class="tabla-wrap tabla-wrap--auto"><table class="tabla"><thead><tr><th scope="col">Chofer u operador</th><th scope="col" class="r">Cargas</th><th scope="col" class="r">Litros</th><th scope="col" class="r">Rendimiento</th><th scope="col" class="r">vs. normal</th></tr></thead>
        <tbody>${choferes.map(({ n, s }) => `<tr><th scope="row"><span class="ent">${MP.avatar(n, 'avatar--sm')}${esc(n)}</span></th><td class="r num">${s.n}</td><td class="r num">${f.n(s.litros)}</td><td class="r num">${DSL.rend(s.eff, med)}</td><td class="r num">${desvTxt(s.eff && normal ? (s.eff - normal) / normal * 100 : null)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="bloque"><h3>Bitácora individual</h3>${DSL.tablaCargas([...todas].reverse().slice(0, 40), { sinUnidad: true, compacta: true })}
        ${todas.length > 40 ? `<p class="muted small">Se muestran las 40 más recientes de ${todas.length}. <a class="link" href="#/diesel-cargas" data-close>Ver todas en la bitácora</a></p>` : ''}</section>`, (root) => {
      const pts = todas.map((c) => ({ c, a: DSL.a(c) })).filter((x) => x.a.eff);
      const v = (e) => (med === 'km' ? e : 1 / e);
      const ref = normal ? v(normal) : null;
      const tol = aj().alertaRend / 100;
      const lo = ref ? (med === 'km' ? ref * (1 - tol) : ref / (1 - tol)) : null, hi = ref ? (med === 'km' ? ref * (1 + tol) : ref / (1 + tol)) : null;
      MP.chart(root.querySelector('#cv-u-rend'), {
        type: 'line',
        data: { datasets: [
          ...(ref ? [{ data: pts.map((p) => ({ x: new Date(p.c.fecha).getTime(), y: Math.max(lo, hi) })), borderWidth: 0, pointRadius: 0, fill: '+1', backgroundColor: 'rgba(35,119,74,.12)' },
            { data: pts.map((p) => ({ x: new Date(p.c.fecha).getTime(), y: Math.min(lo, hi) })), borderWidth: 0, pointRadius: 0, fill: false }] : []),
          { data: pts.map((p) => ({ x: new Date(p.c.fecha).getTime(), y: v(p.a.eff), id: p.c.id })), borderColor: MP.COL.brand, borderWidth: 1.6, tension: 0.25,
            pointRadius: pts.map((p) => (p.a.nivel >= 2 ? 4.5 : 2.5)), pointBackgroundColor: pts.map((p) => (p.a.nivel >= 2 ? MP.COL.danger : MP.COL.brand)), pointBorderWidth: 0 },
        ] },
        options: { maintainAspectRatio: false, interaction: { mode: 'nearest', intersect: false }, scales: { x: { type: 'linear', min: pts.length ? new Date(pts[0].c.fecha).getTime() : undefined, max: pts.length ? new Date(pts[pts.length - 1].c.fecha).getTime() : undefined, ticks: { callback: (t) => f.dateS(t), maxTicksLimit: 7 }, grid: { display: false } }, y: { title: { display: true, text: DSL.rendUnidad(med) } } },
          plugins: { tooltip: { filter: (i) => i.datasetIndex === (ref ? 2 : 0), callbacks: { title: (i) => f.dt(i[0].parsed.x), label: (i) => `${f.n2(i.parsed.y)} ${DSL.rendUnidad(med)}` } } },
          onClick: (e, els) => { const el = els.find((x) => x.datasetIndex === (ref ? 2 : 0)); if (el) DSL.fichaCarga(pts[el.index].c.id); } },
      }, 'sheet');
      const sem = MP.semanas ? semanasDe(todas) : [];
      MP.chart(root.querySelector('#cv-u-sem'), {
        type: 'bar', data: { labels: sem.map((s) => f.dateS(s.k)), datasets: [{ data: sem.map((s) => s.l), backgroundColor: sem.map((s, i) => (i === sem.length - 1 ? MP.COL.brand : '#E9B27A')), borderRadius: 3 }] },
        options: { maintainAspectRatio: false, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } }, y: { title: { display: true, text: 'litros' } } }, plugins: { tooltip: { callbacks: { title: (i) => `Semana del ${i[0].label}`, label: (i) => `${f.n(i.parsed.y)} L` } } } },
      }, 'sheet');
    });
  };

  function semanasDe(lista, n = 16) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) { const p = DSL.periodo('semana', i); out.push({ k: p.ini, l: lista.filter((c) => c.fecha >= p.ini && c.fecha < p.fin).reduce((s, c) => s + c.litros, 0) }); }
    return out;
  }

  // ------------------------------------------------------------------
  // Detalle de una carga
  // ------------------------------------------------------------------
  DSL.fichaCarga = function (id) {
    const st = DSL.store.state, c = st.cargas.find((x) => x.id === id);
    if (!c) return;
    const a = DSL.a(c), u = DSL.unidad(c.unidad), med = DSL.medidor(u);
    const prev = a.prev;
    const N = (l) => (l || []).map(DSL.normFleje).sort().join('|');
    const okF = !prev || N(prev.flejes) === N(c.flejesAnt);
    const lst = (l, mal) => (l && l.length ? l.map((x) => `<b class="mono${mal && mal(x) ? ' v-danger' : ''}">${esc(x)}</b>`).join('') : '<b class="mono">—</b>');
    const dej = (prev && prev.flejes || []).map(DSL.normFleje), enc = (c.flejesAnt || []).map(DSL.normFleje);
    MP.openSheet(`
      <header class="ficha__head">
        <div class="ficha__ilus"><span class="ficha__ico">${MP.icon('fuel')}</span></div>
        <div class="ficha__tit"><span class="muted small">Carga <span class="mono">${esc(c.id)}</span> · ${f.dt(c.fecha)}</span>
          <h2 id="sheet-title">${f.n(c.litros)} L a la <button type="button" class="link link--h" data-unidad="${esc(u.id)}">${esc(u.id)}</button></h2>
          <div class="det__chips">${chipN(a)}${MP.chip('muted', DSL.act(c.actividad).nombre)}</div></div>
        <button class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button>
      </header>
      <section class="bloque"><h3>Cadena de flejes</h3>
        <ol class="cadena">
          <li class="cadena__it"><span class="muted small">Se dejó en la carga anterior${prev ? ` (${f.dateS(prev.fecha)})` : ''}</span>${lst(prev && prev.flejes, (x) => prev && !enc.includes(DSL.normFleje(x)))}</li>
          <li class="cadena__op ${okF ? 'is-ok' : 'is-mal'}">${MP.icon(okF ? 'equal' : 'equal-not')}</li>
          <li class="cadena__it ${okF ? '' : 'is-mal'}"><span class="muted small">Se encontró al cargar</span>${lst(c.flejesAnt, (x) => prev && !dej.includes(DSL.normFleje(x)))}</li>
          <li class="cadena__op">${MP.icon('arrow-right')}</li>
          <li class="cadena__it is-new"><span class="muted small">Se colocó</span>${lst(c.flejes)}</li>
        </ol></section>
      <div class="lectura lectura--ficha">
        <div><span>Lectura</span><b class="num">${f.n(c.km)} ${med}</b><small>anterior ${prev ? f.n(prev.km) : '—'}</small></div>
        <div><span>${med === 'km' ? 'Recorrido' : 'Horas'}</span><b class="num">${a.recorrido != null ? f.n(a.recorrido) : '—'}</b><small>desde la última carga</small></div>
        <div><span>Rendimiento</span><b class="num">${DSL.rend(a.eff, med)}</b><small>normal ${DSL.rend(a.ref, med)}</small></div>
        <div><span>Costo</span><b class="num">${f.money(c.litros * aj().precioLitro)}</b><small>${a.exceso > 1 ? `${f.n(a.exceso)} L de más` : 'a ' + f.money(aj().precioLitro) + '/L'}</small></div>
      </div>
      <section class="bloque"><h3>Alertas</h3>
        ${a.alertas.length ? `<ul class="hall">${a.alertas.map((h) => `<li class="hall__it n${h.nivel}">${MP.icon(icoN(h.nivel))}<div><strong>${esc(h.titulo)}</strong><p>${esc(h.detalle)}</p></div></li>`).join('')}</ul>` : `<p class="ok-line">${MP.icon('circle-check')}Fleje correcto, lectura coherente y rendimiento normal.</p>`}</section>
      <dl class="datos">
        <div><dt>Chofer u operador</dt><dd>${esc(c.chofer)}</dd></div>
        <div><dt>Responsable</dt><dd>${esc(c.responsable || '—')}</dd></div>
        <div><dt>Unidad</dt><dd>${esc(u.id)} · ${esc(u.desc)}</dd></div>
      </dl>
      <form class="bloque" id="f-obs"><label class="campo"><span>Observaciones</span><textarea name="obs" rows="3" maxlength="400">${esc(c.obs || '')}</textarea></label>
        <div class="cap__acc"><button class="btn btn--ghost" type="button" data-editar-carga="${esc(c.id)}">${MP.icon('pencil')}Corregir carga</button><button class="btn btn--ghost" type="submit">${MP.icon('save')}Guardar observaciones</button></div></form>
      ${c.modificado ? `<p class="muted small">Corregida el ${f.dt(c.modificado)}.</p>` : ''}`, (root) => {
      root.querySelector('[data-editar-carga]').addEventListener('click', () => DSL.editarCarga(c.id));
      root.querySelector('#f-obs').addEventListener('submit', (e) => { e.preventDefault(); c.obs = e.target.elements.obs.value.trim(); DSL.store.save(); MP.toast('Observaciones guardadas', c.id); MP.refresh(); });
    });
  };

  // ------------------------------------------------------------------
  // Reportes semanal y mensual
  // ------------------------------------------------------------------
  const R = { modo: 'semana', off: 0, orden: 'litros' };
  MP.views['diesel-reportes'] = {
    titulo: 'Reportes de diésel',
    render(main) {
      const st = DSL.store.state;
      const p = DSL.periodo(R.modo, R.off), pa = DSL.periodo(R.modo, R.off + 1);
      // Si el periodo va en curso se compara contra los mismos días del periodo anterior
      const corte = p.enCurso ? MP.iso(new Date(new Date(pa.ini).getTime() + (MP.TODAY.getTime() - new Date(p.ini).getTime()))) : pa.fin;
      const lista = DSL.enPeriodo(p), ant = st.cargas.filter((c) => c.fecha >= pa.ini && c.fecha < corte);
      const vsTxt = p.enCurso ? `mismos días ${R.modo === 'semana' ? 'de la semana' : 'del mes'} anterior` : `${R.modo === 'semana' ? 'semana' : 'mes'} anterior`;
      const s = DSL.resumen(lista), sa = DSL.resumen(ant);
      const primera = st.cargas.reduce((m, c) => (c.fecha < m ? c.fecha : m), '9999');
      const hayAnt = primera <= pa.ini;
      const hall = DSL.hallazgos(lista);
      const porU = st.unidades.map((u) => {
        const l = lista.filter((c) => c.unidad === u.id), la = ant.filter((c) => c.unidad === u.id);
        const r = DSL.resumen(l), normal = DSL.normal(u.id, p.ini) || DSL.normal(u.id);
        return { u, med: DSL.medidor(u), s: r, sa: DSL.resumen(la), normal, desv: r.eff && normal ? (r.eff - normal) / normal * 100 : null };
      }).filter((x) => x.s.n || x.sa.n);
      const orden = { litros: (a, b) => b.s.litros - a.s.litros, desv: (a, b) => (a.desv ?? 99) - (b.desv ?? 99), costo: (a, b) => b.s.costoExceso - a.s.costoExceso };
      porU.sort(orden[R.orden]);
      const max = Math.max(1, ...porU.map((x) => x.s.litros));
      // Actividad y choferes
      const act = new Map(); lista.forEach((c) => act.set(c.actividad, (act.get(c.actividad) || 0) + c.litros));
      const ch = new Map(); lista.forEach((c) => { if (!ch.has(c.chofer)) ch.set(c.chofer, []); ch.get(c.chofer).push(c); });
      const choferes = [...ch.entries()].map(([n, l]) => { const r = DSL.resumen(l); return { n, s: r, u: [...new Set(l.map((c) => c.unidad))] }; }).sort((a, b) => b.s.litros - a.s.litros);
      const delta = (v, va, inv) => { if (!hayAnt || !va) return ''; const d = (v - va) / va * 100; if (Math.abs(d) < 0.5) return '<span class="delta">igual que el anterior</span>'; const malo = inv ? d < 0 : d > 0; return `<span class="delta ${malo ? 'delta--mal' : 'delta--bien'}">${MP.icon(d > 0 ? 'trending-up' : 'trending-down')}${f.n(Math.abs(d))} % vs. ${vsTxt}</span>`; };

      main.innerHTML = `
      <section class="rep">
        <div class="pag__head"><div><h1>¿Qué unidades consumen más diésel?</h1><p class="lead">Reporte ${R.modo === 'semana' ? 'semanal' : 'mensual'} por unidad: litros, costo, rendimiento contra lo normal de cada una y flejes que no cuadran.</p></div></div>
        <div class="filtros" role="group" aria-label="Periodo del reporte">
          <div class="seg seg--sm" role="radiogroup" aria-label="Tipo de reporte">${[['semana', 'Semanal'], ['mes', 'Mensual']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${R.modo === k ? ' is-on' : ''}" aria-checked="${R.modo === k}" data-modo="${k}">${MP.icon(k === 'semana' ? 'calendar-range' : 'calendar')}${t}</button>`).join('')}</div>
          <div class="per"><button type="button" class="icon-btn" id="per-prev" aria-label="Periodo anterior">${MP.icon('chevron-left')}</button><strong class="per__t">${p.etiqueta}${p.enCurso ? ' <span class="chip chip--info">en curso</span>' : ''}</strong><button type="button" class="icon-btn" id="per-next" aria-label="Periodo siguiente"${R.off === 0 ? ' disabled' : ''}>${MP.icon('chevron-right')}</button></div>
          <button type="button" class="link" id="btn-print">${MP.icon('printer')}Imprimir</button>
        </div>
        ${!lista.length ? MP.empty('fuel', 'Sin cargas en este periodo', 'Cambia de semana o de mes.') : `
        <div class="cifras">
          <div class="cifra"><span class="cifra__t">Litros cargados</span><span class="cifra__v num">${f.n(s.litros)} <small>L</small></span><span class="cifra__s">${s.n} cargas en ${new Set(lista.map((c) => c.unidad)).size} unidades</span>${delta(s.litros, sa.litros)}</div>
          <div class="cifra"><span class="cifra__t">Costo</span><span class="cifra__v num">${f.money(s.costo)}</span><span class="cifra__s">a ${f.money(aj().precioLitro)} por litro</span>${delta(s.costo, sa.costo)}</div>
          <div class="cifra"><span class="cifra__t">Diésel de más</span><span class="cifra__v num v-danger">${f.n(s.exceso)} <small>L</small></span><span class="cifra__s">${f.money(s.costoExceso)} por rendir menos de lo normal</span></div>
          <div class="cifra"><span class="cifra__t">Flejes que no cuadran</span><span class="cifra__v num ${s.flejes ? 'v-danger' : ''}">${s.flejes}</span><span class="cifra__s">${s.alertas} carga${s.alertas === 1 ? '' : 's'} con alerta</span></div>
          <a class="cifra cifra--link" href="#/diesel-cargas">${MP.icon('list-checks')}<span><b>${s.n}</b> cargas en la bitácora</span>${MP.icon('arrow-right')}</a>
        </div>

        <section class="sec"><div class="sec__head"><h2>Lo que está pasando</h2><p>El sistema compara cada unidad contra su propio historial, revisa la cadena de flejes y cruza choferes entre unidades.</p></div>
          ${hall.length ? `<ol class="hz">${hall.slice(0, 6).map((h) => `<li class="hz__it n${h.nivel}"><span class="hz__ico">${MP.icon(h.icon)}</span><div class="hz__body"><strong>${esc(h.titulo)}</strong><p>${esc(h.texto)}</p></div>${h.ref ? `<button type="button" class="btn btn--ghost btn--sm" data-unidad="${esc(h.ref)}">Ver ${esc(h.ref)}</button>` : ''}</li>`).join('')}</ol>` : `<p class="ok-line">${MP.icon('circle-check')}Sin hallazgos: flejes en orden y rendimientos normales.</p>`}</section>

        <section class="sec"><div class="sec__head sec__head--row"><div><h2>Por unidad</h2><p>Toca una unidad para abrir su registro individual.</p></div>
          <div class="seg seg--sm" role="radiogroup" aria-label="Ordenar">${[['litros', 'Más litros'], ['desv', 'Peor rendimiento'], ['costo', 'Más diésel de más']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${R.orden === k ? ' is-on' : ''}" aria-checked="${R.orden === k}" data-orden="${k}">${t}</button>`).join('')}</div></div>
          <div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--rep"><thead><tr><th scope="col">Unidad</th><th scope="col">Litros</th><th scope="col" class="r">Cargas</th><th scope="col" class="r">Recorrido</th><th scope="col" class="r">Rendimiento</th><th scope="col" class="r">Su normal</th><th scope="col" class="r">Variación</th><th scope="col" class="r">Diésel de más</th><th scope="col" class="r">Costo</th><th scope="col" class="r">Alertas</th></tr></thead>
          <tbody>${porU.map((x) => `<tr data-unidad="${esc(x.u.id)}" tabindex="0">
            <th scope="row"><span class="ent">${icoU(x.u)}<span><b class="mono">${esc(x.u.id)}</b> <small class="muted">${esc(x.u.desc)}</small></span></span></th>
            <td><span class="lbar"><i style="--p:${(x.s.litros / max) * 100}%;--c:${x.desv != null && x.desv <= -aj().alertaRend ? MP.COL.danger : MP.COL.brand}"></i><b class="num">${f.n(x.s.litros)}</b></span>${hayAnt && x.sa.litros ? `<small class="muted num" title="Litros en ${vsTxt}"> ant. ${f.n(x.sa.litros)}</small>` : ''}</td>
            <td class="r num">${x.s.n}</td><td class="r num">${x.s.recorrido ? `${f.n(x.s.recorrido)} ${x.med}` : '—'}</td>
            <td class="r num">${DSL.rend(x.s.eff, x.med)}</td><td class="r num muted">${DSL.rend(x.normal, x.med)}</td><td class="r num">${desvTxt(x.desv)}</td>
            <td class="r num">${x.s.exceso > 1 ? `<span class="v-danger">${f.n(x.s.exceso)} L</span>` : '<span class="muted">—</span>'}</td>
            <td class="r num">${f.money(x.s.costo)}</td><td class="r num">${x.s.alertas ? `<span class="v-warn">${x.s.alertas}</span>` : '<span class="muted">0</span>'}</td></tr>`).join('')}</tbody></table></div></section>

        <section class="sec"><div class="sec__head"><h2>Tendencia</h2><p>Litros de las últimas 12 ${R.modo === 'semana' ? 'semanas' : 'meses'} por tipo de unidad. Toca una barra para ver ese periodo.</p></div>
          <figure class="graf graf--tall"><figcaption>Litros por ${R.modo === 'semana' ? 'semana' : 'mes'}</figcaption><div class="graf__c"><canvas id="cv-tend"></canvas></div><div class="leyenda" id="ley-tend"></div></figure></section>

        <div class="dos sec">
          <figure class="graf"><figcaption>Litros por actividad</figcaption><div class="graf__c"><canvas id="cv-act"></canvas></div></figure>
          <section><div class="sec__head"><h2 class="h3">Por chofer u operador</h2><p>Rendimiento comparado con lo normal de cada unidad que manejó.</p></div>
            <div class="tabla-wrap tabla-wrap--auto"><table class="tabla"><thead><tr><th scope="col">Chofer</th><th scope="col">Unidades</th><th scope="col" class="r">Litros</th><th scope="col" class="r">vs. normal</th></tr></thead>
            <tbody>${choferes.map((c) => `<tr><th scope="row"><span class="ent">${MP.avatar(c.n, 'avatar--sm')}${esc(c.n)}</span></th><td class="mono small">${c.u.join(', ')}</td><td class="r num">${f.n(c.s.litros)}</td><td class="r num">${desvTxt(c.s.desv)}</td></tr>`).join('')}</tbody></table></div></section>
        </div>`}
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { R.modo = b.dataset.modo; R.off = 0; MP.refresh(); }));
      main.querySelectorAll('[data-orden]').forEach((b) => b.addEventListener('click', () => { R.orden = b.dataset.orden; MP.refresh(); }));
      main.querySelector('#per-prev').addEventListener('click', () => { R.off++; MP.refresh(); });
      main.querySelector('#per-next').addEventListener('click', () => { if (R.off > 0) { R.off--; MP.refresh(); } });
      main.querySelector('#btn-print').addEventListener('click', () => window.print());
      main.querySelectorAll('tr[data-unidad]').forEach((tr) => tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') DSL.fichaUnidad(tr.dataset.unidad); }));
      if (!lista.length) return;

      // Tendencia por tipo de unidad (apilada)
      const pers = []; for (let i = R.off + 11; i >= R.off; i--) pers.push({ i, p: DSL.periodo(R.modo, i) });
      const tipos = DSL.TIPOS.filter((t) => st.unidades.some((u) => u.tipo === t.id));
      const pal = ['#B4560B', '#EE7814', '#F2A65A', '#2F5D7C', '#6E93AE', '#A7BFD0', '#8C857A'];
      MP.chart(main.querySelector('#cv-tend'), {
        type: 'bar',
        data: { labels: pers.map((x) => x.p.corto), datasets: tipos.map((t, k) => ({ label: t.nombre, data: pers.map((x) => DSL.enPeriodo(x.p).filter((c) => DSL.unidad(c.unidad).tipo === t.id).reduce((s2, c) => s2 + c.litros, 0)), backgroundColor: pal[k % pal.length], borderColor: '#fff', borderWidth: { top: 1 }, stack: 's' })) },
        options: { maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, title: { display: true, text: 'litros' } } },
          plugins: { tooltip: { mode: 'index', callbacks: { label: (i) => `${i.dataset.label}: ${f.n(i.parsed.y)} L`, footer: (it) => `Total: ${f.n(it.reduce((a, b) => a + b.parsed.y, 0))} L` } } },
          onClick: (e, els) => { if (els[0]) { R.off = pers[els[0].index].i; MP.refresh(); } } },
      });
      main.querySelector('#ley-tend').innerHTML = tipos.map((t, k) => `<span class="sw" style="--c:${pal[k % pal.length]}"></span>${esc(t.nombre)}`).join(' ');
      const acts = [...act.entries()].sort((a, b) => b[1] - a[1]);
      MP.chart(main.querySelector('#cv-act'), {
        type: 'bar', data: { labels: acts.map(([k]) => DSL.act(k).nombre), datasets: [{ data: acts.map(([, v]) => v), backgroundColor: MP.COL.steel, borderRadius: 3 }] },
        options: { indexAxis: 'y', maintainAspectRatio: false, scales: { x: { title: { display: true, text: 'litros' } }, y: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: (i) => `${f.n(i.parsed.x)} L · ${f.n(i.parsed.x / s.litros * 100)} %` } } } },
      });
    },
  };
})();
