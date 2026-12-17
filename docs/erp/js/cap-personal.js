/* ERP · Capacitación: padrón de trabajadores (alta, importación desde Excel, kardex),
   matriz de cursos por persona y catálogo de grupos y puestos. */
(function () {
  const MP = window.MP, CAP = MP.CAP, f = MP.f, esc = MP.esc;
  const F = { tab: 'trab', q: '', g: '', e: '', mg: '' };

  const filtrar = () => {
    const st = CAP.store.state;
    const q = MP.norm(F.q);
    const base = F.e === 'bajas' ? st.trabajadores.filter((t) => t.activo === false) : CAP.activos();
    return base.filter((t) => (!F.g || t.grupo === F.g) && (!q || MP.norm(`${t.nombre} ${t.num} ${CAP.puesto(t.puesto).nombre}`).includes(q)))
      .map((t) => { const r = CAP.resumenTrab(t); return { t, n: r.n, sig: CAP.siguiente(t) }; })
      .filter((x) => !F.e || F.e === 'bajas' || (F.e === 'vencido' && x.n.vencido) || (F.e === 'pendiente' && x.n.pendiente) || (F.e === 'atencion' && (x.n.vencido || x.n.pendiente)) || (F.e === 'aldia' && !x.sig.length) || (F.e === 'nuevos' && CAP.diasEntre(x.t.ingreso, CAP.hoy()) <= 60))
      .sort((a, b) => (F.e ? b.n.vencido - a.n.vencido || b.n.pendiente - a.n.pendiente : 0) || a.t.nombre.localeCompare(b.t.nombre, 'es'));
  };

  function tablaTrab(l) {
    if (!l.length) return MP.empty('users', 'Nadie con esos filtros', 'Cambia la búsqueda o el filtro.');
    return `<div class="tabla-wrap tabla-wrap--auto"><table class="tabla kp-tabla kp-tabla--tr"><thead><tr><th scope="col">No.</th><th scope="col">Trabajador</th><th scope="col">Grupo</th><th scope="col">Ingreso</th><th scope="col">Al día</th><th scope="col">Lo que sigue</th><th scope="col"><span class="sr-only">Kardex</span></th></tr></thead>
      <tbody>${l.map(({ t, n, sig }) => `<tr data-trab="${esc(t.id)}" tabindex="0" class="${t.activo === false ? 'is-baja' : ''}">
        <td class="mono muted">${esc(t.num)}</td>
        <td><span class="ent">${MP.avatar(t.nombre, 'avatar--sm')}<span><b>${esc(t.nombre)}</b><small>${esc(CAP.puesto(t.puesto).nombre)}</small></span></span></td>
        <td>${esc(CAP.grupo(t.grupo).nombre)}</td>
        <td class="mono">${f.dateS(t.ingreso)} ${t.ingreso.slice(2, 4)}${CAP.diasEntre(t.ingreso, CAP.hoy()) <= 60 ? ` ${MP.chip('info', 'Nuevo')}` : ''}</td>
        <td><span class="kp-cum"><b class="num kp-c--${CAP.cumpleCls(n.cumple)}">${f.n(n.cumple)} %</b>${CAP.barra(n)}<small>${n.vigente + n.porvencer}/${n.total}</small></span></td>
        <td>${sig.length ? `<span class="kp-next">${CAP.chip(sig[0].e, sig[0].e.prog ? null : sig[0].e.nombre)}<span>${esc(sig[0].c.nombre)}</span>${sig.length > 1 ? `<small>+${sig.length - 1}</small>` : ''}</span>` : `<span class="kp-st kp-st--vigente">${MP.icon('circle-check')}Al día</span>`}</td>
        <td class="r"><span class="link">Kardex</span></td></tr>`).join('')}</tbody></table></div>`;
  }

  function matriz() {
    const st = CAP.store.state;
    const cs = CAP.cursosActivos();
    const gente = CAP.activos().filter((t) => !F.mg || t.grupo === F.mg).sort((a, b) => a.grupo.localeCompare(b.grupo) || a.nombre.localeCompare(b.nombre, 'es'));
    const usados = cs.filter((c) => gente.some((t) => CAP.aplica(t, c)));
    let gAnt = '';
    return `<div class="filtros"><label class="sel"><span class="sr-only">Grupo</span><select id="m-g"><option value="">Todos los grupos</option>${st.listas.grupos.map((g) => `<option value="${esc(g.id)}"${F.mg === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>${CAP.leyenda(true)}</div>
      <div class="kp-mx-wrap"><table class="kp-mx"><thead><tr><th scope="col" class="kp-mx__t">Trabajador</th>${usados.map((c) => `<th scope="col" class="kp-mx__c" title="${esc(c.nombre)}"><span>${MP.icon(c.icon || 'graduation-cap')}<em>${esc(c.nombre.replace(/\s*\(.*\)$/, ''))}</em></span></th>`).join('')}<th scope="col" class="kp-mx__p">Al día</th></tr></thead>
      <tbody>${gente.map((t) => {
        const h = t.grupo !== gAnt ? `<tr class="kp-mx__g"><th colspan="${usados.length + 2}" scope="rowgroup">${esc(CAP.grupo(t.grupo).nombre)}</th></tr>` : ''; gAnt = t.grupo;
        const n = CAP.resumenTrab(t).n;
        return `${h}<tr><th scope="row" class="kp-mx__t" data-trab="${esc(t.id)}"><span>${esc(t.nombre)}</span><small>${esc(CAP.puesto(t.puesto).nombre)}</small></th>${usados.map((c) => {
          if (!CAP.aplica(t, c)) return '<td class="kp-mx__na"><span class="sr-only">No aplica</span></td>';
          const e = CAP.estado(t, c);
          const k = e.prog ? 'prog' : e.id;
          const ic = e.prog ? CAP.PROG.icon : e.icon;
          return `<td class="kp-mx__s kp-mx--${k}" title="${esc(c.nombre)}: ${esc(e.prog ? `programado ${f.date(e.prog.fecha)} (${e.nombre.toLowerCase()})` : `${e.nombre} · ${CAP.estadoTxt(e)}`)}">${MP.icon(ic)}<span class="sr-only">${esc(e.prog ? 'Programado' : e.nombre)}</span></td>`;
        }).join('')}<td class="kp-mx__p num kp-c--${CAP.cumpleCls(n.cumple)}">${f.n(n.cumple)} %</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }

  MP.views['cap-personal'] = {
    titulo: 'Personal',
    render(main, params) {
      if (params.get('e')) { F.e = params.get('e'); F.tab = 'trab'; history.replaceState(null, '', '#/cap-personal'); }
      const st = CAP.store.state;
      const act = CAP.activos();
      const l = F.tab === 'trab' ? filtrar() : [];
      main.innerHTML = `
      <section class="pag kp">
        <div class="pag__head"><div><h1>Personal</h1><p class="lead">El padrón de trabajadores. Cada uno se da de alta una vez con su puesto y grupo; con eso el sistema sabe qué cursos le tocan y lleva su trazabilidad.</p></div>
          <div class="kp-acc"><button type="button" class="btn btn--ghost" id="p-imp">${MP.icon('clipboard-paste')}Pegar desde Excel</button><button type="button" class="btn btn--primary" id="p-alta">${MP.icon('user-plus')}Alta de trabajador</button></div></div>
        <div class="cat__tabs" role="tablist">${[['trab', 'Trabajadores', 'users', act.length], ['matriz', 'Matriz de cursos', 'grid-3x3'], ['grupos', 'Grupos y puestos', 'network', st.listas.puestos.length]].map(([k, t, i, n]) => `<button type="button" role="tab" class="cat__tab${F.tab === k ? ' is-on' : ''}" aria-selected="${F.tab === k}" data-tab="${k}">${MP.icon(i)}<span class="cat__tt">${t}</span>${n != null ? `<span class="cat__tn">${n}</span>` : ''}</button>`).join('')}</div>
        <div id="p-cont">${F.tab === 'trab' ? `
          <div class="filtros kp-filtros">
            <label class="sel sel--q">${MP.icon('search')}<span class="sr-only">Buscar</span><input id="p-q" type="search" placeholder="Nombre, número o puesto" value="${esc(F.q)}"></label>
            <label class="sel"><span class="sr-only">Grupo</span><select id="p-g"><option value="">Todos los grupos</option>${st.listas.grupos.map((g) => `<option value="${esc(g.id)}"${F.g === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>
            <label class="sel"><span class="sr-only">Situación</span><select id="p-e">${[['', 'Todos los activos'], ['atencion', 'Con algo vencido o pendiente'], ['vencido', 'Con cursos vencidos'], ['pendiente', 'Con cursos nunca tomados'], ['aldia', 'Al día'], ['nuevos', 'Ingresaron en los últimos 60 días'], ['bajas', 'Dados de baja']].map(([k, t]) => `<option value="${k}"${F.e === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
          </div>
          <p class="muted small kp-cuenta">${l.length} trabajador${l.length === 1 ? '' : 'es'}${F.q || F.g || F.e ? ' · <button type="button" class="link" id="p-limpiar">Quitar filtros</button>' : ''}</p>
          <div id="p-tabla">${tablaTrab(l)}</div>` : F.tab === 'matriz' ? matriz() : `
          <div class="dos kp-gp"><div><h2 class="kp-h3">Grupos (áreas de la empresa)</h2><div id="ed-grupos"></div></div><div><h2 class="kp-h3">Puestos</h2><p class="muted small">Los cursos se asignan por grupo o por puesto desde el catálogo de cursos.</p><div id="ed-puestos"></div></div></div>`}
        </div>
      </section>`;
      MP.icons(main);
      main.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { F.tab = b.dataset.tab; MP.refresh(); }));
      main.querySelector('#p-alta').addEventListener('click', () => CAP.formTrabajador());
      main.querySelector('#p-imp').addEventListener('click', importar);
      if (F.tab === 'trab') {
        let tq; main.querySelector('#p-q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; const x = filtrar(); const c = main.querySelector('#p-tabla'); c.innerHTML = tablaTrab(x); MP.icons(c); main.querySelector('.kp-cuenta').firstChild.textContent = `${x.length} trabajador${x.length === 1 ? '' : 'es'}`; }, 180); });
        main.querySelector('#p-g').addEventListener('change', (e) => { F.g = e.target.value; MP.refresh(); });
        main.querySelector('#p-e').addEventListener('change', (e) => { F.e = e.target.value; MP.refresh(); });
        const lp = main.querySelector('#p-limpiar'); if (lp) lp.addEventListener('click', () => { F.q = F.g = F.e = ''; MP.refresh(); });
      } else if (F.tab === 'matriz') {
        main.querySelector('#m-g').addEventListener('change', (e) => { F.mg = e.target.value; MP.refresh(); });
      } else {
        MP.editorLista(main.querySelector('#ed-grupos'), { items: () => st.listas.grupos, uno: 'grupo', usos: (e) => CAP.usos('grupos', e), alta: (d) => CAP.listaAlta('grupos', d), editar: (id, d) => CAP.listaEditar('grupos', id, d), activar: (id, on) => CAP.listaActivar('grupos', id, on) });
        MP.editorLista(main.querySelector('#ed-puestos'), { items: () => st.listas.puestos, uno: 'puesto', usos: (e) => CAP.usos('puestos', e), extra: [{ k: 'grupo', t: 'Grupo', opciones: st.listas.grupos.map((g) => [g.id, g.nombre]) }], alta: (d) => CAP.listaAlta('puestos', d), editar: (id, d) => CAP.listaEditar('puestos', id, d), activar: (id, on) => CAP.listaActivar('puestos', id, on), nota: (n) => `Si cambias el grupo, se actualiza en los ${n} trabajadores con este puesto.` });
      }
    },
  };

  // Importación pegando desde Excel
  function importar() {
    MP.openSheet(`
      <div class="kp-form">
        <div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div>
        <h2>Pegar trabajadores desde Excel</h2>
        <p class="lead">Copia las columnas en este orden y pégalas: <b>Número</b>, <b>Nombre completo</b>, <b>Puesto</b>, <b>Grupo</b> y <b>Fecha de ingreso</b> (las dos últimas son opcionales). Un renglón por persona.</p>
        <label class="campo"><span>Datos</span><textarea id="im-t" rows="8" class="mono kp-ta" placeholder="1201	Juan Pérez Soto	Estibador	Almacén y embarques	15/01/2026"></textarea></label>
        <div class="kp-acc"><button type="button" class="btn btn--ghost btn--sm" id="im-ej">${MP.icon('wand-sparkles')}Pegar un ejemplo</button></div>
        <div id="im-prev" class="kp-imprev" aria-live="polite"></div>
        <div class="cap__acc"><button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="button" class="btn btn--primary" id="im-ok" disabled>${MP.icon('user-plus')}Dar de alta</button></div>
      </div>`, (root) => {
      const ta = root.querySelector('#im-t'), prev = root.querySelector('#im-prev'), ok = root.querySelector('#im-ok');
      const ver = () => {
        const r = CAP.importar(ta.value, true);
        ok.disabled = !r.nuevos.length;
        ok.innerHTML = `${MP.icon('user-plus')}Dar de alta${r.nuevos.length ? ` a ${r.nuevos.length}` : ''}`; MP.icons(ok);
        prev.innerHTML = !ta.value.trim() ? '' : `${r.nuevos.length ? `<table class="tabla kp-tabla"><thead><tr><th>No.</th><th>Nombre</th><th>Puesto</th><th>Grupo</th><th>Ingreso</th></tr></thead><tbody>${r.nuevos.map((d) => `<tr><td class="mono">${esc(d.num || 'auto')}</td><td>${esc(d.nombre)}</td><td>${esc((r.puestosNuevos.find((p) => p.id === d.puesto) || CAP.puesto(d.puesto)).nombre)}${r.puestosNuevos.some((p) => p.id === d.puesto) ? ` ${MP.chip('info', 'Puesto nuevo')}` : ''}</td><td>${esc(CAP.grupo(d.grupo).nombre)}</td><td class="mono">${f.dateS(d.ingreso)} ${d.ingreso.slice(2, 4)}</td></tr>`).join('')}</tbody></table>` : ''}
          ${r.errores.length ? `<ul class="kp-errs">${r.errores.map((e) => `<li>${MP.icon('triangle-alert')}${esc(e)}</li>`).join('')}</ul>` : ''}`;
        MP.icons(prev);
      };
      ta.addEventListener('input', ver);
      root.querySelector('#im-ej').addEventListener('click', () => {
        const n = +CAP.siguienteNum();
        ta.value = `Número\tNombre\tPuesto\tGrupo\tIngreso\n${n}\tRoberto Lizárraga Ponce\tEstibador\tAlmacén y embarques\t02/12/2026\n${n + 1}\tClaudia Meza Arellano\tAnalista de laboratorio\tCalidad y laboratorio\t08/12/2026\n${n + 2}\tSamuel Gaxiola Tirado\tOperador de envasadora\tProducción\t10/12/2026`;
        ver(); ta.focus();
      });
      ok.addEventListener('click', () => {
        const r = CAP.importar(ta.value);
        MP.toast(`${r.nuevos.length} trabajador${r.nuevos.length === 1 ? '' : 'es'} dado${r.nuevos.length === 1 ? '' : 's'} de alta`, r.puestosNuevos.length ? `Se creó el puesto ${r.puestosNuevos.map((p) => p.nombre).join(', ')}. Revisa sus cursos en el catálogo.` : 'Ya aparecen como pendientes en sus cursos.');
        MP.closeSheet(); F.tab = 'trab'; F.e = 'nuevos'; MP.refresh();
      });
      ta.focus();
    });
  }
})();
