/* ERP · Supervisión de patio: registrar un hallazgo. Al guardarlo se crea su orden de trabajo. */
(function () {
  const MP = window.MP, PAT = MP.PAT, f = MP.f, esc = MP.esc;

  const vacio = () => ({ fotos: [], descripcion: '', tipo: 'seg', categoria: '', area: '', equipo: '', fecha: '', urgencia: '', responsable: '', accion: '', compromiso: '', compManual: false });
  let B = vacio(), editId = null, abierto = null, subiendo = 0;
  const SUP = () => MP.store.state.rol === 'supervisor';
  const localDT = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
  const localD = (d) => localDT(d).slice(0, 10);

  PAT.editarOrden = function (id) {
    const h = PAT.store.state.ordenes.find((x) => x.id === id);
    if (!h) return;
    editId = id; abierto = null;
    B = { fotos: [...h.fotos], descripcion: h.descripcion, tipo: h.tipo, categoria: h.categoria, area: h.area, equipo: h.equipo, fecha: localDT(h.fecha), urgencia: h.urgencia, responsable: h.responsable, accion: h.accion, compromiso: localD(h.compromiso), compManual: true };
    MP.closeSheet();
    if (location.hash === '#/patio') MP.refresh(); else location.hash = '#/patio';
  };

  const opts = (l, sel, vacioTxt) => `<option value="">${vacioTxt}</option>${l.filter((x) => x.activo !== false || x.id === sel).map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')}`;

  MP.views.patio = {
    titulo: 'Registrar hallazgo',
    render(main) {
      const st = PAT.store.state;
      const hoy = st.ordenes.filter((h) => h.fecha.slice(0, 10) === MP.iso(MP.TODAY).slice(0, 10)).length;
      const act = PAT.activas();
      const areas = st.listas.areas;
      main.innerHTML = `
      <section class="cap pt-cap">
        <div class="cap__head">
          <div><h1>${editId ? `Corregir orden <span class="mono">${esc(editId)}</span>` : 'Registrar hallazgo'}</h1>
          <p class="lead">${editId ? 'Cambia lo que haga falta y guarda; queda anotado en el historial de la orden.' : SUP() ? 'Toma la foto, describe lo que encontraste y propone quién lo corrige. Al enviarlo, el Jefe de Seguridad Industrial lo revisa, lo aprueba y lo convierte en orden de trabajo.' : 'Toma la foto, describe lo que encontraste y quién lo corrige. Al guardar se crea la orden de trabajo con su fecha compromiso.'}</p></div>
          ${SUP() ? (() => { const m = PAT.misReportes(); const pe = m.filter((x) => x.estado === 'pendiente').length; return `<div class="cap__hoy"><span class="num">${pe}</span><span>esperando aprobación · <a class="link" href="#/patio-mios">ver mis reportes</a> · ${m.filter((x) => x.creado.slice(0, 10) === MP.iso(MP.TODAY).slice(0, 10)).length} enviados hoy</span></div>`; })() : `<div class="cap__hoy"><span class="num">${act.length}</span><span>órdenes activas · <a class="link" href="#/patio-ordenes">${act.filter(PAT.vencida).length} vencidas</a> · ${hoy} registradas hoy</span></div>`}
        </div>
        <div class="cap__grid">
          <form class="cap__form" id="f-pat" novalidate>
            <fieldset class="grupo">
              <legend><span class="grupo__n">1</span>Fotos del hallazgo</legend>
              <div class="pt-drop" id="drop">
                <div class="pt-fotos" id="fotos"></div>
                <div class="pt-drop__acc">
                  <label class="btn btn--primary pt-cam">${MP.icon('camera')}Tomar foto<input type="file" accept="image/*" capture="environment" id="in-cam" class="sr-only"></label>
                  <label class="btn btn--ghost">${MP.icon('image-plus')}Subir imágenes<input type="file" accept="image/*" multiple id="in-fotos" class="sr-only"></label>
                  <span class="muted small">o arrástralas aquí · hasta 6 fotos</span>
                </div>
              </div>
              <small class="err" data-err="fotos"></small>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">2</span>¿Qué encontraste?</legend>
              <div class="seg seg--tipo" role="radiogroup" aria-label="Tipo de supervisión">${PAT.TIPOS.map((t) => `<button type="button" role="radio" class="seg__b" data-tipo="${t.id}">${MP.icon(t.icon)}${t.nombre}</button>`).join('')}</div>
              <label class="campo"><span>Descripción breve</span><textarea name="descripcion" rows="3" maxlength="300" placeholder="Qué se ve, dónde exactamente y qué riesgo tiene. Ej.: Fuga de aceite en la chumacera lado motor; charco bajo el equipo." required></textarea>
                <small class="hint" id="cuenta-desc"></small><small class="err" data-err="descripcion"></small></label>
              <label class="campo"><span>Tipo de hallazgo</span><select name="categoria" required>${opts(st.listas.categorias, B.categoria, 'Elegir…')}</select><small class="err" data-err="categoria"></small></label>
              <div class="campos campos--2">
                <label class="campo"><span>Área donde se encontró</span><select name="area" required>${opts(areas, B.area, 'Elegir área…')}</select><small class="err" data-err="area"></small>
                  <button type="button" class="link prod-add" data-abre="area" aria-expanded="${abierto === 'area'}">${MP.icon('plus')}Otra área</button></label>
                <label class="campo"><span>Equipo</span><select name="equipo" required></select><small class="err" data-err="equipo"></small>
                  <button type="button" class="link prod-add" data-abre="equipo" aria-expanded="${abierto === 'equipo'}">${MP.icon('plus')}Otro equipo</button></label>
              </div>
              <div class="alta alta--fila" data-panel="area"${abierto === 'area' ? '' : ' hidden'}>
                <label class="campo"><span>Nueva área</span><input id="n-area" maxlength="40" placeholder="Por ejemplo: Laboratorio de calidad"><small class="err" id="e-area"></small></label>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cierra>Cancelar</button><button type="button" class="btn btn--primary" data-alta="area">${MP.icon('plus')}Agregar y usar</button></div>
              </div>
              <div class="alta alta--fila" data-panel="equipo"${abierto === 'equipo' ? '' : ' hidden'}>
                <label class="campo"><span>Nuevo equipo <em id="eq-en"></em></span><input id="n-equipo" maxlength="40" placeholder="Por ejemplo: Molino de martillos 3"><small class="err" id="e-equipo"></small></label>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cierra>Cancelar</button><button type="button" class="btn btn--primary" data-alta="equipo">${MP.icon('plus')}Agregar y usar</button></div>
              </div>
              <label class="campo campo--guardia"><span>Fecha y hora del hallazgo</span><div class="unidad"><input type="datetime-local" name="fecha" required><button type="button" class="mini" id="btn-ahora">Ahora</button></div><small class="err" data-err="fecha"></small></label>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">3</span>Grado de urgencia</legend>
              <div class="pt-urg" role="radiogroup" aria-label="Grado de urgencia">${st.urgencias.map((u) => `<button type="button" role="radio" class="pt-urg__b" data-urg="${u.id}" style="--u:${u.color}">
                <span class="pt-urg__bar"></span><span class="pt-urg__n">${MP.icon(u.icon)}${esc(u.nombre)}</span><span class="pt-urg__p">${PAT.plazoTxt(u)}</span><span class="pt-urg__t">${esc(u.texto)}</span></button>`).join('')}</div>
              <small class="err" data-err="urgencia"></small>
            </fieldset>

            <fieldset class="grupo">
              <legend><span class="grupo__n">4</span>Corrección</legend>
              <label class="campo"><span>Acción correctiva recomendada</span><textarea name="accion" rows="3" maxlength="300" placeholder="Qué hay que hacer para eliminar el riesgo. Ej.: Cambiar el retén, limpiar y poner charola de contención." required></textarea><small class="err" data-err="accion"></small></label>
              <div class="campos campos--2">
                <label class="campo"><span>Responsable de la reparación o modificación${SUP() ? ' <em>(propuesto)</em>' : ''}</span><select name="responsable" required></select><small class="err" data-err="responsable"></small>
                  <button type="button" class="link prod-add" data-abre="resp" aria-expanded="${abierto === 'resp'}">${MP.icon('plus')}Otro responsable</button></label>
                <label class="campo"><span>Fecha compromiso</span><input type="date" name="compromiso" required><small class="hint" id="hint-comp">Se calcula con la urgencia; puedes cambiarla.</small><small class="err" data-err="compromiso"></small></label>
              </div>
              <div class="alta alta--fila" data-panel="resp"${abierto === 'resp' ? '' : ' hidden'}>
                <div class="campos campos--2"><label class="campo"><span>Nombre</span><input id="n-resp" maxlength="60" placeholder="Nombre o empresa contratista"></label><label class="campo"><span>Puesto o especialidad</span><input id="n-puesto" maxlength="40" placeholder="Electricista, contratista…"></label></div>
                <small class="err" id="e-resp"></small>
                <div class="alta__acc"><button type="button" class="btn btn--ghost" data-cierra>Cancelar</button><button type="button" class="btn btn--primary" data-alta="resp">${MP.icon('plus')}Agregar y usar</button></div>
              </div>
            </fieldset>

            <div class="cap__acc">
              ${editId ? `<button type="button" class="btn btn--ghost btn--peligro" id="btn-borrar">${MP.icon('trash-2')}Borrar orden</button><button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('x')}Cancelar</button>` : `<button type="button" class="btn btn--ghost" id="btn-limpiar">${MP.icon('eraser')}Limpiar</button>`}
              <button type="submit" class="btn btn--primary btn--lg">${MP.icon(SUP() ? 'send' : 'clipboard-plus')}${editId ? 'Guardar cambios' : SUP() ? 'Enviar al jefe para aprobación' : 'Crear orden de trabajo'}</button>
            </div>
          </form>
          <aside class="pt-ticket" id="ticket" aria-live="polite" aria-label="Vista previa de la orden"></aside>
        </div>

        ${editId ? '' : SUP() ? PAT.seccionMios(4) : `<section class="sec">
          <div class="sec__head sec__head--row"><div><h2>Últimos hallazgos</h2></div><a class="link" href="#/patio-ordenes">Ver todas las órdenes ${MP.icon('arrow-right')}</a></div>
          ${PAT.tarjetas([...st.ordenes].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 8))}
        </section>`}
      </section>`;
      MP.icons(main);
      PAT.pintarFotos(main);
      montar(main);
    },
  };

  function montar(main) {
    const form = main.querySelector('#f-pat');
    const el = (n) => form.elements[n];
    const st = PAT.store.state;
    ['descripcion', 'categoria', 'area', 'fecha', 'accion', 'compromiso'].forEach((k) => (el(k).value = B[k] || ''));

    const llenarEquipos = () => {
      const l = st.listas.equipos.filter((q) => (q.activo !== false || q.id === B.equipo) && (!B.area || q.area === B.area || q.area == null));
      l.sort((a, b) => (a.area == null) - (b.area == null) || a.nombre.localeCompare(b.nombre, 'es'));
      el('equipo').innerHTML = `<option value="">${B.area ? 'Elegir equipo…' : 'Primero elige el área'}</option>${l.map((q) => `<option value="${esc(q.id)}">${esc(q.nombre)}${q.area == null ? ' (general)' : ''}</option>`).join('')}`;
      if (!l.some((q) => q.id === B.equipo)) B.equipo = '';
      el('equipo').value = B.equipo;
      el('equipo').disabled = !B.area;
      main.querySelector('#eq-en').textContent = B.area ? `en ${PAT.area(B.area).nombre}` : '';
    };
    const llenarResp = () => {
      el('responsable').innerHTML = `<option value="">¿Quién lo corrige?</option>${st.listas.responsables.filter((x) => x.activo !== false || x.nombre === B.responsable).map((x) => { const c = PAT.cargaDe(x.nombre); return `<option value="${esc(x.nombre)}">${esc(x.nombre)}${x.puesto ? ` · ${esc(x.puesto)}` : ''} (${c.activas} activas)</option>`; }).join('')}`;
      el('responsable').value = B.responsable;
    };
    llenarEquipos(); llenarResp();

    // Tipo y urgencia
    const pintarSel = () => {
      form.querySelectorAll('[data-tipo]').forEach((b) => { const on = b.dataset.tipo === B.tipo; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
      form.querySelectorAll('[data-urg]').forEach((b) => { const on = b.dataset.urg === B.urgencia; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); b.tabIndex = on || (!B.urgencia && b === form.querySelector('[data-urg]')) ? 0 : -1; });
    };
    form.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => { B.tipo = b.dataset.tipo; pintarSel(); sync(); }));
    form.querySelectorAll('[data-urg]').forEach((b) => {
      b.addEventListener('click', () => { B.urgencia = b.dataset.urg; B.compManual = false; recalcComp(); pintarSel(); limpiarErr('urgencia'); sync(); });
      b.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault(); const l = [...form.querySelectorAll('[data-urg]')]; const i = l.indexOf(b) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
        const n = l[(i + l.length) % l.length]; n.focus(); n.click();
      });
    });
    pintarSel();
    const recalcComp = () => { if (B.compManual || !B.urgencia) return; B.compromiso = localD(PAT.compromiso(B.fecha ? new Date(B.fecha) : new Date(), B.urgencia)); el('compromiso').value = B.compromiso; };

    // Campos de texto y selección
    form.addEventListener('input', (e) => {
      const n = e.target.name; if (!n) return;
      B[n] = e.target.value;
      if (n === 'compromiso') B.compManual = true;
      if (n === 'fecha') recalcComp();
      limpiarErr(n); sync();
    });
    form.addEventListener('change', (e) => {
      const n = e.target.name; if (!n) return;
      B[n] = e.target.value;
      if (n === 'area') llenarEquipos();
      if (n === 'categoria' && !B.tipo) B.tipo = 'seg';
      limpiarErr(n); sync();
    });
    main.querySelector('#btn-ahora').addEventListener('click', () => { B.fecha = localDT(new Date()); el('fecha').value = B.fecha; recalcComp(); limpiarErr('fecha'); sync(); });
    if (!B.fecha) { B.fecha = localDT(new Date()); el('fecha').value = B.fecha; }

    // Altas en línea: área, equipo y responsable
    const panel = (k) => main.querySelector(`[data-panel=${k}]`);
    main.querySelectorAll('[data-abre]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.abre; abierto = abierto === k ? null : k;
      ['area', 'equipo', 'resp'].forEach((x) => { panel(x).hidden = x !== abierto; main.querySelector(`[data-abre=${x}]`).setAttribute('aria-expanded', x === abierto); });
      if (abierto) panel(abierto).querySelector('input').focus();
    }));
    main.querySelectorAll('[data-cierra]').forEach((b) => b.addEventListener('click', () => { const k = abierto; abierto = null; panel(k).hidden = true; main.querySelector(`[data-abre=${k}]`).setAttribute('aria-expanded', false); main.querySelector(`[data-abre=${k}]`).focus(); }));
    const alta = {
      area() {
        const r = PAT.listaAlta('areas', { nombre: main.querySelector('#n-area').value });
        if (r.error) return main.querySelector('#e-area').textContent = r.error;
        B.area = r.item.id; B.equipo = ''; MP.toast(`Área “${r.item.nombre}” agregada`, 'La puedes editar o dar de baja en Catálogos.'); return true;
      },
      equipo() {
        if (!B.area) return main.querySelector('#e-equipo').textContent = 'Primero elige el área.';
        const r = PAT.listaAlta('equipos', { nombre: main.querySelector('#n-equipo').value, area: B.area });
        if (r.error) return main.querySelector('#e-equipo').textContent = r.error;
        B.equipo = r.item.id; MP.toast(`Equipo “${r.item.nombre}” agregado`, `Quedó en ${PAT.area(B.area).nombre}.`); return true;
      },
      resp() {
        const r = PAT.listaAlta('responsables', { nombre: main.querySelector('#n-resp').value, puesto: main.querySelector('#n-puesto').value.trim() });
        if (r.error) return main.querySelector('#e-resp').textContent = r.error;
        B.responsable = r.item.nombre; MP.toast(`${r.item.nombre} agregado`, 'Ya puedes asignarle órdenes.'); return true;
      },
    };
    main.querySelectorAll('[data-alta]').forEach((b) => b.addEventListener('click', () => { if (alta[b.dataset.alta]() === true) { abierto = null; MP.refresh(); } }));
    ['n-area', 'n-equipo', 'n-resp', 'n-puesto'].forEach((id) => main.querySelector('#' + id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); panel(abierto).querySelector('[data-alta]').click(); } }));

    // Fotos
    const fotosEl = main.querySelector('#fotos');
    const pintarFotos = () => {
      fotosEl.innerHTML = B.fotos.map((ref, i) => `<figure class="pt-foto">${PAT.img(ref, `Foto ${i + 1} del hallazgo`)}<button type="button" class="pt-foto__x" data-quitar="${i}" aria-label="Quitar foto ${i + 1}">${MP.icon('x')}</button>${i === 0 ? '<span class="pt-foto__p">Principal</span>' : `<button type="button" class="pt-foto__p pt-foto__p--b" data-principal="${i}">Hacer principal</button>`}</figure>`).join('')
        + Array.from({ length: subiendo }, () => '<figure class="pt-foto pt-foto--carga"><span class="spin" aria-hidden="true"></span><span class="sr-only">Procesando foto</span></figure>').join('')
        + (!B.fotos.length && !subiendo ? `<div class="pt-drop__vacio">${MP.icon('camera')}<strong>Agrega una foto del hallazgo</strong><span>Que se vea el problema y algo de contexto (el equipo o el área).</span></div>` : '');
      MP.icons(fotosEl); PAT.pintarFotos(fotosEl);
      fotosEl.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', () => { const [ref] = B.fotos.splice(+b.dataset.quitar, 1); if (!editId) PAT.fotos.del(ref); pintarFotos(); sync(); }));
      fotosEl.querySelectorAll('[data-principal]').forEach((b) => b.addEventListener('click', () => { const [ref] = B.fotos.splice(+b.dataset.principal, 1); B.fotos.unshift(ref); pintarFotos(); sync(); }));
    };
    const agregar = async (files) => {
      const l = [...files].filter((x) => /^image\//.test(x.type)).slice(0, Math.max(0, 6 - B.fotos.length));
      if (!l.length) { if (files.length) MP.toast('Solo se aceptan imágenes', B.fotos.length >= 6 ? 'Ya tienes 6 fotos.' : 'Elige un archivo JPG, PNG o HEIC convertido.', 'warn'); return; }
      subiendo += l.length; pintarFotos();
      for (const file of l) {
        try { const data = await PAT.comprimir(file); const ref = await PAT.fotos.put(data); B.fotos.push(ref); } catch (e) { MP.toast('No se pudo leer una imagen', file.name, 'warn'); }
        subiendo--; pintarFotos();
      }
      limpiarErr('fotos'); sync();
    };
    main.querySelector('#in-fotos').addEventListener('change', (e) => { agregar(e.target.files); e.target.value = ''; });
    main.querySelector('#in-cam').addEventListener('change', (e) => { agregar(e.target.files); e.target.value = ''; });
    const drop = main.querySelector('#drop');
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
    drop.addEventListener('drop', (e) => agregar(e.dataTransfer.files));
    pintarFotos();

    // Guardar, limpiar, borrar
    const limpiarErr = (n) => { const m = form.querySelector(`[data-err=${n}]`); if (m) m.textContent = ''; const i = form.elements[n]; if (i && i.removeAttribute) i.removeAttribute('aria-invalid'); };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = {};
      if (!B.fotos.length) err.fotos = 'Agrega al menos una foto: es la evidencia del hallazgo.';
      if (B.descripcion.trim().length < 10) err.descripcion = 'Describe el hallazgo (mínimo 10 letras).';
      ['categoria', 'area', 'equipo', 'responsable'].forEach((k) => { if (!B[k]) err[k] = 'Elige una opción.'; });
      if (!B.fecha) err.fecha = 'Escribe la fecha.'; else if (new Date(B.fecha) > new Date(Date.now() + 5 * 60e3)) err.fecha = 'La fecha no puede ser futura.';
      if (!B.urgencia) err.urgencia = 'Elige qué tan urgente es.';
      if (B.accion.trim().length < 6) err.accion = 'Escribe qué hay que hacer.';
      if (!B.compromiso) err.compromiso = 'Escribe la fecha compromiso.'; else if (B.fecha && B.compromiso < B.fecha.slice(0, 10)) err.compromiso = 'No puede ser antes del hallazgo.';
      form.querySelectorAll('[data-err]').forEach((m) => (m.textContent = err[m.dataset.err] || ''));
      Object.keys(err).forEach((k) => form.elements[k] && form.elements[k].setAttribute && form.elements[k].setAttribute('aria-invalid', 'true'));
      const k1 = Object.keys(err)[0];
      if (k1) {
        const t = k1 === 'fotos' ? form.querySelector('#in-fotos') : k1 === 'urgencia' ? form.querySelector('[data-urg]') : form.elements[k1];
        t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.focus({ preventScroll: true });
        MP.toast('Faltan datos', err[k1], 'warn'); return;
      }
      const comp = new Date(B.compromiso + 'T23:59');
      const datos = { fotos: [...B.fotos], descripcion: B.descripcion.trim(), tipo: B.tipo, categoria: B.categoria, area: B.area, equipo: B.equipo, fecha: MP.iso(new Date(B.fecha)), urgencia: B.urgencia, responsable: B.responsable, accion: B.accion.trim(),
        compromiso: B.compManual ? MP.iso(comp) : PAT.compromiso(new Date(B.fecha), B.urgencia) };
      if (SUP() && !editId) {
        const sl = PAT.enviarHallazgo(datos);
        B = vacio(); abierto = null;
        MP.toast(`Hallazgo ${sl.id} enviado`, 'El Jefe de Seguridad Industrial lo revisará y lo convertirá en orden de trabajo.');
        MP.refresh(); return;
      }
      const h = PAT.guardarOrden(datos, editId);
      const era = editId;
      B = vacio(); editId = null; abierto = null;
      MP.toast(era ? `Orden ${h.id} actualizada` : `Orden ${h.id} creada`, `${PAT.urg(h.urgencia).nombre} · ${h.responsable} · compromiso ${f.dateS(h.compromiso)}.`);
      if (era) { location.hash = '#/patio-ordenes'; setTimeout(() => PAT.fichaOrden(h.id), 60); } else { MP.refresh(); setTimeout(() => PAT.fichaOrden(h.id), 60); }
    });
    main.querySelector('#btn-limpiar').addEventListener('click', () => {
      if (!editId) B.fotos.forEach((r) => PAT.fotos.del(r));
      const era = editId; B = vacio(); editId = null; abierto = null;
      if (era) location.hash = '#/patio-ordenes'; else MP.refresh();
    });
    const bb = main.querySelector('#btn-borrar');
    if (bb) {
      let armado = null;
      bb.addEventListener('click', () => {
        if (!armado) { bb.innerHTML = `${MP.icon('trash-2')}Toca otra vez para borrar`; MP.icons(bb); armado = setTimeout(() => { armado = null; bb.innerHTML = `${MP.icon('trash-2')}Borrar orden`; MP.icons(bb); }, 4000); return; }
        clearTimeout(armado); const id = editId; PAT.borrar(id); B = vacio(); editId = null;
        MP.toast(`Orden ${id} borrada`, 'Ya no aparece en reportes ni en el tablero.', 'info'); location.hash = '#/patio-ordenes';
      });
    }

    function sync() { pintarTicket(main.querySelector('#ticket')); }
    sync();
  }

  // Vista previa: así se verá la orden y lo que el sistema ya sabe del equipo y del responsable
  function pintarTicket(el) {
    const u = B.urgencia ? PAT.urg(B.urgencia) : null;
    const eq = B.equipo ? PAT.equipo(B.equipo) : null;
    const hist = B.equipo ? PAT.historialEquipo(B.equipo, 90, editId) : [];
    const carga = B.responsable ? PAT.cargaDe(B.responsable) : null;
    const comp = B.compromiso ? new Date(B.compromiso + 'T23:59') : null;
    const horas = comp ? (comp - (B.fecha ? new Date(B.fecha) : new Date())) / 36e5 : null;
    const faltan = [!B.fotos.length && 'foto', B.descripcion.trim().length < 10 && 'descripción', !B.area && 'área', !B.equipo && 'equipo', !B.urgencia && 'urgencia', !B.responsable && 'responsable', B.accion.trim().length < 6 && 'acción correctiva'].filter(Boolean);
    el.style.setProperty('--u', u ? u.color : '#5F6B78');
    el.innerHTML = `
      <div class="pt-ticket__foto">${B.fotos[0] ? PAT.img(B.fotos[0], 'Foto principal') : `<div class="pt-ticket__sinfoto">${MP.icon('image')}<span>La foto principal aparece aquí</span></div>`}
        ${B.fotos.length > 1 ? `<span class="pt-ticket__mas">+${B.fotos.length - 1}</span>` : ''}</div>
      <div class="pt-ticket__band"><span>${u ? `${MP.icon(u.icon)}Urgencia ${esc(u.nombre.toLowerCase())}` : 'Sin urgencia'}</span><b class="mono">${esc(editId || (SUP() ? PAT.nextSolicitud() : PAT.store.nextId()))}</b></div>
      <div class="pt-ticket__body">
        <p class="pt-ticket__k">${MP.icon(PAT.tipo(B.tipo).icon)}${PAT.tipo(B.tipo).nombre}${B.categoria ? ` · ${esc(PAT.cat(B.categoria).nombre)}` : ''}</p>
        <p class="pt-ticket__d">${B.descripcion.trim() ? esc(B.descripcion.trim()) : '<span class="pt-ticket__ph">Descripción del hallazgo</span>'}</p>
        <dl class="pt-ticket__dl">
          <div><dt>Dónde</dt><dd>${B.area ? esc(PAT.area(B.area).nombre) : '—'}${eq ? ` · ${esc(eq.nombre)}` : ''}</dd></div>
          <div><dt>Corrige</dt><dd>${B.responsable ? esc(B.responsable) : '—'}</dd></div>
          <div><dt>Compromiso</dt><dd class="num">${comp ? `${f.date(comp)}${horas != null && horas > 0 ? ` <small>· ${PAT.tiempo(horas)}</small>` : ''}` : '—'}</dd></div>
        </dl>
        ${B.accion.trim() ? `<p class="pt-ticket__acc">${MP.icon('wrench')}<span>${esc(B.accion.trim())}</span></p>` : ''}
      </div>
      <div class="revisara">
        <h3>${faltan.length ? `Falta: ${faltan.join(', ')}` : 'Lista para crear la orden'}</h3>
        <ul>
          ${hist.length ? `<li class="n${hist.length >= 3 ? 3 : 2}">${MP.icon('repeat-2')}<span><b>${esc(eq.nombre)}</b> ya tuvo ${hist.length} hallazgo${hist.length > 1 ? 's' : ''} en 90 días${hist[0] ? ` (el último: ${esc(hist[0].descripcion.replace(/[.;].*$/, '').toLowerCase())}, ${f.dateS(hist[0].fecha)})` : ''}. ${hist.length >= 3 ? 'Considera una revisión de fondo.' : ''}</span></li>` : ''}
          ${carga ? `<li class="n${carga.vencidas ? 2 : 0}">${MP.icon('user-cog')}<span>${esc(B.responsable)} tiene ${carga.activas} ${carga.activas === 1 ? 'orden' : 'órdenes'} activa${carga.activas === 1 ? '' : 's'}${carga.vencidas ? `, ${carga.vencidas} vencida${carga.vencidas > 1 ? 's' : ''}` : ''}${carga.criticas ? ` y ${carga.criticas} crítica${carga.criticas > 1 ? 's' : ''}` : ''}.</span></li>` : ''}
          ${u && u.id === 'critica' ? `<li class="n3">${MP.icon('siren')}<span>Crítica: aísla el área o detén el equipo hasta corregir. Avisa al responsable en persona.</span></li>` : ''}
          ${!hist.length && !carga && !(u && u.id === 'critica') ? `<li class="n0">${MP.icon('info')}<span>Al elegir equipo y responsable verás aquí su historial y carga de trabajo.</span></li>` : ''}
        </ul>
      </div>`;
    MP.icons(el); PAT.pintarFotos(el);
  }
})();
