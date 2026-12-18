/* Arranque: rol activo, pestañas, ruteo y ajustes. Lo llama nube.js: de inmediato en la
   demostración, o después de iniciar sesión y descargar los datos en la versión en la nube. */
window.MP.arrancar = function () {
  const MP = window.MP, f = MP.f, esc = MP.esc;
  const NUBE = MP.nube && MP.nube.activa;
  if (!NUBE) {
    MP.store.load();
    MP.DSL.store.load();
    MP.PAT.store.load();
    MP.CAP.store.load();
  }
  MP.store.applyProductos();

  const ROLES = {
    almacenista: { tabs: [['registrar', 'Registrar recepción', 'clipboard-pen'], ['misregistros', 'Mis registros', 'history']], inicio: 'registrar' },
    supervisor: { tabs: [['patio', 'Registrar hallazgo', 'camera'], ['patio-mios', 'Mis reportes', 'history']], inicio: 'patio' },
    jefe: { tabs: [['revision', 'Revisión', 'clipboard-check'], ['registrar', 'Registrar recepción', 'clipboard-pen'], ['reportes', 'Reportes', 'chart-column-big'], ['catalogos', 'Catálogos', 'library-big']], inicio: 'revision' },
  };
  // Módulos del ERP. Flejes y diésel es exclusivo del Jefe de Seguridad Industrial.
  const MODULOS = [
    { id: 'mp', nombre: 'Materias primas', icon: 'wheat', roles: ['almacenista', 'jefe'], tabs: (rol) => ROLES[rol].tabs, inicio: (rol) => ROLES[rol].inicio },
    { id: 'diesel', nombre: 'Flejes y diésel', icon: 'fuel', roles: ['jefe'], tabs: () => [['diesel', 'Registrar carga', 'fuel'], ['diesel-cargas', 'Bitácora de cargas', 'list-checks'], ['diesel-unidades', 'Unidades', 'truck'], ['diesel-reportes', 'Reportes', 'chart-column-big'], ['diesel-catalogos', 'Catálogos', 'library-big']], inicio: () => 'diesel' },
    { id: 'patio', nombre: 'Supervisión de patio', icon: 'hard-hat', roles: ['jefe', 'supervisor'], tabs: (rol) => (rol === 'supervisor' ? ROLES.supervisor.tabs : [['patio', 'Registrar hallazgo', 'camera'], ['patio-aprobar', 'Por aprobar', 'inbox'], ['patio-ordenes', 'Órdenes de trabajo', 'square-kanban'], ['patio-reportes', 'Reportes', 'chart-column-big'], ['patio-catalogos', 'Catálogos', 'library-big']]), inicio: (rol) => (rol === 'supervisor' ? 'patio' : MP.PAT.pendientes().length ? 'patio-aprobar' : 'patio-ordenes') },
    { id: 'cap', nombre: 'Capacitación', icon: 'graduation-cap', roles: ['jefe'], tabs: () => [['cap', 'Tablero', 'layout-dashboard'], ['cap-calendario', 'Calendario', 'calendar-days'], ['cap-programa', 'Programa', 'list-todo'], ['cap-registro', 'Registrar', 'clipboard-plus'], ['cap-personal', 'Personal', 'users'], ['cap-cursos', 'Cursos', 'library-big']], inicio: () => 'cap' },
  ];
  const moduloDe = (route) => MODULOS.find((m) => m.id !== 'mp' && m.roles.includes(MP.store.state.rol) && m.tabs(MP.store.state.rol).some((t) => t[0] === route)) || MODULOS.find((m) => m.id !== 'mp' && m.tabs('jefe').some((t) => t[0] === route)) || MODULOS[0];

  MP.views.ajustes = {
    titulo: 'Tolerancias y precios',
    render(main, params, embebido) {
      const st = MP.store.state, aj = st.ajustes;
      main.innerHTML = `
      <section class="${embebido ? 'cat__ins' : 'pag'}">
        ${embebido ? '<p class="lead cat__lead">Con estos valores se decide qué es merma normal y cuánto cuesta cada tonelada que no llega. Los precios son de ejemplo.</p>' : '<div class="pag__head"><div><h1>Tolerancias y precios</h1><p class="lead">Con estos valores se decide qué es merma normal y cuánto cuesta cada tonelada que no llega. Los precios son de ejemplo.</p></div></div>'}
        <form id="f-aj" class="aj">
          <div class="bloque">
            <h3>Por producto</h3>
            <table class="tabla tabla--edit"><thead><tr><th scope="col">Producto</th><th scope="col" class="r">Tolerancia (%)</th><th scope="col" class="r">Precio por tonelada</th><th scope="col" class="r">Tolerancia en una carga de 34 t</th></tr></thead>
            <tbody>${MP.PRODUCTOS.map((p) => `<tr><th scope="row"><span class="ent">${MP.svgProducto(p.id, 24)}${esc(p.nombre)}${p.nuevo ? (p.precio ? MP.chip('info', 'Nuevo') : MP.chip('warn', 'Nuevo · falta precio', 'triangle-alert')) : ''}</span>${p.nuevo ? `<small class="alta-info">Alta: ${esc(p.por || 'almacén')}, ${MP.f.dateS(p.alta)} · ${esc((MP.TIPOS.find((t) => t.id === p.tipo) || {}).nombre || '')}</small>` : ''}</th>
              <td class="r"><input class="mono r" name="tol-${p.id}" type="number" step="0.01" min="0" max="5" value="${p.tol}" aria-label="Tolerancia de ${esc(p.nombre)}"></td>
              <td class="r"><span class="unidad unidad--pre"><b>$</b><input class="mono r" name="pre-${p.id}" type="number" step="50" min="0" value="${p.precio}" aria-label="Precio por tonelada de ${esc(p.nombre)}"></span></td>
              <td class="r num muted" data-kg="${p.id}">${f.kgAbs(34 * p.tol * 10)}</td></tr>`).join('')}</tbody></table>
            <div class="alta alta--aj">
              <div class="campos campos--3">
                <label class="campo"><span>Agregar insumo</span><input id="aj-nombre" maxlength="40" placeholder="Nombre del insumo"><small class="err" id="aj-err"></small></label>
                <label class="campo"><span>Cómo viene</span><select id="aj-tipo">${MP.TIPOS.map((t) => `<option value="${t.id}">${esc(t.nombre)}</option>`).join('')}</select></label>
                <div class="campo"><span aria-hidden="true">&nbsp;</span><button type="button" class="btn btn--ghost" id="aj-add">${MP.icon('plus')}Agregar</button></div>
              </div>
            </div>
          </div>
          <div class="bloque">
            <h3>Reglas de revisión</h3>
            <div class="campos campos--3">
              <label class="campo"><span>Espera larga a partir de</span><div class="unidad"><input class="mono" name="esperaHoras" type="number" min="1" max="240" value="${aj.esperaHoras}"><b>h</b></div></label>
              <label class="campo"><span>Reincidente con</span><div class="unidad"><input class="mono" name="reincidenciaEventos" type="number" min="2" max="20" value="${aj.reincidenciaEventos}"><b>faltantes</b></div></label>
              <label class="campo"><span>Dentro de</span><div class="unidad"><input class="mono" name="reincidenciaDias" type="number" min="7" max="365" value="${aj.reincidenciaDias}"><b>días</b></div></label>
            </div>
          </div>
          <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('save')}Guardar cambios</button></div>
        </form>
      </section>`;
      MP.icons(main);
      const form = main.querySelector('#f-aj');
      const addAj = () => {
        const res = MP.store.agregarInsumo(main.querySelector('#aj-nombre').value, main.querySelector('#aj-tipo').value, 'Jefe de Seguridad Industrial');
        if (res.error) { main.querySelector('#aj-err').textContent = res.error; main.querySelector('#aj-nombre').focus(); return; }
        MP.toast(`${res.prod.nombre} agregado`, 'Escribe su precio por tonelada y guarda los cambios.'); MP.refresh();
        const inp = document.querySelector(`[name="pre-${res.prod.id}"]`); if (inp) inp.focus();
      };
      main.querySelector('#aj-add').addEventListener('click', addAj);
      main.querySelector('#aj-nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addAj(); } });
      form.addEventListener('input', (e) => { const m = e.target.name && e.target.name.match(/^tol-(.+)/); if (m) main.querySelector(`[data-kg="${m[1]}"]`).textContent = f.kgAbs(34 * (+e.target.value || 0) * 10); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        st.productos = MP.PRODUCTOS.map((p) => ({ id: p.id, tol: Math.max(0, +form.elements[`tol-${p.id}`].value || 0), precio: Math.max(0, +form.elements[`pre-${p.id}`].value || 0) }));
        (st.productosExtra || []).forEach((x) => { const c = st.productos.find((k) => k.id === x.id); if (c) { x.tol = c.tol; x.precio = c.precio; } });
        ['esperaHoras', 'reincidenciaEventos', 'reincidenciaDias'].forEach((k) => (aj[k] = Math.max(1, +form.elements[k].value || MP.AJUSTES_BASE[k])));
        MP.store.save();
        MP.toast('Cambios guardados', 'Los reportes y revisiones ya usan los nuevos valores.');
      });
    },
  };

  const main = document.getElementById('main');
  const tabs = document.getElementById('tabs');
  let actual = null;

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const rol = MP.store.state.rol;
    const permitidas = ROLES[rol].tabs.map((t) => t[0]);
    // Abrir una recepción desde otra parte cambia a la vista del jefe
    if (path === 'revision' && rol !== 'jefe') { if (NUBE) return { route: ROLES[rol].inicio, params: new URLSearchParams() }; setRol('jefe', false); return parse(); }
    if (path === 'ajustes') return { route: rol === 'jefe' ? 'catalogos' : ROLES[rol].inicio, params: new URLSearchParams('t=insumos') };
    const mod = MODULOS.find((m) => m.id !== 'mp' && m.roles.includes(rol) && m.tabs(rol).some((t) => t[0] === path));
    if (mod) return { route: path, params: new URLSearchParams(qs || '') };
    return { route: permitidas.includes(path) ? path : ROLES[rol].inicio, params: new URLSearchParams(qs || '') };
  }

  MP.updateTabs = function () {
    const rol = MP.store.state.rol;
    const pend = MP.store.state.recepciones.filter((x) => x.estado === 'pendiente').length;
    const mod = moduloDe(actual);
    const mods = MODULOS.filter((m) => m.roles.includes(rol));
    document.querySelector('.brand__mod').textContent = mod.nombre;
    tabs.innerHTML = `<div class="tabs__in">${mods.length > 1 ? `<div class="mods" role="group" aria-label="Módulos del ERP">${mods.map((m) => `<a href="#/${m.inicio(rol)}" class="mod${m === mod ? ' is-on' : ''}"${m === mod ? ' aria-current="true"' : ''}>${MP.icon(m.icon)}<span>${m.nombre}</span></a>`).join('')}</div>` : ''}${mod.tabs(rol).map(([k, t, i]) => `<a href="#/${k}" class="tab${actual === k ? ' is-on' : ''}"${actual === k ? ' aria-current="page"' : ''}>${MP.icon(i)}<span>${t}</span>${k === 'revision' && pend ? `<b class="tab__n">${pend}</b>` : ''}${k === 'patio-aprobar' && MP.PAT.pendientes().length ? `<b class="tab__n" title="Hallazgos por aprobar">${MP.PAT.pendientes().length}</b>` : ''}${k === 'patio-mios' && MP.PAT.pendientes().length ? `<b class="tab__n" title="Esperando aprobación">${MP.PAT.pendientes().length}</b>` : ''}${k === 'patio-ordenes' && MP.PAT.activas().filter(MP.PAT.vencida).length ? `<b class="tab__n" title="Órdenes vencidas">${MP.PAT.activas().filter(MP.PAT.vencida).length}</b>` : ''}${k === 'cap-programa' && MP.CAP.porCerrar().length ? `<b class="tab__n" title="Sesiones sin pasar lista">${MP.CAP.porCerrar().length}</b>` : ''}${k === 'catalogos' && MP.cat.nuevos() ? `<b class="tab__n" title="Altas del almacén por revisar">${MP.cat.nuevos()}</b>` : ''}</a>`).join('')}</div>`;
    MP.icons(tabs);
    document.querySelectorAll('.rol__btn').forEach((b) => b.setAttribute('aria-checked', b.dataset.rol === rol));
  };

  function render(keep) {
    const { route, params } = parse();
    const cambio = route !== actual;
    actual = route;
    MP.destroyCharts('main');
    const y = window.scrollY;
    MP.views[route].render(main, params);
    if (moduloDe(route).id === 'patio' && MP.store.state.rol === 'jefe') MP.PAT.revisarProgramado();
    document.title = `${MP.views[route].titulo} · ${moduloDe(route).nombre} · Nutrikowi ERP`;
    MP.updateTabs();
    if (cambio && !keep) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); } else window.scrollTo(0, y);
    if (params.get('id')) history.replaceState(null, '', `#/${route}`);
  }
  MP.refresh = () => render(true);

  function setRol(rol, go = true) {
    if (NUBE) return; // en la nube el rol lo da la cuenta
    MP.store.state.rol = rol; MP.store.save(false);
    document.body.dataset.rol = rol;
    if (go) { location.hash = `#/${ROLES[rol].inicio}`; if (location.hash === `#/${ROLES[rol].inicio}`) render(); }
  }
  document.querySelectorAll('.rol__btn').forEach((b) => b.addEventListener('click', () => { if (MP.store.state.rol !== b.dataset.rol) setRol(b.dataset.rol); }));
  document.querySelector('.rol').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const orden = ['almacenista', 'supervisor', 'jefe'];
    const i = orden.indexOf(MP.store.state.rol);
    const next = orden[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
    setRol(next); document.querySelector(`.rol__btn[data-rol=${next}]`).focus();
  });

  // Confirmación en dos toques (sin ventanas del navegador)
  const btnReset = document.getElementById('btn-reset');
  let armado = null;
  btnReset.addEventListener('click', () => {
    if (!armado) {
      btnReset.innerHTML = `${MP.icon('rotate-ccw')}Toca otra vez para borrar tus cambios`; MP.icons(btnReset);
      armado = setTimeout(() => { armado = null; btnReset.innerHTML = `${MP.icon('rotate-ccw')}Restablecer demostración`; MP.icons(btnReset); }, 4000);
      return;
    }
    clearTimeout(armado); armado = null;
    btnReset.innerHTML = `${MP.icon('rotate-ccw')}Restablecer demostración`; MP.icons(btnReset);
    MP.store.reset(); MP.store.applyProductos(); MP.DSL.store.reset(); MP.PAT.store.reset(); MP.CAP.store.reset(); render(true); MP.toast('Demostración restablecida', 'Se cargaron los datos iniciales.');
  });

  window.addEventListener('hashchange', () => { MP.closeSheet(); render(); });
  document.addEventListener('keydown', (e) => {
    const it = e.target.closest && e.target.closest('.ci');
    if (it && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); it.click(); }
    if (it && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const sib = e.key === 'ArrowDown' ? it.nextElementSibling : it.previousElementSibling; if (sib) { sib.focus(); sib.click(); } }
  });
  document.body.dataset.rol = MP.store.state.rol;
  render();
};
