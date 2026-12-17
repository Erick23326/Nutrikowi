/* ERP en la nube · herramientas del jefe: usuarios, respaldo y espacio usado del plan gratis. */
(function () {
  const MP = window.MP, esc = MP.esc;
  if (!MP.nube || !MP.nube.activa) return;
  const sb = MP.nube.sb;
  const ROLES = [
    ['almacenista', 'Almacenista', 'clipboard-pen', 'Registra recepciones de materias primas y ve sus registros.'],
    ['supervisor', 'Supervisor de patio', 'hard-hat', 'Registra hallazgos del patio y sigue su aprobación.'],
    ['jefe', 'Jefe de Seguridad Industrial', 'shield-check', 'Ve y aprueba todo; administra usuarios.'],
  ];
  const ROL = Object.fromEntries(ROLES.map((r) => [r[0], r]));

  // ------------------------------------------------------------------
  // Usuarios
  // ------------------------------------------------------------------
  MP.nube.usuarios = async function () {
    const { data, error } = await sb.from('perfiles').select('id,usuario,nombre,rol,activo,creado').order('activo', { ascending: false }).order('nombre');
    if (error) { MP.toast('Sin conexión', 'No se pudo cargar la lista de usuarios.', 'warn'); return; }
    const yo = MP.usuario.id;
    MP.openSheet(`<div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div><h2 id="sheet-title">Usuarios del ERP</h2><p class="lead">Cada persona entra con su usuario y contraseña, y solo ve lo de su puesto. No necesitan correo.</p>
      <ul class="us-lista">${data.map((u) => `<li class="us${u.activo ? '' : ' us--baja'}" data-id="${u.id}">
        ${MP.avatar ? MP.avatar(u.nombre) : ''}
        <div class="us__txt"><b>${esc(u.nombre)}${u.id === yo ? ' <small>(tú)</small>' : ''}</b><span>${MP.icon(ROL[u.rol][2])}${esc(ROL[u.rol][1])} · usuario <code>${esc(u.usuario)}</code></span>${u.activo ? '' : MP.chip('muted', 'Dado de baja')}</div>
        <div class="us__acc">
          <button type="button" class="btn btn--ghost btn--sm" data-pw="${u.id}">${MP.icon('key-round')}Contraseña</button>
          ${u.id === yo ? '' : `<button type="button" class="btn btn--ghost btn--sm" data-act="${u.id}" data-v="${u.activo ? 0 : 1}">${MP.icon(u.activo ? 'user-x' : 'user-check')}${u.activo ? 'Dar de baja' : 'Reactivar'}</button>`}
        </div></li>`).join('')}</ul>
      <form class="us-f" id="f-us" novalidate>
        <h3>${MP.icon('user-plus')}Dar de alta</h3>
        <fieldset class="us-roles"><legend>Puesto</legend>${ROLES.map(([id, n, ic, d], i) => `<label class="us-rol"><input type="radio" name="rol" value="${id}"${i === 0 ? ' checked' : ''}><span>${MP.icon(ic)}<b>${esc(n)}</b><small>${esc(d)}</small></span></label>`).join('')}</fieldset>
        <div class="campos campos--3">
          <label class="campo"><span>Nombre completo</span><input name="nombre" maxlength="80" autocomplete="off" required></label>
          <label class="campo"><span>Usuario</span><input name="usuario" maxlength="30" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="ej. ivan.lugo" required><small>Minúsculas, sin espacios.</small></label>
          <label class="campo"><span>Contraseña inicial</span><div class="us-pass"><input name="password" maxlength="72" autocomplete="off" required><button type="button" class="icon-btn" data-gen aria-label="Generar contraseña">${MP.icon('dices')}</button></div><small>Al menos 8 caracteres. Dásela en persona.</small></label>
        </div>
        <p class="acceso__err" role="alert"></p>
        <div class="cap__acc"><button class="btn btn--primary" type="submit">${MP.icon('user-plus')}Crear usuario</button></div>
      </form>`, (root) => {
      const f = root.querySelector('#f-us');
      const gen = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; const a = new Uint32Array(10); crypto.getRandomValues(a); return Array.from(a, (n) => c[n % c.length]).join(''); };
      f.password.value = gen();
      root.querySelector('[data-gen]').addEventListener('click', () => { f.password.value = gen(); });
      f.nombre.addEventListener('input', () => {
        if (f.usuario.dataset.tocado) return;
        const p = f.nombre.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/);
        f.usuario.value = p.length > 1 ? `${p[0]}.${p[1]}`.slice(0, 30) : (p[0] || '');
      });
      f.usuario.addEventListener('input', () => { f.usuario.dataset.tocado = 1; });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = f.querySelector('.acceso__err'), b = f.querySelector('[type=submit]');
        const datos = { accion: 'crear', nombre: f.nombre.value.trim(), usuario: f.usuario.value.trim().toLowerCase(), rol: f.rol.value, password: f.password.value };
        b.disabled = true; err.textContent = '';
        const r = await MP.nube.funcion(datos);
        b.disabled = false;
        if (r.error) { err.textContent = r.error; return; }
        await MP.nube.usuarios();
        credencial(datos);
      });
      root.querySelectorAll('[data-pw]').forEach((b) => b.addEventListener('click', () => nuevaPass(data.find((u) => u.id === b.dataset.pw))));
      root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async () => {
        if (!b.dataset.armado) { b.dataset.armado = 1; b.lastChild.textContent = b.dataset.v === '1' ? 'Toca para confirmar' : 'Toca para confirmar la baja'; setTimeout(() => { delete b.dataset.armado; }, 4000); return; }
        b.disabled = true;
        const r = await MP.nube.funcion({ accion: 'activo', id: b.dataset.act, activo: b.dataset.v === '1' });
        if (r.error) { b.disabled = false; MP.toast('No se pudo', r.error, 'warn'); return; }
        MP.toast(b.dataset.v === '1' ? 'Usuario reactivado' : 'Usuario dado de baja', b.dataset.v === '1' ? 'Ya puede volver a entrar.' : 'Ya no puede entrar al ERP. Lo que capturó se conserva.');
        MP.nube.usuarios();
      }));
    });
  };

  // Tarjeta con el usuario y la contraseña para dárselos a la persona
  function credencial(d, titulo = 'Usuario creado') {
    MP.openSheet(`<div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div><h2 id="sheet-title">${esc(titulo)}</h2><p class="lead">Dale estos datos a ${esc(d.nombre)} en persona. Puede cambiar su contraseña desde su menú.</p>
      <div class="us-cred">
        <p><span>Dirección</span><b class="mono">${esc(location.origin + location.pathname)}</b></p>
        <p><span>Usuario</span><b class="mono">${esc(d.usuario)}</b></p>
        <p><span>Contraseña</span><b class="mono">${esc(d.password)}</b></p>
        <p><span>Puesto</span><b>${esc(ROL[d.rol] ? ROL[d.rol][1] : '')}</b></p>
      </div>
      <div class="cap__acc"><button type="button" class="btn btn--ghost" data-copiar>${MP.icon('copy')}Copiar</button><button type="button" class="btn btn--primary" data-volver>${MP.icon('users-round')}Volver a usuarios</button></div>`, (root) => {
      root.querySelector('[data-copiar]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(`ERP Nutrikowi\n${location.origin + location.pathname}\nUsuario: ${d.usuario}\nContraseña: ${d.password}`); MP.toast('Copiado', 'Pégalo en un mensaje para la persona.'); } catch (e) { MP.toast('No se pudo copiar', 'Anótalo a mano.', 'warn'); }
      });
      root.querySelector('[data-volver]').addEventListener('click', MP.nube.usuarios);
    });
  }

  function nuevaPass(u) {
    const c = 'abcdefghjkmnpqrstuvwxyz23456789'; const a = new Uint32Array(10); crypto.getRandomValues(a);
    const sug = Array.from(a, (n) => c[n % c.length]).join('');
    MP.openSheet(`<div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div><h2 id="sheet-title">Nueva contraseña</h2><p class="lead">Para ${esc(u.nombre)} (<code>${esc(u.usuario)}</code>). La anterior deja de funcionar.</p>
      <form class="us-f" id="f-np" novalidate>
        <label class="campo"><span>Contraseña nueva</span><input name="p" value="${sug}" maxlength="72" autocomplete="off" required><small>Al menos 8 caracteres.</small></label>
        <p class="acceso__err" role="alert"></p>
        <div class="cap__acc"><button type="button" class="btn btn--ghost" data-volver>Cancelar</button><button class="btn btn--primary" type="submit">${MP.icon('key-round')}Asignar</button></div>
      </form>`, (root) => {
      const f = root.querySelector('#f-np');
      root.querySelector('[data-volver]').addEventListener('click', MP.nube.usuarios);
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); const err = f.querySelector('.acceso__err');
        if (f.p.value.length < 8) { err.textContent = 'Al menos 8 caracteres.'; return; }
        const r = await MP.nube.funcion({ accion: 'password', id: u.id, password: f.p.value });
        if (r.error) { err.textContent = r.error; return; }
        credencial({ ...u, password: f.p.value }, 'Contraseña asignada');
      });
    });
  }

  // ------------------------------------------------------------------
  // Respaldo: un archivo de Excel con una hoja por tipo de registro (y el JSON completo)
  // ------------------------------------------------------------------
  const NOMBRES = { mp: 'Materias primas', diesel: 'Diésel', patio: 'Patio', cap: 'Capacitación' };
  const xmlEsc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const celda = (v) => {
    if (v == null || v === '') return '<Cell/>';
    if (typeof v === 'number' && isFinite(v)) return `<Cell><Data ss:Type="Number">${v}</Data></Cell>`;
    if (typeof v === 'boolean') return `<Cell><Data ss:Type="String">${v ? 'Sí' : 'No'}</Data></Cell>`;
    return `<Cell><Data ss:Type="String">${xmlEsc(typeof v === 'object' ? JSON.stringify(v) : v).slice(0, 32000)}</Data></Cell>`;
  };
  MP.nube.respaldo = async function () {
    MP.toast('Preparando respaldo', 'Descargando todo de la nube…', 'info');
    const filas = []; const POR = 1000;
    for (let i = 0; ; i += POR) {
      const { data, error } = await sb.from('registros').select('modulo,coleccion,id,datos,borrado,creado,actualizado').eq('borrado', false).order('modulo').order('coleccion').order('creado').range(i, i + POR - 1);
      if (error) { MP.toast('Sin conexión', 'No se pudo descargar el respaldo.', 'warn'); return; }
      filas.push(...data); if (data.length < POR) break;
    }
    const grupos = new Map();
    filas.forEach((r) => { if (r.id === '_') return; const g = `${NOMBRES[r.modulo]} - ${r.coleccion}`.slice(0, 31); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(r.datos); });
    const hojas = [...grupos].map(([nombre, xs]) => {
      const cols = [...new Set(xs.flatMap((x) => Object.keys(x || {})))];
      return `<Worksheet ss:Name="${xmlEsc(nombre)}"><Table><Row>${cols.map((c) => `<Cell ss:StyleID="h"><Data ss:Type="String">${xmlEsc(c)}</Data></Cell>`).join('')}</Row>${xs.map((x) => `<Row>${cols.map((c) => celda(x[c])).join('')}</Row>`).join('')}</Table></Worksheet>`;
    });
    const config = filas.filter((r) => r.id === '_');
    hojas.push(`<Worksheet ss:Name="Catálogos y ajustes"><Table><Row><Cell ss:StyleID="h"><Data ss:Type="String">Módulo</Data></Cell><Cell ss:StyleID="h"><Data ss:Type="String">Clave</Data></Cell><Cell ss:StyleID="h"><Data ss:Type="String">Contenido</Data></Cell></Row>${config.map((r) => `<Row>${celda(NOMBRES[r.modulo])}${celda(r.coleccion)}${celda(r.datos)}</Row>`).join('')}</Table></Worksheet>`);
    const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#FCE3CC" ss:Pattern="Solid"/></Style></Styles>${hojas.join('')}</Workbook>`;
    const fecha = MP.iso(new Date()).slice(0, 10);
    const bajar = (contenido, tipo, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenido], { type: tipo })); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
    bajar(xml, 'application/vnd.ms-excel', `NUTRIKOWI-respaldo-${fecha}.xls`);
    setTimeout(() => bajar(JSON.stringify({ fecha, registros: filas }), 'application/json', `NUTRIKOWI-respaldo-${fecha}.json`), 600);
    localStorage.setItem('nutrikowi.ultimoRespaldo', fecha);
    MP.toast('Respaldo descargado', `${filas.length.toLocaleString('es-MX')} registros. Guárdalo en una USB o en Drive; hazlo cada mes.`);
  };

  // ------------------------------------------------------------------
  // Espacio usado frente a los límites del plan gratis
  // ------------------------------------------------------------------
  const LIM = { datos: 500 * 1024 * 1024, fotos: 1024 * 1024 * 1024 };
  const mb = (b) => `${(b / 1048576).toLocaleString('es-MX', { maximumFractionDigits: b < 10485760 ? 1 : 0 })} MB`;
  MP.nube.espacio = async function () {
    const { data, error } = await sb.rpc('espacio');
    if (error || !data) { MP.toast('Sin conexión', 'No se pudo consultar el espacio.', 'warn'); return; }
    const barra = (usado, lim, titulo, nota) => {
      const p = Math.min(100, (usado / lim) * 100), tono = p >= 85 ? 'danger' : p >= 65 ? 'warn' : 'ok';
      return `<div class="esp"><div class="esp__t"><b>${titulo}</b><span class="mono">${mb(usado)} de ${mb(lim)}</span></div>
        <div class="esp__bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-label="${titulo}"><i class="esp__fill esp__fill--${tono}" style="width:${Math.max(p, 1.5)}%"></i></div>
        <small>${Math.round(p)} % usado · ${nota}</small></div>`;
    };
    const ult = localStorage.getItem('nutrikowi.ultimoRespaldo');
    MP.openSheet(`<div class="ficha__bar"><button type="button" class="icon-btn" data-close aria-label="Cerrar">${MP.icon('x')}</button></div><h2 id="sheet-title">Espacio usado</h2><p class="lead">El plan gratis tiene límites. Con este uso normal alcanzan para varios años.</p>
      ${barra(data.datos, LIM.datos, 'Registros', 'recepciones, cargas, órdenes, cursos y bitácora')}
      ${barra(data.fotos, LIM.fotos, 'Fotos', `${data.fotosN.toLocaleString('es-MX')} ${data.fotosN === 1 ? 'foto guardada' : 'fotos guardadas'}`)}
      <div class="bloque esp__nota">${MP.icon('info')}<p>Si alguna barra pasa del 85 %, descarga un respaldo y avísanos para archivar lo más antiguo. Último respaldo desde este equipo: <b>${ult ? MP.f.dateS(ult) : 'ninguno'}</b>.</p></div>
      <div class="cap__acc"><button type="button" class="btn btn--primary" data-resp>${MP.icon('download')}Descargar respaldo</button></div>`, (root) => {
      root.querySelector('[data-resp]').addEventListener('click', MP.nube.respaldo);
    });
  };
})();
