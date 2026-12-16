/* Catálogos del jefe: procedencias (bodegas y proveedores), choferes, unidades, guardias, insumos y reglas.
   Nada se borra: lo que ya tiene historial se da de baja y se puede reactivar. */
(function () {
  const MP = window.MP, f = MP.f, esc = MP.esc;

  const TABS = [
    { id: 'procedencias', t: 'Bodegas y proveedores', corto: 'Procedencias', icon: 'warehouse', sing: 'procedencia', agregar: 'Agregar bodega o proveedor' },
    { id: 'choferes', t: 'Choferes', corto: 'Choferes', icon: 'user-round', sing: 'chofer', agregar: 'Agregar chofer' },
    { id: 'unidades', t: 'Unidades', corto: 'Unidades', icon: 'truck', sing: 'unidad', agregar: 'Agregar unidad' },
    { id: 'guardias', t: 'Guardias', corto: 'Guardias', icon: 'user-check', sing: 'guardia', agregar: 'Agregar guardia' },
    { id: 'insumos', t: 'Insumos y reglas', corto: 'Insumos', icon: 'sliders-horizontal' },
    { id: 'listas', t: 'Causas y dictámenes', corto: 'Listas', icon: 'list-checks' },
  ];

  const V = { tab: 'procedencias', filtro: 'activos', q: '', form: null, err: '' };

  // Campos de cada catálogo
  function campos(tipo, e) {
    e = e || {};
    const lineas = [...new Set(['Fletes del Valle', 'Transportes Évora', 'Autotransportes Humaya', 'Línea propia Nutrikowi', ...MP.cat.lista('choferes').map((x) => x.linea), ...MP.cat.lista('unidades').map((x) => x.linea)].filter(Boolean))];
    const dl = `<datalist id="dl-lineas">${lineas.map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`;
    if (tipo === 'procedencias') return `
      <label class="campo"><span>Nombre</span><input name="nombre" maxlength="50" value="${esc(e.nombre || '')}" placeholder="Bodega El Dorado" required></label>
      <div class="campo"><span>Es</span><div class="seg seg--tipo" role="radiogroup" aria-label="Tipo de procedencia">
        ${[['bodega', 'Bodega'], ['proveedor', 'Proveedor']].map(([k, t]) => `<label class="seg__op"><input type="radio" name="tipo" value="${k}"${(e.tipo || 'bodega') === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></div>
      <label class="campo"><span>Distancia a planta</span><div class="unidad"><input class="mono" name="km" type="number" min="0" max="3000" value="${e.km != null ? e.km : ''}" placeholder="120"><b>km</b></div></label>`;
    if (tipo === 'choferes') return `
      <label class="campo"><span>Nombre completo</span><input name="nombre" maxlength="60" value="${esc(e.nombre || '')}" placeholder="Nombre y apellidos" required></label>
      <label class="campo"><span>Línea transportista</span><input name="linea" list="dl-lineas" maxlength="50" value="${esc(e.linea || '')}" placeholder="Fletes del Valle">${dl}</label>
      <label class="campo"><span>Teléfono <em>opcional</em></span><input name="telefono" type="tel" maxlength="20" value="${esc(e.telefono || '')}" placeholder="667 123 4567"></label>`;
    if (tipo === 'unidades') return `
      <label class="campo"><span>Placas</span><input name="nombre" class="mono upper" maxlength="12" value="${esc(e.nombre || '')}" placeholder="VK-48-213" required></label>
      <label class="campo"><span>Tipo de unidad</span><select name="tipo">${MP.TIPOS_UNIDAD.map((t) => `<option${(e.tipo || 'Tolva') === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="campo"><span>Línea transportista</span><input name="linea" list="dl-lineas" maxlength="50" value="${esc(e.linea || '')}" placeholder="Fletes del Valle">${dl}</label>`;
    return `
      <label class="campo"><span>Nombre completo</span><input name="nombre" maxlength="60" value="${esc(e.nombre || '')}" placeholder="Nombre y apellidos" required></label>
      <label class="campo"><span>Turno</span><select name="turno">${MP.TURNOS.map((t) => `<option value="${t.id}"${(e.turno || 'A') === t.id ? ' selected' : ''}>${t.nombre}</option>`).join('')}</select></label>
      <div class="campo"></div>`;
  }

  function leer(tipo, form) {
    const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
    const d = { nombre: v('nombre') };
    if (tipo === 'procedencias') { d.tipo = (form.querySelector('[name=tipo]:checked') || {}).value || 'bodega'; d.km = v('km') === '' ? null : Math.max(0, Math.round(+v('km'))); }
    if (tipo === 'choferes') { d.linea = v('linea'); d.telefono = v('telefono'); }
    if (tipo === 'unidades') { d.tipo = v('tipo'); d.linea = v('linea'); }
    if (tipo === 'guardias') d.turno = v('turno');
    return d;
  }

  // Historial de cada registro, agrupado una sola vez
  function estadisticas(tipo) {
    const C = MP.CAT[tipo], m = new Map();
    MP.store.state.recepciones.forEach((x) => {
      const k = tipo === 'procedencias' ? x.procedencia : C.clave(x[C.campo]);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(x);
    });
    return (e) => {
      const l = m.get(tipo === 'procedencias' ? e.id : C.clave(e.nombre)) || [];
      const s = MP.resumen(l);
      if (tipo === 'unidades' && l.length) {
        const c = new Map(); l.forEach((x) => c.set(x.chofer, (c.get(x.chofer) || 0) + 1));
        s.habitual = [...c.entries()].sort((a, b) => b[1] - a[1])[0][0];
      }
      s.claveFicha = l.length ? (tipo === 'procedencias' ? e.id : l[0][C.campo]) : null;
      return s;
    };
  }

  const ilus = (tipo, e) => tipo === 'choferes' || tipo === 'guardias' ? MP.avatar(e.nombre, 'avatar--sm') : `<span class="cat__ico">${MP.icon(tipo === 'unidades' ? 'truck' : e.tipo === 'proveedor' ? 'factory' : 'warehouse')}</span>`;
  const estado = (e) => e.nuevo ? MP.chip('warn', 'Nuevo por revisar', 'sparkles') : e.activo ? '' : MP.chip('muted', `Baja ${f.dateS(e.baja)}`, 'circle-slash');

  function extraCols(tipo) {
    if (tipo === 'procedencias') return ['Tipo', 'Distancia'];
    if (tipo === 'choferes') return ['Línea'];
    if (tipo === 'unidades') return ['Tipo', 'Línea', 'Chofer habitual'];
    return ['Turno'];
  }
  function extraTds(tipo, e, s) {
    if (tipo === 'procedencias') return `<td>${e.tipo === 'proveedor' ? 'Proveedor' : 'Bodega'}</td><td class="r num">${e.km != null ? f.n(e.km) + ' km' : '<span class="muted">—</span>'}</td>`;
    if (tipo === 'choferes') return `<td>${e.linea ? esc(e.linea) : '<span class="muted">Sin línea</span>'}${e.telefono ? `<small class="alta-info mono">${esc(e.telefono)}</small>` : ''}</td>`;
    if (tipo === 'unidades') return `<td>${esc(e.tipo || '—')}</td><td>${e.linea ? esc(e.linea) : '<span class="muted">Sin línea</span>'}</td><td>${s.habitual ? esc(s.habitual) : '<span class="muted">—</span>'}</td>`;
    return `<td>${esc((MP.TURNOS.find((t) => t.id === e.turno) || {}).nombre || '—')}</td>`;
  }

  function formulario(tab) {
    const tipo = tab.id, F = V.form;
    if (!F) return '';
    const e = F.id ? MP.cat.porId(tipo, F.id) : null;
    if (F.modo === 'unir') {
      const otros = MP.cat.lista(tipo).filter((o) => o.id !== e.id && !o.nuevo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      const n = MP.cat.usos(tipo, e).length;
      return `<form class="alta cat__form" id="f-cat" data-modo="unir">
        <div class="alta__head">${MP.icon('merge')}<div><strong>¿${esc(e.nombre)} es alguien que ya existe?</strong><p>Si el almacén lo escribió distinto, únelo con el correcto. Sus ${n} ${n === 1 ? 'recepción' : 'recepciones'} pasan al registro elegido y este alta desaparece.</p></div></div>
        <div class="campos campos--2"><label class="campo"><span>Es el mismo que</span><select name="destino" required><option value="">Elige de la lista…</option>${otros.map((o) => `<option value="${o.id}">${esc(o.nombre)}${o.activo ? '' : ' (baja)'}</option>`).join('')}</select><small class="err">${esc(V.err)}</small></label></div>
        <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cancel>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('merge')}Unir</button></div>
      </form>`;
    }
    const n = e ? MP.cat.usos(tipo, e).length : 0;
    return `<form class="alta cat__form" id="f-cat" data-modo="${F.modo}">
      <div class="alta__head">${MP.icon(F.modo === 'alta' ? 'plus' : 'pencil')}<div><strong>${F.modo === 'alta' ? esc(tab.agregar) : `Editar ${esc(e.nombre)}`}</strong>
        <p>${F.modo === 'alta' ? 'Aparecerá en la lista del almacén en cuanto lo guardes.' : n && tipo !== 'procedencias' ? `Si corriges el nombre, también se corrige en sus ${n} recepciones.` : 'Los cambios se ven en reportes y revisiones.'}</p></div></div>
      <div class="campos campos--3">${campos(tipo, e)}</div>
      <small class="err" id="cat-err">${esc(V.err)}</small>
      <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cancel>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('save')}${F.modo === 'alta' ? 'Dar de alta' : 'Guardar'}</button></div>
    </form>`;
  }

  function tabla(tab) {
    const tipo = tab.id;
    const est = estadisticas(tipo);
    const todos = MP.cat.lista(tipo);
    const q = MP.norm(V.q);
    const nuevos = todos.filter((e) => e.nuevo);
    let lista = todos.filter((e) => !e.nuevo && (V.filtro === 'todos' || (V.filtro === 'activos' ? e.activo : !e.activo)));
    if (q) lista = lista.filter((e) => MP.norm([e.nombre, e.linea, e.tipo, e.telefono].join(' ')).includes(q) || (tipo === 'unidades' && MP.normPlaca(e.nombre).includes(MP.normPlaca(V.q))));
    const filas = lista.map((e) => ({ e, s: est(e) })).sort((a, b) => b.s.n - a.s.n || a.e.nombre.localeCompare(b.e.nombre, 'es'));
    const cols = extraCols(tipo);

    const fila = ({ e, s }) => `<tr class="${e.activo ? '' : 'is-baja'}${e.nuevo ? ' is-nuevo' : ''}" data-id="${e.id}">
      <th scope="row"><span class="ent">${ilus(tipo, e)}<span><span class="${tipo === 'unidades' ? 'mono' : ''}">${esc(e.nombre)}</span> ${estado(e)}${e.nuevo ? `<small class="alta-info">Alta: ${esc(e.por || 'almacén')}, ${f.dt(e.alta)}</small>` : ''}</span></span></th>
      ${extraTds(tipo, e, s)}
      <td class="r num">${s.n ? f.n(s.n) : '<span class="muted">0</span>'}</td>
      <td class="num">${s.ultima ? f.dateS(s.ultima) : '<span class="muted">—</span>'}</td>
      <td class="r num ${s.n && s.merma < -0.25 ? 'v-warn' : ''}">${s.n ? f.pct(s.merma) : '<span class="muted">—</span>'}</td>
      <td class="r num">${s.n ? `${f.n(s.fuera)}${s.fuera && (tipo === 'choferes' || tipo === 'unidades') && MP.esReincidente(s) ? ` ${MP.chip('danger', 'Reincide')}` : ''}` : '<span class="muted">—</span>'}</td>
      <td class="cat__accw"><div class="cat__acc">
        ${e.nuevo ? `<button type="button" class="btn btn--sm btn--primary" data-act="aprobar">${MP.icon('check')}Aprobar</button><button type="button" class="btn btn--sm btn--ghost" data-act="unir">${MP.icon('merge')}Es el mismo que…</button>` : ''}
        <button type="button" class="btn btn--sm btn--ghost" data-act="editar" aria-label="Editar ${esc(e.nombre)}">${MP.icon('pencil')}<span class="cat__lbl">Editar</span></button>
        ${e.activo ? `<button type="button" class="btn btn--sm btn--ghost" data-act="baja" aria-label="Dar de baja a ${esc(e.nombre)}">${MP.icon('circle-slash')}<span class="cat__lbl">Dar de baja</span></button>` : `<button type="button" class="btn btn--sm btn--ghost" data-act="alta" aria-label="Reactivar ${esc(e.nombre)}">${MP.icon('rotate-ccw')}<span class="cat__lbl">Reactivar</span></button>`}
        ${s.n ? `<button type="button" class="btn btn--sm btn--ghost" data-ficha="${MP.CAT[tipo].dim}" data-k="${esc(s.claveFicha)}" aria-label="Ver ficha de ${esc(e.nombre)}">${MP.icon('chart-column-big')}<span class="cat__lbl">Ficha</span></button>` : ''}
      </div></td></tr>`;
    const head = `<thead><tr><th scope="col">${tipo === 'unidades' ? 'Placas' : 'Nombre'}</th>${cols.map((c) => `<th scope="col"${c === 'Distancia' ? ' class="r"' : ''}>${c}</th>`).join('')}<th scope="col" class="r">${tipo === 'guardias' ? 'Pesajes' : 'Recepciones'}</th><th scope="col">Última</th><th scope="col" class="r">Merma</th><th scope="col" class="r">Fuera de tol.</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>`;

    return `
      ${nuevos.length ? `<div class="cat__rev"><div class="cat__revh">${MP.icon('sparkles')}<div><strong>${nuevos.length} alta${nuevos.length > 1 ? 's' : ''} del almacén por revisar</strong><p>Se capturaron con un nombre que no estaba en la lista. Apruébalas si son nuevas o únelas con el registro correcto si es un error de escritura.</p></div></div>
        <div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--cat">${head}<tbody>${nuevos.map((e) => fila({ e, s: est(e) })).join('')}</tbody></table></div></div>` : ''}
      <div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--cat">${head}<tbody>${filas.map(fila).join('')}</tbody></table>
        ${filas.length ? '' : MP.empty('search-x', V.q ? 'Sin coincidencias' : V.filtro === 'baja' ? 'Nadie dado de baja' : 'Catálogo vacío', V.q ? 'Prueba con otro nombre o placas.' : V.filtro === 'baja' ? 'Lo que des de baja aparece aquí y se puede reactivar.' : 'Agrega el primero con el botón de arriba.')}</div>
      <p class="cat__nota muted small">${MP.icon('info')}Dar de baja lo quita de la lista del almacén sin borrar su historial. Si alguien dado de baja vuelve a aparecer en una recepción, la revisión lo marca.</p>`;
  }

  MP.views.catalogos = {
    titulo: 'Catálogos',
    render(main, params) {
      if (params && params.get('t') && TABS.some((t) => t.id === params.get('t')) && params.get('t') !== V.tab) { V.tab = params.get('t'); V.form = null; V.err = ''; }
      const tab = TABS.find((t) => t.id === V.tab);
      const cuenta = (t) => t.id === 'insumos' ? MP.PRODUCTOS.length : t.id === 'listas' ? MP.CAUSAS.length + MP.DICTAMENES.length + MP.PROPIEDADES.length : MP.cat.lista(t.id).filter((e) => e.activo).length;
      const porRevisar = (t) => t.id === 'listas' ? 0 : t.id === 'insumos' ? MP.PRODUCTOS.filter((p) => p.nuevo && !p.precio).length : MP.cat.lista(t.id).filter((e) => e.nuevo).length;
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Catálogos</h1><p class="lead">Aquí das de alta bodegas, proveedores, choferes, unidades, guardias e insumos. El almacén elige de estas listas al registrar una recepción.</p></div></div>
        <nav class="cat__tabs" aria-label="Catálogos">${TABS.map((t) => { const r = porRevisar(t); return `<a href="#/catalogos?t=${t.id}" class="cat__tab${t.id === V.tab ? ' is-on' : ''}"${t.id === V.tab ? ' aria-current="page"' : ''}>${MP.icon(t.icon)}<span class="cat__tt"><span class="cat__tl">${t.t}</span><span class="cat__tn">${cuenta(t)} ${t.id === 'insumos' ? 'insumos' : t.id === 'listas' ? 'opciones' : 'activos'}</span></span>${r ? `<b class="tab__n" title="Por revisar">${r}</b>` : ''}</a>`; }).join('')}</nav>
        <div id="cat-body"></div>
      </section>`;
      const on = main.querySelector('.cat__tab.is-on'), nav = main.querySelector('.cat__tabs');
      if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
      const body = main.querySelector('#cat-body');
      if (V.tab === 'insumos') { MP.views.ajustes.render(body, null, true); MP.icons(main); return; }
      if (V.tab === 'listas') {
        const rs = MP.store.state.recepciones;
        const sec = [
          ['causas', 'Causas de una diferencia', 'causa', (e) => rs.filter((x) => x.revision && x.revision.causa === e.id).length, []],
          ['dictamenes', 'Dictámenes', 'dictamen', (e) => rs.filter((x) => x.revision && x.revision.dictamen === e.id).length, [{ k: 'tono', t: 'Color', opciones: [['ok', 'Verde (sin problema)'], ['warn', 'Ámbar (reclamo)'], ['danger', 'Rojo (castigo)'], ['info', 'Azul (seguimiento)'], ['muted', 'Gris (otro)']], fmt: (e) => MP.chip(e.tono || 'muted', e.nombre) }]],
          ['propiedades', 'Propiedad de la mercancía', 'opción de propiedad', (e) => rs.filter((x) => x.propiedad === e.id).length, []],
        ];
        body.innerHTML = `<p class="lead cat__lead">Las opciones que se eligen al registrar y al revisar una recepción. Agrega las que necesites; las que des de baja dejan de aparecer pero lo guardado se conserva.</p>${sec.map(([k, t]) => `<section class="bloque"><h3>${t}</h3><div data-lst="${k}"></div></section>`).join('')}`;
        sec.forEach(([k, , uno, usos, extra]) => MP.editorLista(body.querySelector(`[data-lst=${k}]`), {
          items: () => MP.store.state.listas[k], uno, usos, extra,
          alta: (d) => MP.store.listaAlta(k, d), editar: (id, d) => MP.store.listaEditar(k, id, d), activar: (id, on) => MP.store.listaActivar(k, id, on),
        }));
        MP.icons(main); return;
      }

      body.innerHTML = `
        <div class="cat__bar">
          <label class="sel cat__q">${MP.icon('search')}<input id="cat-q" type="search" placeholder="Buscar ${tab.id === 'unidades' ? 'placas o línea' : 'por nombre'}" value="${esc(V.q)}" aria-label="Buscar en ${tab.t}"></label>
          <div class="seg seg--sm" role="radiogroup" aria-label="Mostrar">${[['activos', 'Activos'], ['baja', 'Dados de baja'], ['todos', 'Todos']].map(([k, t]) => `<button type="button" role="radio" class="seg__b${V.filtro === k ? ' is-on' : ''}" aria-checked="${V.filtro === k}" data-fil="${k}">${t}</button>`).join('')}</div>
          <button type="button" class="btn btn--primary cat__add" id="cat-add"${V.form && V.form.modo === 'alta' ? ' aria-expanded="true"' : ''}>${MP.icon('plus')}${esc(tab.agregar)}</button>
        </div>
        <div id="cat-form">${formulario(tab)}</div>
        <div id="cat-tabla">${tabla(tab)}</div>`;
      MP.icons(main);
      const pintarTabla = () => { body.querySelector('#cat-tabla').innerHTML = tabla(tab); MP.icons(body.querySelector('#cat-tabla')); };
      const abrir = (form) => { V.form = form; V.err = ''; MP.refresh(); const el = main.querySelector('#f-cat input[name=nombre], #f-cat select'); if (el) { el.focus(); main.querySelector('#f-cat').scrollIntoView({ block: 'nearest' }); } };

      body.querySelector('#cat-q').addEventListener('input', (e) => { V.q = e.target.value; pintarTabla(); });
      body.querySelectorAll('[data-fil]').forEach((b) => b.addEventListener('click', () => { V.filtro = b.dataset.fil; MP.refresh(); }));
      body.querySelector('#cat-add').addEventListener('click', () => abrir(V.form && V.form.modo === 'alta' ? null : { modo: 'alta' }));

      const form = body.querySelector('#f-cat');
      if (form) {
        form.querySelector('[data-cancel]').addEventListener('click', () => { V.form = null; V.err = ''; MP.refresh(); });
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          let res;
          if (V.form.modo === 'unir') {
            const destino = form.elements.destino.value;
            const origen = MP.cat.porId(tab.id, V.form.id).nombre;
            res = MP.cat.unir(tab.id, V.form.id, destino);
            if (res.error) { V.err = res.error; MP.refresh(); return; }
            MP.toast(`${origen} unido con ${res.item.nombre}`, res.corregidas ? `Se corrigieron ${res.corregidas} ${res.corregidas === 1 ? 'recepción' : 'recepciones'}.` : 'No tenía recepciones.');
          } else if (V.form.modo === 'alta') {
            res = MP.cat.alta(tab.id, leer(tab.id, form), 'Jefe de Seguridad Industrial');
            if (res.error) { V.err = res.error; MP.refresh(); return; }
            MP.toast(`${res.item.nombre} dado de alta`, 'Ya aparece en la lista del almacén.');
          } else {
            res = MP.cat.editar(tab.id, V.form.id, leer(tab.id, form));
            if (res.error) { V.err = res.error; MP.refresh(); return; }
            MP.toast('Cambios guardados', res.corregidas ? `También se corrigió el nombre en ${res.corregidas} ${res.corregidas === 1 ? 'recepción' : 'recepciones'}.` : `${res.item.nombre} actualizado.`);
          }
          V.form = null; V.err = ''; MP.refresh(); MP.updateTabs();
        });
      }

      body.querySelector('#cat-tabla').addEventListener('click', (ev) => {
        const fb = ev.target.closest('[data-ficha]');
        if (fb) { MP.ficha(fb.dataset.ficha, fb.dataset.k); return; }
        const b = ev.target.closest('[data-act]');
        if (!b) return;
        const id = b.closest('tr').dataset.id, e = MP.cat.porId(tab.id, id);
        const act = b.dataset.act;
        if (act === 'editar') abrir({ modo: 'editar', id });
        else if (act === 'unir') abrir({ modo: 'unir', id });
        else if (act === 'aprobar') { MP.cat.aprobar(tab.id, id); MP.toast(`${e.nombre} aprobado`, 'Queda como registro normal del catálogo.'); MP.refresh(); }
        else if (act === 'baja') { MP.cat.activar(tab.id, id, false); MP.toast(`${e.nombre} dado de baja`, 'Ya no aparece en la lista del almacén. Su historial se conserva.', 'info'); MP.refresh(); }
        else if (act === 'alta') { MP.cat.activar(tab.id, id, true); MP.toast(`${e.nombre} reactivado`, 'Vuelve a aparecer en la lista del almacén.'); MP.refresh(); }
        MP.updateTabs();
      });
    },
  };
})();
