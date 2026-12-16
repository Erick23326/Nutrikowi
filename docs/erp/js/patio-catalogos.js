/* ERP · Supervisión de patio: catálogos editables (áreas, equipos, tipos de hallazgo,
   responsables), plazos por urgencia y programa del reporte semanal. */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;
  const TABS = [
    { id: 'areas', icon: 'map-pin' },
    { id: 'equipos', icon: 'cog' },
    { id: 'categorias', icon: 'tags' },
    { id: 'responsables', icon: 'user-cog' },
    { id: 'urgencias', icon: 'siren', t: 'Urgencias y plazos' },
    { id: 'reporte', icon: 'calendar-clock', t: 'Reporte semanal' },
  ];
  let tab = 'areas';

  MP.views['patio-catalogos'] = {
    titulo: 'Catálogos de supervisión',
    render(main, params) {
      if (params && params.get('t') && TABS.some((t) => t.id === params.get('t'))) tab = params.get('t');
      const st = PAT.store.state;
      const cuenta = (t) => t.id === 'urgencias' ? `${st.urgencias.length} niveles` : t.id === 'reporte' ? (st.ajustes.reporteAuto ? `${PAT.DIAS[st.ajustes.reporteDia]} ${st.ajustes.reporteHora}` : 'apagado') : `${PAT.lista(t.id).filter((x) => x.activo !== false).length} activos`;
      main.innerHTML = `
      <section class="pag">
        <div class="pag__head"><div><h1>Catálogos</h1><p class="lead">Las opciones que se eligen al registrar un hallazgo. Agrega, corrige o da de baja lo que necesites; lo ya registrado se conserva.</p></div></div>
        <nav class="cat__tabs" aria-label="Catálogos de supervisión">${TABS.map((t) => `<a href="#/patio-catalogos?t=${t.id}" class="cat__tab${t.id === tab ? ' is-on' : ''}"${t.id === tab ? ' aria-current="page"' : ''}>${MP.icon(t.icon)}<span class="cat__tt"><span class="cat__tl">${t.t || PAT.LISTAS[t.id].t}</span><span class="cat__tn">${cuenta(t)}</span></span></a>`).join('')}</nav>
        <div id="pc-body"></div>
      </section>`;
      MP.icons(main);
      const body = main.querySelector('#pc-body');
      if (tab === 'urgencias') return urgencias(body);
      if (tab === 'reporte') return reporte(body);
      const C = PAT.LISTAS[tab];
      const areas = st.listas.areas.filter((a) => a.activo !== false);
      const extra = {
        equipos: [{ k: 'area', t: 'Área', opciones: [['', 'General (cualquier área)'], ...areas.map((a) => [a.id, a.nombre])], fmt: (e) => esc(e.area ? PAT.area(e.area).nombre : 'General') }],
        categorias: [{ k: 'icon', t: 'Ícono', opciones: PAT.ICONOS_CAT.map((i) => [i, i]), fmt: (e) => `<span class="cat__ico">${MP.icon(e.icon || 'tags')}</span>` }],
        responsables: [{ k: 'puesto', t: 'Puesto o especialidad' }],
      }[tab] || [];
      const notas = {
        areas: 'Cada área agrupa sus equipos. También puedes agregar una desde el registro con “Otra área”.',
        equipos: 'Un equipo “general” aparece en todas las áreas (por ejemplo, la red contra incendio).',
        categorias: 'El tipo de hallazgo ordena los reportes (eléctrico, fugas, orden y limpieza…).',
        responsables: 'Quienes reciben órdenes de trabajo: personal interno o contratistas.',
      };
      body.innerHTML = `<p class="muted small cat__nota">${MP.icon('info')}${notas[tab]}</p><div id="pc-lista"></div>`;
      MP.icons(body);
      MP.editorLista(body.querySelector('#pc-lista'), {
        items: () => PAT.lista(tab), uno: C.uno, extra,
        usos: (e) => PAT.usos(tab, e),
        alta: (d) => PAT.listaAlta(tab, d),
        editar: (id, d) => PAT.listaEditar(tab, id, d),
        activar: (id, on) => PAT.listaActivar(tab, id, on),
        nota: C.porId ? null : (n) => `Si cambias el nombre se corrige en sus ${f.n(n)} órdenes.`,
      });
    },
  };

  function urgencias(body) {
    const st = PAT.store.state;
    body.innerHTML = `<p class="muted small cat__nota">${MP.icon('info')}El plazo define la fecha compromiso que se propone al registrar. Cambiarlo no mueve las fechas de órdenes ya creadas.</p>
      <form id="f-urg" class="bloque"><div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--edit"><thead><tr><th scope="col">Nivel</th><th scope="col">Nombre</th><th scope="col" class="r">Plazo para corregir</th><th scope="col">Cuándo usarla</th><th scope="col" class="r">Activas</th></tr></thead>
      <tbody>${st.urgencias.map((u) => `<tr><td>${PAT.chipUrg(u.id)}</td>
        <td><input name="n-${u.id}" maxlength="20" value="${esc(u.nombre)}" aria-label="Nombre del nivel ${esc(u.nombre)}"></td>
        <td class="r"><div class="unidad unidad--pre pt-plz"><input class="mono r" name="p-${u.id}" type="number" min="1" max="90" value="${u.plazo}" aria-label="Plazo en días para ${esc(u.nombre)}"><b>días</b></div></td>
        <td><input name="t-${u.id}" maxlength="90" value="${esc(u.texto)}" aria-label="Descripción de ${esc(u.nombre)}"></td>
        <td class="r num">${PAT.activas().filter((h) => h.urgencia === u.id).length}</td></tr>`).join('')}</tbody></table></div>
      <small class="err" id="urg-err"></small>
      <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('save')}Guardar cambios</button></div></form>`;
    MP.icons(body);
    const form = body.querySelector('#f-urg');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nuevos = st.urgencias.map((u) => ({ id: u.id, nombre: form.elements['n-' + u.id].value.trim(), plazo: Math.round(+form.elements['p-' + u.id].value), texto: form.elements['t-' + u.id].value.trim() }));
      if (nuevos.some((u) => !u.nombre)) return (body.querySelector('#urg-err').textContent = 'Cada nivel necesita nombre.');
      if (nuevos.some((u) => !(u.plazo >= 1 && u.plazo <= 90))) return (body.querySelector('#urg-err').textContent = 'El plazo va de 1 a 90 días.');
      if (nuevos.some((u, i) => i && u.plazo < nuevos[i - 1].plazo)) return (body.querySelector('#urg-err').textContent = 'Un nivel menos urgente no puede tener menos días que uno más urgente.');
      nuevos.forEach((n) => Object.assign(st.urgencias.find((u) => u.id === n.id), n));
      PAT.store.save();
      MP.toast('Plazos guardados', 'Los nuevos hallazgos ya usan estos plazos.'); MP.refresh();
    });
  }

  function reporte(body) {
    const aj = PAT.store.state.ajustes;
    const sig = PAT.momentoReporte(PAT.periodo('semana', 0).ini);
    body.innerHTML = `<form id="f-rep" class="bloque pt-rep">
      <div class="pt-rep__ico">${MP.icon('calendar-clock')}</div>
      <div class="pt-rep__b">
        <h3>Reporte semanal automático</h3>
        <p class="muted">Al terminar cada semana se prepara el PDF con gráficas, tablas, órdenes activas y fotos. Aparece listo en Reportes para descargarlo con un clic.</p>
        <label class="pt-switch"><input type="checkbox" name="auto"${aj.reporteAuto ? ' checked' : ''}><span></span>Preparar el reporte cada semana</label>
        <div class="campos campos--3">
          <label class="campo"><span>Día</span><select name="dia">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}"${+aj.reporteDia === d ? ' selected' : ''}>${PAT.DIAS[d].replace(/^\w/, (c) => c.toUpperCase())}</option>`).join('')}</select></label>
          <label class="campo"><span>Hora</span><input type="time" name="hora" value="${esc(aj.reporteHora)}"></label>
        </div>
        <p class="small muted">Próximo: <b>${PAT.DIAS[sig.getDay()]} ${f.date(sig)} a las ${esc(aj.reporteHora)}</b>, con la semana ${PAT.semanaNum(PAT.periodo('semana', 0).ini)}.</p>
        <p class="small pt-rep__nota">${MP.icon('info')}En esta vista previa el reporte queda listo dentro del ERP. En la versión con servidor también se puede enviar por correo a quien indiques.</p>
        <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('save')}Guardar</button></div>
      </div></form>`;
    MP.icons(body);
    const form = body.querySelector('#f-rep');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      aj.reporteAuto = form.elements.auto.checked; aj.reporteDia = +form.elements.dia.value; aj.reporteHora = form.elements.hora.value || '07:00';
      PAT.store.save(); MP.toast('Programa guardado', aj.reporteAuto ? `Cada ${PAT.DIAS[aj.reporteDia]} a las ${aj.reporteHora}.` : 'El reporte automático quedó apagado.'); MP.refresh();
    });
  }
})();
