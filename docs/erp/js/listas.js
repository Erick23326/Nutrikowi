/* Editor genérico de listas (actividades, causas, dictámenes…): agregar, renombrar, dar de baja y reactivar.
   Nada se borra porque los registros guardados apuntan a estas opciones. */
(function () {
  const MP = window.MP, esc = MP.esc;

  // cfg: { items, uno, usos(e), extra:[{k,t,opciones:[[v,t]]|null,tipo,fmt}], alta(d), editar(id,d), activar(id,on), nota }
  MP.editorLista = function (cont, cfg) {
    let editando = null, err = '', errEd = '';
    const extra = cfg.extra || [];
    const control = (x, v, pre) => x.opciones
      ? `<select name="${pre}${x.k}" aria-label="${esc(x.t)}">${x.opciones.map(([o, t]) => `<option value="${esc(o)}"${String(v) === String(o) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : `<input name="${pre}${x.k}" type="${x.tipo || 'text'}" ${x.tipo === 'number' ? 'step="any" min="0"' : 'maxlength="40"'} value="${esc(v == null ? '' : v)}" aria-label="${esc(x.t)}">`;
    const leer = (form, pre) => { const d = { nombre: form.elements[pre + 'nombre'].value }; extra.forEach((x) => { const v = form.elements[pre + x.k].value; d[x.k] = x.tipo === 'number' ? +v || 0 : v; }); return d; };

    function pintar() {
      const items = cfg.items();
      const filas = [...items].sort((a, b) => (a.activo === false) - (b.activo === false));
      cont.innerHTML = `
        <form class="lst__alta" data-f="alta">
          <label class="campo"><span>Agregar ${esc(cfg.uno)}</span><input name="a-nombre" maxlength="60" placeholder="Nombre"></label>
          ${extra.map((x) => `<label class="campo"><span>${esc(x.t)}</span>${control(x, x.opciones ? x.opciones[0][0] : '', 'a-')}</label>`).join('')}
          <div class="campo"><span aria-hidden="true">&nbsp;</span><button class="btn btn--primary" type="submit">${MP.icon('plus')}Agregar</button></div>
          <small class="err lst__err">${esc(err)}</small>
        </form>
        <div class="tabla-wrap tabla-wrap--auto"><table class="tabla tabla--cat"><thead><tr><th scope="col">Nombre</th>${extra.map((x) => `<th scope="col">${esc(x.t)}</th>`).join('')}<th scope="col" class="r">En uso</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
        <tbody>${filas.map((e) => editando === e.id ? `<tr class="is-ed"><td colspan="${extra.length + 3}"><form class="lst__ed" data-f="ed">
            <label class="campo"><span>Nombre</span><input name="e-nombre" maxlength="60" value="${esc(e.nombre)}"></label>
            ${extra.map((x) => `<label class="campo"><span>${esc(x.t)}</span>${control(x, e[x.k], 'e-')}</label>`).join('')}
            <div class="lst__edacc"><button type="button" class="btn btn--ghost btn--sm" data-cancel>Cancelar</button><button type="submit" class="btn btn--primary btn--sm">${MP.icon('save')}Guardar</button></div>
            <small class="err">${esc(errEd)}</small>${cfg.nota && cfg.usos(e) ? `<small class="muted">${esc(cfg.nota(cfg.usos(e)))}</small>` : ''}</form></td></tr>`
          : `<tr class="${e.activo === false ? 'is-baja' : ''}"><th scope="row">${esc(e.nombre)} ${e.activo === false ? MP.chip('muted', 'Dado de baja', 'circle-slash') : ''}</th>
            ${extra.map((x) => `<td>${x.fmt ? x.fmt(e) : esc((x.opciones && (x.opciones.find(([o]) => String(o) === String(e[x.k])) || [])[1]) || e[x.k] || '—')}</td>`).join('')}
            <td class="r num">${MP.f.n(cfg.usos(e))}</td>
            <td class="cat__accw"><div class="cat__acc"><button type="button" class="btn btn--sm btn--ghost" data-ed="${esc(e.id)}">${MP.icon('pencil')}<span class="cat__lbl">Editar</span></button>
              ${e.activo === false ? `<button type="button" class="btn btn--sm btn--ghost" data-on="${esc(e.id)}">${MP.icon('rotate-ccw')}<span class="cat__lbl">Reactivar</span></button>` : `<button type="button" class="btn btn--sm btn--ghost" data-off="${esc(e.id)}">${MP.icon('circle-slash')}<span class="cat__lbl">Dar de baja</span></button>`}</div></td></tr>`).join('')}</tbody></table></div>`;
      MP.icons(cont);
      const fa = cont.querySelector('[data-f=alta]');
      fa.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const r = cfg.alta(leer(fa, 'a-'));
        if (r.error) { err = r.error; pintar(); cont.querySelector('[name=a-nombre]').focus(); return; }
        err = ''; MP.toast(`“${r.item.nombre}” agregado`, 'Ya aparece en las opciones.'); pintar(); cont.querySelector('[name=a-nombre]').focus();
      });
      const fe = cont.querySelector('[data-f=ed]');
      if (fe) {
        fe.querySelector('[name=e-nombre]').focus();
        fe.querySelector('[data-cancel]').addEventListener('click', () => { editando = null; errEd = ''; pintar(); });
        fe.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const r = cfg.editar(editando, leer(fe, 'e-'));
          if (r.error) { errEd = r.error; pintar(); return; }
          editando = null; errEd = '';
          MP.toast('Cambios guardados', r.corregidas ? `También se corrigió en ${MP.f.n(r.corregidas)} registro${r.corregidas === 1 ? '' : 's'}.` : `${r.item.nombre} actualizado.`); pintar();
        });
      }
      cont.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => { editando = b.dataset.ed; errEd = ''; pintar(); }));
      cont.querySelectorAll('[data-off]').forEach((b) => b.addEventListener('click', () => { const e = cfg.activar(b.dataset.off, false); MP.toast(`${e.nombre} dado de baja`, 'Ya no aparece en las opciones; lo guardado se conserva.', 'info'); pintar(); }));
      cont.querySelectorAll('[data-on]').forEach((b) => b.addEventListener('click', () => { const e = cfg.activar(b.dataset.on, true); MP.toast(`${e.nombre} reactivado`, 'Vuelve a aparecer en las opciones.'); pintar(); }));
    }
    pintar();
  };
})();
