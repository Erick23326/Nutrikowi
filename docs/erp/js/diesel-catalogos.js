/* ERP · Flejes y diésel: catálogos editables (actividades, choferes, responsables, tipos de unidad) y ajustes. */
(function () {
  const MP = window.MP, DSL = MP.DSL, f = MP.f, esc = MP.esc;
  const TABS = [
    { id: 'actividades', icon: 'route' },
    { id: 'choferes', icon: 'user-round' },
    { id: 'responsables', icon: 'user-check' },
    { id: 'tipos', icon: 'truck' },
    { id: 'ajustes', icon: 'sliders-horizontal', t: 'Precio y alertas' },
  ];
  let tab = 'actividades';

  MP.views['diesel-catalogos'] = {
    titulo: 'Catálogos de diésel',
    render(main, params) {
      if (params && params.get('t') && TABS.some((t) => t.id === params.get('t'))) tab = params.get('t');
      const st = DSL.store.state;
      const cuenta = (t) => (t.id === 'ajustes' ? `${f.money(st.ajustes.precioLitro)}/L` : `${DSL.lista(t.id).filter((x) => x.activo !== false).length} activos`);
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Catálogos</h1><p class="lead">Todas las opciones del módulo se pueden agregar, corregir o dar de baja. Las unidades se administran en su propia pestaña.</p></div></div>
        <nav class="cat__tabs" aria-label="Catálogos de diésel">${TABS.map((t) => `<a href="#/diesel-catalogos?t=${t.id}" class="cat__tab${t.id === tab ? ' is-on' : ''}"${t.id === tab ? ' aria-current="page"' : ''}>${MP.icon(t.icon)}<span class="cat__tt"><span class="cat__tl">${t.t || DSL.LISTAS[t.id].t}</span><span class="cat__tn">${cuenta(t)}</span></span></a>`).join('')}</nav>
        <div id="dc-body"></div>
      </section>`;
      MP.icons(main);
      const body = main.querySelector('#dc-body');
      if (tab === 'ajustes') return ajustes(body);
      const C = DSL.LISTAS[tab];
      const extra = tab === 'tipos' ? [
        { k: 'medidor', t: 'Se mide por', opciones: [['km', 'Kilómetros (km/L)'], ['h', 'Horas de trabajo (L/h)']] },
        { k: 'icon', t: 'Ícono', opciones: DSL.ICONOS.map((i) => [i, i]), fmt: (e) => `<span class="cat__ico">${MP.icon(e.icon || 'truck')}</span>` },
      ] : [];
      const notas = {
        choferes: 'Se agregan solos cuando escribes un nombre nuevo al registrar una carga.',
        responsables: 'Se agregan solos cuando escribes un nombre nuevo al registrar una carga.',
        actividades: 'También puedes agregar una desde la captura con “Otra actividad”.',
        tipos: 'El tipo define si la unidad se mide por kilómetros o por horas de trabajo.',
      };
      body.innerHTML = `<p class="muted small cat__nota">${MP.icon('info')}${notas[tab]}</p><div id="dc-lista"></div>`;
      MP.icons(body);
      MP.editorLista(body.querySelector('#dc-lista'), {
        items: () => DSL.lista(tab), uno: C.uno, extra,
        usos: (e) => DSL.usos(tab, e),
        alta: (d) => DSL.listaAlta(tab, d),
        editar: (id, d) => DSL.listaEditar(tab, id, d),
        activar: (id, on) => DSL.listaActivar(tab, id, on),
        nota: C.porId ? null : (n) => `Si cambias el nombre se corrige en sus ${f.n(n)} registros.`,
      });
    },
  };

  function ajustes(body) {
    const aj = DSL.store.state.ajustes;
    body.innerHTML = `
      <form class="aj" id="f-daj">
        <div class="bloque"><h3>Precio del diésel</h3>
          <div class="campos campos--3"><label class="campo"><span>Precio por litro</span><div class="unidad unidad--pre"><b>$</b><input class="mono" name="precioLitro" type="number" step="0.01" min="0" value="${aj.precioLitro}"></div><small class="hint">Se usa para el costo de cada carga y del diésel de más.</small></label></div></div>
        <div class="bloque"><h3>Cuándo avisar</h3>
          <div class="campos campos--3">
            <label class="campo"><span>Alerta si rinde menos de lo normal por</span><div class="unidad"><input class="mono" name="alertaRend" type="number" min="1" max="90" value="${aj.alertaRend}"><b>%</b></div></label>
            <label class="campo"><span>Grave si rinde menos por</span><div class="unidad"><input class="mono" name="graveRend" type="number" min="2" max="95" value="${aj.graveRend}"><b>%</b></div></label>
            <label class="campo"><span>Carga repetida si es antes de</span><div class="unidad"><input class="mono" name="horasSeguidas" type="number" min="1" max="72" value="${aj.horasSeguidas}"><b>horas</b></div></label>
          </div></div>
        <small class="err" id="daj-err"></small>
        <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('save')}Guardar cambios</button></div>
      </form>`;
    MP.icons(body);
    const form = body.querySelector('#f-daj');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (k) => +form.elements[k].value;
      if (!(v('precioLitro') > 0)) { body.querySelector('#daj-err').textContent = 'Escribe el precio por litro.'; return; }
      if (v('graveRend') <= v('alertaRend')) { body.querySelector('#daj-err').textContent = 'El porcentaje grave debe ser mayor que el de alerta.'; return; }
      Object.assign(aj, { precioLitro: v('precioLitro'), alertaRend: v('alertaRend'), graveRend: v('graveRend'), horasSeguidas: v('horasSeguidas') });
      DSL.store.save();
      MP.toast('Cambios guardados', 'Las alertas y los reportes ya usan los nuevos valores.');
      MP.refresh();
    });
  }
})();
