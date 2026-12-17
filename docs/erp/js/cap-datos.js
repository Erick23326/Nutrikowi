/* ERP · Capacitación: padrón de trabajadores, catálogo de cursos, sesiones (programadas y
   realizadas) y registros por trabajador con vigencia y constancia DC-3. Todo es ficticio.
   El estado de cada trabajador frente a cada curso se calcula: vigente, por vencer, vencido o pendiente. */
(function () {
  const MP = window.MP;
  const CAP = (MP.CAP = {});
  const D = 864e5;
  const p2 = (n) => String(n).padStart(2, '0');
  const dia = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const deDia = (s) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const hoy0 = () => { const d = new Date(MP.TODAY); d.setHours(0, 0, 0, 0); return d; };
  const masDias = (s, n) => { const d = deDia(s); d.setDate(d.getDate() + n); return dia(d); };
  const masMeses = (s, n) => { const d = deDia(s); const k = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(k, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return dia(d); };
  CAP.dia = dia; CAP.deDia = deDia; CAP.masDias = masDias; CAP.masMeses = masMeses;
  CAP.hoy = () => dia(hoy0());
  CAP.diasEntre = (a, b) => Math.round((deDia(b) - deDia(a)) / D);

  // ------------------------------------------------------------------
  // Estados (colores validados; siempre con ícono y nombre)
  // ------------------------------------------------------------------
  CAP.EST = {
    vencido: { id: 'vencido', nombre: 'Vencido', tono: 'danger', color: '#B42318', icon: 'calendar-x-2', orden: 0 },
    pendiente: { id: 'pendiente', nombre: 'Pendiente', tono: 'muted', color: '#A9B1BA', icon: 'circle-dashed', orden: 1 },
    porvencer: { id: 'porvencer', nombre: 'Por vencer', tono: 'warn', color: '#D08A00', icon: 'calendar-clock', orden: 2 },
    vigente: { id: 'vigente', nombre: 'Vigente', tono: 'ok', color: '#23774A', icon: 'circle-check', orden: 3 },
  };
  CAP.PROG = { nombre: 'Programado', tono: 'info', color: '#2F6DA5', icon: 'calendar-plus' };
  CAP.ORDEN_EST = ['vencido', 'pendiente', 'porvencer', 'vigente'];

  // ------------------------------------------------------------------
  // Catálogos base
  // ------------------------------------------------------------------
  const BASE_GRUPOS = [
    ['produccion', 'Producción'], ['almacen', 'Almacén y embarques'], ['mant', 'Mantenimiento'], ['logistica', 'Logística y transporte'],
    ['calidad', 'Calidad y laboratorio'], ['admin', 'Administración'], ['vigilancia', 'Seguridad patrimonial'],
  ].map(([id, nombre]) => ({ id, nombre, activo: true }));

  // [id, nombre, grupo, cuántos en la demostración]
  const BASE_PUESTOS = [
    ['op-molino', 'Operador de molino', 'produccion', 5], ['op-pelet', 'Operador de peletizadora', 'produccion', 5], ['op-mezcla', 'Operador de mezcladora', 'produccion', 3],
    ['ayudante', 'Ayudante general', 'produccion', 8], ['sup-prod', 'Supervisor de producción', 'produccion', 3],
    ['almacenista', 'Almacenista', 'almacen', 3], ['montacarguista', 'Montacarguista', 'almacen', 5], ['estibador', 'Estibador', 'almacen', 6],
    ['mecanico', 'Mecánico', 'mant', 4], ['electricista', 'Electricista', 'mant', 2], ['soldador', 'Soldador', 'mant', 2], ['jefe-mant', 'Jefe de mantenimiento', 'mant', 1],
    ['chofer', 'Chofer de tractocamión', 'logistica', 5], ['chofer-rep', 'Chofer de reparto', 'logistica', 2],
    ['analista', 'Analista de laboratorio', 'calidad', 2], ['muestreador', 'Muestreador', 'calidad', 2],
    ['aux-admin', 'Auxiliar administrativo', 'admin', 2], ['rh', 'Recursos humanos', 'admin', 1], ['compras', 'Compras', 'admin', 1],
    ['guardia', 'Guardia de seguridad', 'vigilancia', 4],
  ];

  // Cursos: vigencia en meses (0 = no vence). "aplica" dice a quién le corresponde.
  const BASE_CURSOS = [
    { id: 'induccion', nombre: 'Inducción a seguridad e higiene', clave: 'Reglamento interno', tipo: 'interno', dc3: false, vigencia: 0, horas: 4, icon: 'door-open', aplica: { todos: true, grupos: [], puestos: [] } },
    { id: 'epp', nombre: 'Uso y cuidado del equipo de protección personal', clave: 'NOM-017-STPS', tipo: 'interno', dc3: true, vigencia: 12, horas: 2, icon: 'hard-hat', aplica: { todos: true, grupos: [], puestos: [] } },
    { id: 'incendios', nombre: 'Prevención y combate de incendios', clave: 'NOM-002-STPS', tipo: 'externo', dc3: true, vigencia: 12, horas: 8, icon: 'fire-extinguisher', proveedor: 'Protección Civil Integral del Noroeste', aplica: { todos: false, grupos: ['produccion', 'almacen', 'mant', 'vigilancia'], puestos: [] } },
    { id: 'cargas', nombre: 'Manejo manual de cargas', clave: 'NOM-036-1-STPS', tipo: 'interno', dc3: true, vigencia: 24, horas: 3, icon: 'package', aplica: { todos: false, grupos: ['produccion', 'almacen'], puestos: [] } },
    { id: 'montacargas', nombre: 'Operación segura de montacargas', clave: 'NOM-006-STPS', tipo: 'externo', dc3: true, vigencia: 12, horas: 16, icon: 'forklift', proveedor: 'Formación Industrial del Pacífico', aplica: { todos: false, grupos: [], puestos: ['montacarguista', 'almacenista'] } },
    { id: 'loto', nombre: 'Bloqueo y etiquetado de energías (LOTO)', clave: 'NOM-004-STPS', tipo: 'interno', dc3: true, vigencia: 12, horas: 4, icon: 'lock-keyhole', aplica: { todos: false, grupos: ['mant'], puestos: ['op-molino', 'op-pelet', 'op-mezcla'] } },
    { id: 'electrica', nombre: 'Seguridad en trabajos eléctricos', clave: 'NOM-029-STPS', tipo: 'externo', dc3: true, vigencia: 12, horas: 8, icon: 'zap', proveedor: 'Formación Industrial del Pacífico', aplica: { todos: false, grupos: [], puestos: ['electricista', 'jefe-mant'] } },
    { id: 'alturas', nombre: 'Trabajos en altura', clave: 'NOM-009-STPS', tipo: 'externo', dc3: true, vigencia: 12, horas: 8, icon: 'arrow-up-from-line', proveedor: 'Altura Segura Capacitación', aplica: { todos: false, grupos: ['mant'], puestos: [] } },
    { id: 'confinados', nombre: 'Espacios confinados (silos y tolvas)', clave: 'NOM-033-STPS', tipo: 'externo', dc3: true, vigencia: 12, horas: 8, icon: 'cylinder', proveedor: 'Altura Segura Capacitación', aplica: { todos: false, grupos: [], puestos: ['mecanico', 'jefe-mant', 'sup-prod'] } },
    { id: 'soldadura', nombre: 'Soldadura y corte seguro', clave: 'NOM-027-STPS', tipo: 'interno', dc3: true, vigencia: 24, horas: 4, icon: 'flame', aplica: { todos: false, grupos: [], puestos: ['soldador', 'mecanico'] } },
    { id: 'quimicos', nombre: 'Manejo de sustancias químicas (SGA)', clave: 'NOM-018-STPS', tipo: 'interno', dc3: true, vigencia: 12, horas: 3, icon: 'flask-conical', aplica: { todos: false, grupos: ['calidad'], puestos: ['op-mezcla'] } },
    { id: 'bpm', nombre: 'Buenas prácticas de manufactura', clave: 'Inocuidad', tipo: 'interno', dc3: false, vigencia: 12, horas: 2, icon: 'sparkles', aplica: { todos: false, grupos: ['produccion', 'almacen', 'calidad'], puestos: [] } },
    { id: 'manejo', nombre: 'Manejo defensivo', clave: 'Transporte', tipo: 'externo', dc3: true, vigencia: 24, horas: 8, icon: 'truck', proveedor: 'Escuela de Manejo Profesional del Valle', aplica: { todos: false, grupos: ['logistica'], puestos: [] } },
    { id: 'auxilios', nombre: 'Primeros auxilios', clave: 'Brigada de emergencia', tipo: 'externo', dc3: true, vigencia: 12, horas: 8, icon: 'heart-pulse', proveedor: 'Protección Civil Integral del Noroeste', aplica: { todos: false, grupos: [], puestos: ['sup-prod', 'jefe-mant', 'guardia', 'rh'] } },
  ];
  CAP.ICONOS = ['graduation-cap', 'door-open', 'hard-hat', 'fire-extinguisher', 'package', 'forklift', 'lock-keyhole', 'zap', 'arrow-up-from-line', 'cylinder', 'flame', 'flask-conical', 'sparkles', 'truck', 'heart-pulse', 'shield-check', 'book-open', 'users'];
  const INSTRUCTORES = { induccion: 'Andrea Félix', epp: 'Andrea Félix', cargas: 'Andrea Félix', loto: 'Martín Osuna', soldadura: 'Martín Osuna', quimicos: 'Andrea Félix', bpm: 'Laura Inzunza' };
  const LUGARES = { montacargas: 'Patio de maniobras', incendios: 'Patio de maniobras', alturas: 'Taller mecánico', confinados: 'Taller mecánico', soldadura: 'Taller mecánico', loto: 'Taller mecánico', manejo: 'Patio de maniobras' };
  CAP.LUGARES = ['Sala de capacitación', 'Comedor', 'Patio de maniobras', 'Taller mecánico', 'Instalaciones del proveedor'];

  // ------------------------------------------------------------------
  // Demostración
  // ------------------------------------------------------------------
  const NOMBRES = ['José', 'Juan', 'Luis', 'Carlos', 'Jesús', 'Miguel', 'Francisco', 'Jorge', 'Alejandro', 'Ramón', 'Pedro', 'Manuel', 'Ricardo', 'Fernando', 'Héctor', 'Raúl', 'Sergio', 'Javier', 'Adrián', 'Eduardo', 'Omar', 'Iván', 'Óscar', 'Rubén', 'Arturo', 'Gilberto', 'Ernesto', 'Daniel', 'Alan', 'Kevin', 'María', 'Guadalupe', 'Rosa', 'Ana', 'Karla', 'Daniela', 'Fernanda', 'Lucía', 'Patricia', 'Yesenia'];
  const APELLIDOS = ['López', 'García', 'Hernández', 'Martínez', 'Sánchez', 'Ramírez', 'Félix', 'Valenzuela', 'Castro', 'Zazueta', 'Inzunza', 'Camacho', 'Osuna', 'Rubio', 'Beltrán', 'Leyva', 'Quintero', 'Medina', 'Ochoa', 'Gastélum', 'Sauceda', 'Lugo', 'Armenta', 'Báez', 'Soto', 'Urías', 'Verdugo', 'Montoya', 'Peraza', 'Bojórquez', 'Cázarez', 'Rocha'];
  const MUJERES = new Set(['María', 'Guadalupe', 'Rosa', 'Ana', 'Karla', 'Daniela', 'Fernanda', 'Lucía', 'Patricia', 'Yesenia']);
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function generar(st) {
    const r = rng(20261217);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const hoy = CAP.hoy();
    const INICIO = masDias(hoy, -800);
    const usados = new Set();
    const trab = [];
    let num = 1040;
    const oficinas = new Set(['aux-admin', 'rh', 'compras', 'analista']);
    BASE_PUESTOS.forEach(([pid, , gid, n]) => {
      for (let i = 0; i < n; i++) {
        let nom;
        do {
          const solo = oficinas.has(pid) || pid === 'muestreador' || pid === 'ayudante' || pid === 'estibador';
          const pila = solo ? pick(NOMBRES) : pick(NOMBRES.filter((x) => !MUJERES.has(x)));
          nom = `${pila} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`;
        } while (usados.has(nom));
        usados.add(nom);
        const antig = r() < 0.18 ? 30 + r() * 700 : 800 + r() * 3600; // días
        trab.push({ id: 'T' + (++num), num: String(num), nombre: nom, grupo: gid, puesto: pid, ingreso: masDias(hoy, -Math.round(antig)), activo: true });
      }
    });
    // Nuevos ingresos sin inducción (los últimos 3 semanas)
    [['ayudante', 'produccion', 6], ['estibador', 'almacen', 11], ['montacarguista', 'almacen', 17]].forEach(([pid, gid, d]) => {
      let nom; do { nom = `${pick(NOMBRES.filter((x) => !MUJERES.has(x)))} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`; } while (usados.has(nom)); usados.add(nom);
      trab.push({ id: 'T' + (++num), num: String(num), nombre: nom, grupo: gid, puesto: pid, ingreso: masDias(hoy, -d), activo: true, nuevo: true });
    });
    // Dos bajas para mostrar que el historial se conserva
    trab[9].activo = false; trab[9].baja = masDias(hoy, -120);
    trab[37].activo = false; trab[37].baja = masDias(hoy, -45);

    const cursos = st.cursos;
    const aplica = (t, c) => c.aplica.todos || c.aplica.grupos.includes(t.grupo) || c.aplica.puestos.includes(t.puesto);
    // 1) Calendario de sesiones por curso: cada curso se imparte cada cierto número de días
    const CADA = { induccion: 14, epp: 35, incendios: 60, cargas: 70, montacargas: 75, loto: 40, electrica: 120, alturas: 90, confinados: 100, soldadura: 120, quimicos: 90, bpm: 45, manejo: 120, auxilios: 90 };
    const cal = {};
    cursos.forEach((c) => {
      const l = []; let f = masDias(INICIO, Math.round(r() * 20));
      while (f <= hoy) {
        const wd = deDia(f).getDay(); const g = wd === 0 ? masDias(f, 2) : wd === 6 ? masDias(f, 3) : wd === 1 ? masDias(f, 1) : f;
        if (g <= hoy && !(c.id === 'montacargas' && g > masDias(hoy, -372)) && !(c.id === 'loto' && g < masDias(hoy, -235))) l.push(g);
        f = masDias(f, CADA[c.id] + Math.round((r() - 0.5) * 10));
      }
      cal[c.id] = l;
    });
    const enSesion = new Map(); // fecha de sesión → [trabajadores]
    const sinSesion = [];
    trab.forEach((t) => {
      if (t.nuevo) return;
      cursos.forEach((c) => {
        if (!aplica(t, c)) return;
        let due;
        if (c.id === 'induccion') {
          if (t.ingreso < INICIO) { sinSesion.push({ t, c, fecha: masDias(t.ingreso, 1) }); return; }
          due = t.ingreso;
        } else if (t.ingreso >= INICIO) due = masDias(t.ingreso, 10 + Math.round(r() * 40));
        else due = masDias(INICIO, Math.round(r() * (c.vigencia ? c.vigencia * 30 : 300)));
        if (c.id === 'loto' && r() < 0.42) return; // LOTO aún no llega a todos
        let guard = 0;
        while (guard++ < 30) {
          const ses = cal[c.id].find((x) => x >= masDias(due, -20));
          if (!ses) break;
          const k = c.id + '|' + ses;
          if (!enSesion.has(k)) enSesion.set(k, []);
          enSesion.get(k).push(t);
          if (!c.vigencia) break;
          if (t.id === 'T1041' || r() < 0.05) break; // a veces no se renueva (queda vencido)
          due = masDias(masMeses(ses, c.vigencia), -Math.round(r() * 35));
        }
      });
    });
    // 2) Sesiones y registros
    const sesiones = [], registros = [];
    let sid = 0, rid = 0;
    const folios = {};
    const reg = (t, c, fecha, sesion, instructor) => {
      const y = fecha.slice(0, 4);
      let folio = null;
      if (c.dc3) { folios[y] = (folios[y] || 0) + 1; folio = `DC3-${y}-${String(folios[y]).padStart(4, '0')}`; }
      registros.push({ id: 'R' + (++rid), curso: c.id, trabajador: t.id, grupo: t.grupo, puesto: t.puesto, tipo: c.tipo, dc3: c.dc3, folio, fecha, vence: c.vigencia ? masMeses(fecha, c.vigencia) : null, sesion, horas: c.horas, instructor });
    };
    sinSesion.forEach((e) => reg(e.t, e.c, e.fecha, null, 'Expediente'));
    [...enSesion.entries()].sort((a, b) => (a[0].split('|')[1] < b[0].split('|')[1] ? -1 : 1)).forEach(([k, l]) => {
      const [cid, fecha] = k.split('|'); const c = cursos.find((x) => x.id === cid);
      const ids = [...new Set(l.map((t) => t.id))];
      // Algunos faltan: quedan en la lista pero no en asistencia
      const falt = ids.length > 4 && r() < 0.35 ? [ids[Math.floor(r() * ids.length)]] : [];
      const asis = ids.filter((x) => !falt.includes(x));
      const s = { id: 'CAP-' + String(++sid).padStart(4, '0'), curso: cid, fecha, hora: c.horas >= 8 ? '08:00' : pick(['08:00', '10:00', '15:00']), horas: c.horas, tipo: c.tipo, instructor: c.tipo === 'interno' ? (INSTRUCTORES[cid] || 'Andrea Félix') : c.proveedor, lugar: LUGARES[cid] || 'Sala de capacitación', estado: 'realizada', participantes: ids, asistentes: asis, creado: fecha };
      sesiones.push(s);
      asis.forEach((tid) => reg(trab.find((x) => x.id === tid), c, fecha, s.id, s.instructor));
    });
    // 3) Una sesión cancelada reciente
    const canc = { id: 'CAP-' + String(++sid).padStart(4, '0'), curso: 'alturas', fecha: masDias(hoy, -9), hora: '08:00', horas: 8, tipo: 'externo', instructor: 'Altura Segura Capacitación', lugar: 'Taller mecánico', estado: 'cancelada', participantes: trab.filter((t) => t.grupo === 'mant' && t.activo).slice(0, 4).map((t) => t.id), asistentes: [], motivo: 'El proveedor no confirmó el equipo de práctica. Reprogramar.', creado: masDias(hoy, -30) };
    sesiones.push(canc);
    st.trabajadores = trab; st.sesiones = sesiones; st.registros = registros;
    // 4) Sesiones programadas próximas (las arma el motor con quien lo necesita)
    const futuras = [
      ['montacargas', 6, '08:00', 6], ['epp', 2, '15:00', 8], ['induccion', 1, '08:00', 2], ['incendios', 15, '08:00', 10],
      ['bpm', 30, '10:00', 6], ['loto', 37, '10:00', 6],
    ];
    CAP._idx = null;
    futuras.forEach(([cid, d, hora, max]) => {
      let f = masDias(hoy, d); const wd = deDia(f).getDay(); if (wd === 0) f = masDias(f, 1); if (wd === 6) f = masDias(f, 2);
      const c = cursos.find((x) => x.id === cid);
      const nec = CAP.necesitan(cid, st).filter((x) => x.e.id !== 'vigente').map((x) => x.t.id);
      const part = max ? nec.slice(0, max) : nec;
      if (!part.length) return;
      sesiones.push({ id: 'CAP-' + String(++sid).padStart(4, '0'), curso: cid, fecha: f, hora, horas: c.horas, tipo: c.tipo, instructor: c.tipo === 'interno' ? (INSTRUCTORES[cid] || 'Andrea Félix') : c.proveedor, lugar: LUGARES[cid] || 'Sala de capacitación', estado: 'programada', participantes: part, asistentes: [], creado: masDias(hoy, -3) });
      CAP._idx = null;
    });
    // Una sesión de ayer que falta cerrar (pasar asistencia)
    const nEpp = CAP.necesitan('cargas', st).filter((x) => x.e.id !== 'vigente').slice(0, 5).map((x) => x.t.id);
    if (nEpp.length) sesiones.push({ id: 'CAP-' + String(++sid).padStart(4, '0'), curso: 'cargas', fecha: masDias(hoy, -1), hora: '10:00', horas: 3, tipo: 'interno', instructor: 'Andrea Félix', lugar: 'Sala de capacitación', estado: 'programada', participantes: nEpp, asistentes: [], creado: masDias(hoy, -14) });
    CAP._idx = null;
  }

  // ------------------------------------------------------------------
  // Almacenamiento
  // ------------------------------------------------------------------
  const KEY = 'nutrikowi.erp.cap.v1';
  CAP.AJUSTES_BASE = { avisoDias: 30 };
  CAP.store = {
    state: null, version: 0,
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.registros) && (s.editado || s.generado === CAP.hoy())) { this.state = s; migrar(s); this.version++; CAP._idx = null; return; } } catch (e) { /* se regenera */ }
      this.reset();
    },
    reset() {
      this.state = { generado: CAP.hoy(), editado: false, trabajadores: [], sesiones: [], registros: [] };
      migrar(this.state);
      generar(this.state);
      this.save(false);
    },
    save(editado = true) {
      if (editado) this.state.editado = true;
      this.version++; CAP._idx = null;
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { MP.toast('No se pudo guardar', 'El almacenamiento del navegador está lleno.', 'warn'); }
    },
  };
  function migrar(st) {
    st.listas = st.listas || {};
    if (!st.listas.grupos) st.listas.grupos = BASE_GRUPOS.map((x) => ({ ...x }));
    if (!st.listas.puestos) st.listas.puestos = BASE_PUESTOS.map(([id, nombre, grupo]) => ({ id, nombre, grupo, activo: true }));
    if (!st.cursos) st.cursos = BASE_CURSOS.map((c) => ({ proveedor: '', activo: true, ...JSON.parse(JSON.stringify(c)) }));
    st.ajustes = { ...CAP.AJUSTES_BASE, ...(st.ajustes || {}) };
  }

  // ------------------------------------------------------------------
  // Consultas
  // ------------------------------------------------------------------
  const S = (st) => st || CAP.store.state;
  CAP.grupo = (id) => S().listas.grupos.find((g) => g.id === id) || { id, nombre: id || 'Sin grupo' };
  CAP.puesto = (id) => S().listas.puestos.find((p) => p.id === id) || { id, nombre: id || 'Sin puesto', grupo: '' };
  CAP.curso = (id, st) => S(st).cursos.find((c) => c.id === id) || { id, nombre: id, aplica: { todos: false, grupos: [], puestos: [] }, icon: 'graduation-cap', vigencia: 0, horas: 0 };
  CAP.trab = (id, st) => S(st).trabajadores.find((t) => t.id === id) || { id, nombre: '(trabajador eliminado)', grupo: '', puesto: '' };
  CAP.sesion = (id) => S().sesiones.find((s) => s.id === id);
  CAP.activos = (st) => S(st).trabajadores.filter((t) => t.activo !== false);
  CAP.cursosActivos = (st) => S(st).cursos.filter((c) => c.activo !== false);
  CAP.aplica = (t, c) => c.activo !== false && (c.aplica.todos || c.aplica.grupos.includes(t.grupo) || c.aplica.puestos.includes(t.puesto));
  CAP.requeridos = (t, st) => CAP.cursosActivos(st).filter((c) => CAP.aplica(t, c));
  CAP.vigenciaTxt = (c) => (!c.vigencia ? 'No vence' : c.vigencia % 12 === 0 ? `${c.vigencia / 12} año${c.vigencia === 12 ? '' : 's'}` : `${c.vigencia} meses`);
  CAP.aplicaTxt = (c) => c.aplica.todos ? 'Todo el personal' : [...c.aplica.grupos.map((g) => CAP.grupo(g).nombre), ...c.aplica.puestos.map((p) => CAP.puesto(p).nombre)].join(', ') || 'Nadie (asignar)';

  // Índice: último registro por trabajador y curso, y sesiones programadas a futuro por trabajador
  function indice(st) {
    st = S(st);
    if (CAP._idx && CAP._idx.st === st && CAP._idx.v === CAP.store.version) return CAP._idx;
    const ult = new Map(), prog = new Map();
    st.registros.forEach((r) => { const k = r.trabajador + '|' + r.curso; const a = ult.get(k); if (!a || r.fecha > a.fecha) ult.set(k, r); });
    const hoy = CAP.hoy();
    st.sesiones.filter((s) => s.estado === 'programada' && s.fecha >= hoy).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
      .forEach((s) => s.participantes.forEach((tid) => { const k = tid + '|' + s.curso; if (!prog.has(k)) prog.set(k, s); }));
    CAP._idx = { st, v: CAP.store.version, ult, prog };
    return CAP._idx;
  }
  CAP.ultimo = (tid, cid, st) => indice(st).ult.get(tid + '|' + cid) || null;
  CAP.programada = (tid, cid, st) => indice(st).prog.get(tid + '|' + cid) || null;

  // Estado de un trabajador frente a un curso
  CAP.estado = function (t, c, st) {
    const reg = CAP.ultimo(t.id, c.id, st);
    const prog = CAP.programada(t.id, c.id, st);
    const hoy = CAP.hoy();
    const aviso = S(st).ajustes.avisoDias;
    let k = 'pendiente', dias = null;
    if (reg) {
      if (!reg.vence) k = 'vigente';
      else { dias = CAP.diasEntre(hoy, reg.vence); k = dias < 0 ? 'vencido' : dias <= aviso ? 'porvencer' : 'vigente'; }
    }
    return { id: k, ...CAP.EST[k], reg, prog: k === 'vigente' ? null : prog, dias };
  };
  CAP.estadoTxt = function (e) {
    if (e.id === 'pendiente') return 'Nunca lo ha tomado';
    if (e.id === 'vigente') return e.reg.vence ? `Vence ${MP.f.date(e.reg.vence)}` : 'No vence';
    if (e.id === 'vencido') return `Venció hace ${CAP.diasTxt(-e.dias)}`;
    return `Vence en ${CAP.diasTxt(e.dias)}`;
  };
  CAP.diasTxt = (d) => (d === 0 ? 'hoy' : d === 1 ? '1 día' : d < 60 ? `${d} días` : d < 730 ? `${Math.round(d / 30.4)} meses` : `${MP.f.n1(d / 365)} años`);

  // Todas las combinaciones trabajador × curso requerido
  CAP.matriz = function (st, filtro) {
    const out = [];
    CAP.activos(st).forEach((t) => { if (filtro && !filtro(t)) return; CAP.requeridos(t, st).forEach((c) => out.push({ t, c, e: CAP.estado(t, c, st) })); });
    return out;
  };
  CAP.cuenta = (l) => { const n = { vencido: 0, pendiente: 0, porvencer: 0, vigente: 0, prog: 0, total: l.length }; l.forEach((x) => { n[x.e.id]++; if (x.e.prog) n.prog++; }); n.cumple = l.length ? (n.vigente + n.porvencer) / l.length * 100 : 100; return n; };
  CAP.resumenTrab = (t, st) => { const l = CAP.requeridos(t, st).map((c) => ({ t, c, e: CAP.estado(t, c, st) })); return { l, n: CAP.cuenta(l) }; };

  // Qué sigue para un trabajador: vencido → pendiente → por vencer (en orden del catálogo)
  CAP.siguiente = function (t, st) {
    const cs = CAP.cursosActivos(st);
    const l = CAP.requeridos(t, st).map((c) => ({ c, e: CAP.estado(t, c, st) })).filter((x) => x.e.id !== 'vigente')
      .sort((a, b) => a.e.orden - b.e.orden || (a.e.dias ?? 0) - (b.e.dias ?? 0) || cs.indexOf(a.c) - cs.indexOf(b.c));
    return l;
  };
  // Quiénes necesitan un curso (ordenados por prioridad), con su estado
  CAP.necesitan = function (cid, st) {
    const c = CAP.curso(cid, st);
    return CAP.activos(st).filter((t) => CAP.aplica(t, c)).map((t) => ({ t, e: CAP.estado(t, c, st) }))
      .sort((a, b) => a.e.orden - b.e.orden || (a.e.dias ?? -1e9) - (b.e.dias ?? -1e9) || a.t.nombre.localeCompare(b.t.nombre, 'es'));
  };
  // Necesidades sin programar, por curso
  CAP.necesidades = function () {
    return CAP.cursosActivos().map((c) => {
      const l = CAP.necesitan(c.id).filter((x) => x.e.id !== 'vigente');
      const sin = l.filter((x) => !x.e.prog);
      return { c, l, sin, venc: sin.filter((x) => x.e.id === 'vencido').length, pend: sin.filter((x) => x.e.id === 'pendiente').length, porv: sin.filter((x) => x.e.id === 'porvencer').length };
    }).filter((x) => x.sin.length).sort((a, b) => b.venc - a.venc || b.pend - a.pend || b.sin.length - a.sin.length);
  };

  CAP.proximas = () => S().sesiones.filter((s) => s.estado === 'programada').sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? -1 : 1));
  CAP.porCerrar = () => CAP.proximas().filter((s) => s.fecha < CAP.hoy());
  CAP.registrosDe = (tid) => S().registros.filter((r) => r.trabajador === tid).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  CAP.cumplimientoTrab = (t) => CAP.resumenTrab(t).n.cumple;

  // Vencimientos en un rango [a, b]
  CAP.vencimientos = function (a, b) {
    const out = [];
    CAP.activos().forEach((t) => CAP.requeridos(t).forEach((c) => { const r = CAP.ultimo(t.id, c.id); if (r && r.vence && r.vence >= a && r.vence <= b) out.push({ t, c, r, prog: CAP.programada(t.id, c.id) }); }));
    return out.sort((x, y) => (x.r.vence < y.r.vence ? -1 : 1));
  };

  // Cumplimiento histórico (fin de cada mes): reconstruye el estado con los registros hasta esa fecha.
  // Usa el padrón actual (aproximación honesta: no se reconstruyen altas y bajas pasadas).
  CAP.historico = function (meses = 12) {
    const st = S(); const out = [];
    const base = hoy0();
    for (let i = meses - 1; i >= 0; i--) {
      const d = new Date(base.getFullYear(), base.getMonth() - i + 1, 0);
      const corte = i === 0 ? CAP.hoy() : dia(d);
      const ult = new Map();
      st.registros.forEach((r) => { if (r.fecha > corte) return; const k = r.trabajador + '|' + r.curso; const a = ult.get(k); if (!a || r.fecha > a.fecha) ult.set(k, r); });
      let tot = 0, ok = 0, venc = 0;
      st.trabajadores.forEach((t) => {
        if (t.ingreso > corte || (t.baja && t.baja <= corte) || (t.activo === false && !t.baja)) return;
        CAP.requeridos(t).forEach((c) => { tot++; const r = ult.get(t.id + '|' + c.id); if (r && (!r.vence || r.vence >= corte)) ok++; else if (r) venc++; });
      });
      const horas = st.registros.filter((r) => r.fecha.slice(0, 7) === corte.slice(0, 7)).reduce((a, r) => a + (r.horas || 0), 0);
      out.push({ mes: corte.slice(0, 7), etiqueta: `${MP.MES[deDia(corte).getMonth()]} ${corte.slice(2, 4)}`, pct: tot ? ok / tot * 100 : 100, venc, horas });
    }
    return out;
  };

  // ------------------------------------------------------------------
  // Altas y cambios
  // ------------------------------------------------------------------
  const slug = (s) => MP.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'x';
  const nuevoId = (l, base) => { let id = base, i = 2; while (l.some((x) => x.id === id)) id = `${base}-${i++}`; return id; };

  CAP.siguienteNum = () => String(S().trabajadores.reduce((a, t) => Math.max(a, +t.num || 0), 1000) + 1);
  CAP.guardarTrabajador = function (d, id) {
    const st = S();
    const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ');
    if (nombre.length < 5 || !nombre.includes(' ')) return { error: 'Escribe nombre y apellidos.' };
    const num = String(d.num || '').trim() || CAP.siguienteNum();
    if (st.trabajadores.some((t) => t.id !== id && t.num === num)) return { error: `El número ${num} ya es de otro trabajador.` };
    if (st.trabajadores.some((t) => t.id !== id && MP.norm(t.nombre) === MP.norm(nombre))) return { error: `${nombre} ya está en el padrón.` };
    if (!d.puesto) return { error: 'Elige el puesto.' };
    const p = CAP.puesto(d.puesto);
    const datos = { num, nombre, puesto: d.puesto, grupo: d.grupo || p.grupo, ingreso: d.ingreso || CAP.hoy(), curp: String(d.curp || '').trim().toUpperCase() };
    let t;
    if (id) { t = st.trabajadores.find((x) => x.id === id); Object.assign(t, datos); }
    else { t = { id: nuevoId(st.trabajadores, 'T' + num), activo: true, ...datos }; st.trabajadores.push(t); }
    CAP.store.save();
    return { t };
  };
  CAP.activarTrabajador = function (id, on) {
    const t = S().trabajadores.find((x) => x.id === id);
    t.activo = on; if (on) delete t.baja; else t.baja = CAP.hoy();
    // Se saca de las sesiones programadas
    if (!on) S().sesiones.forEach((s) => { if (s.estado === 'programada') s.participantes = s.participantes.filter((x) => x !== id); });
    CAP.store.save();
    return t;
  };
  // Pegar desde Excel: Número, Nombre, Puesto, Grupo (opcional), Ingreso (opcional)
  CAP.importar = function (texto, simular) {
    const st = S();
    const filas = String(texto || '').split(/\r?\n/).map((l) => l.split(/\t|;|,(?=\s*\S)/).map((x) => x.trim())).filter((c) => c.some(Boolean));
    const res = { nuevos: [], errores: [], puestosNuevos: [] };
    const puestos = st.listas.puestos.map((p) => ({ ...p }));
    filas.forEach((c, i) => {
      if (i === 0 && /nombre/i.test(c.join(' '))) return; // encabezados
      let [num, nombre, puesto, grupo, ingreso] = c;
      if (!/\d/.test(num || '')) { ingreso = grupo; grupo = puesto; puesto = nombre; nombre = num; num = ''; }
      if (!nombre || nombre.split(' ').length < 2) { res.errores.push(`Renglón ${i + 1}: falta el nombre completo.`); return; }
      if (st.trabajadores.some((t) => MP.norm(t.nombre) === MP.norm(nombre)) || res.nuevos.some((t) => MP.norm(t.nombre) === MP.norm(nombre))) { res.errores.push(`Renglón ${i + 1}: ${nombre} ya está en el padrón.`); return; }
      let g = grupo ? st.listas.grupos.find((x) => MP.norm(x.nombre) === MP.norm(grupo) || x.id === grupo) : null;
      let p = puesto ? puestos.find((x) => MP.norm(x.nombre) === MP.norm(puesto)) : null;
      if (!p && puesto) { p = { id: nuevoId(puestos, slug(puesto)), nombre: puesto, grupo: (g && g.id) || 'produccion', activo: true }; puestos.push(p); res.puestosNuevos.push(p); }
      if (!p) { res.errores.push(`Renglón ${i + 1}: falta el puesto de ${nombre}.`); return; }
      let ing = CAP.hoy();
      const m = String(ingreso || '').match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/) || String(ingreso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) ing = m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${p2(m[2])}-${p2(m[1])}`;
      res.nuevos.push({ num: num || '', nombre: nombre.replace(/\s+/g, ' '), puesto: p.id, grupo: (g && g.id) || p.grupo, ingreso: ing });
    });
    if (!simular && res.nuevos.length) {
      res.puestosNuevos.forEach((p) => st.listas.puestos.push(p));
      let n = +CAP.siguienteNum();
      res.nuevos.forEach((d) => { const num = d.num && !st.trabajadores.some((t) => t.num === d.num) ? d.num : String(n++); st.trabajadores.push({ id: nuevoId(st.trabajadores, 'T' + num), activo: true, ...d, num }); });
      CAP.store.save();
    }
    return res;
  };

  // Listas editables (grupos y puestos)
  CAP.usos = (k, e) => (k === 'grupos' ? S().trabajadores.filter((t) => t.grupo === e.id).length : S().trabajadores.filter((t) => t.puesto === e.id).length);
  CAP.listaAlta = function (k, d) {
    const l = S().listas[k]; const nombre = String(d.nombre || '').trim();
    if (nombre.length < 2) return { error: 'Escribe el nombre.' };
    if (l.some((x) => MP.norm(x.nombre) === MP.norm(nombre))) return { error: `“${nombre}” ya existe.` };
    const item = { id: nuevoId(l, slug(nombre)), nombre, activo: true };
    if (k === 'puestos') item.grupo = d.grupo || S().listas.grupos[0].id;
    l.push(item); CAP.store.save();
    return { item };
  };
  CAP.listaEditar = function (k, id, d) {
    const l = S().listas[k]; const e = l.find((x) => x.id === id); const nombre = String(d.nombre || '').trim();
    if (nombre.length < 2) return { error: 'Escribe el nombre.' };
    if (l.some((x) => x.id !== id && MP.norm(x.nombre) === MP.norm(nombre))) return { error: `“${nombre}” ya existe.` };
    e.nombre = nombre;
    let corregidas = 0;
    if (k === 'puestos' && d.grupo && d.grupo !== e.grupo) { e.grupo = d.grupo; S().trabajadores.forEach((t) => { if (t.puesto === id) { t.grupo = d.grupo; corregidas++; } }); }
    CAP.store.save();
    return { item: e, corregidas };
  };
  CAP.listaActivar = (k, id, on) => { const e = S().listas[k].find((x) => x.id === id); e.activo = on; CAP.store.save(); return e; };

  // Cursos
  CAP.guardarCurso = function (d, id) {
    const st = S();
    const nombre = String(d.nombre || '').trim();
    if (nombre.length < 4) return { error: 'Escribe el nombre del curso.' };
    if (st.cursos.some((c) => c.id !== id && MP.norm(c.nombre) === MP.norm(nombre))) return { error: 'Ya hay un curso con ese nombre.' };
    if (!d.aplica.todos && !d.aplica.grupos.length && !d.aplica.puestos.length) return { error: 'Indica a quién le aplica (todos, grupos o puestos).' };
    const datos = { nombre, clave: String(d.clave || '').trim(), tipo: d.tipo === 'externo' ? 'externo' : 'interno', dc3: !!d.dc3, vigencia: Math.max(0, Math.round(+d.vigencia || 0)), horas: Math.max(0.5, +d.horas || 1), proveedor: String(d.proveedor || '').trim(), icon: d.icon || 'graduation-cap', aplica: d.aplica };
    let c;
    if (id) { c = st.cursos.find((x) => x.id === id); Object.assign(c, datos); }
    else { c = { id: nuevoId(st.cursos, slug(nombre)), activo: true, ...datos }; st.cursos.push(c); }
    CAP.store.save();
    return { c };
  };
  CAP.activarCurso = (id, on) => { const c = S().cursos.find((x) => x.id === id); c.activo = on; CAP.store.save(); return c; };

  // Sesiones
  CAP.nextSesion = () => 'CAP-' + String(S().sesiones.reduce((a, s) => Math.max(a, +s.id.split('-')[1] || 0), 0) + 1).padStart(4, '0');
  function folio(y) {
    const n = S().registros.filter((r) => r.folio && r.folio.startsWith(`DC3-${y}-`)).reduce((a, r) => Math.max(a, +r.folio.split('-')[2] || 0), 0);
    return `DC3-${y}-${String(n + 1).padStart(4, '0')}`;
  }
  function crearRegistros(s, ids, d) {
    const st = S(); const c = CAP.curso(s.curso);
    let rid = st.registros.reduce((a, r) => Math.max(a, +String(r.id).slice(1) || 0), 0);
    ids.forEach((tid) => {
      const t = CAP.trab(tid);
      const dc3 = d.dc3 != null ? d.dc3 : c.dc3;
      st.registros.push({ id: 'R' + (++rid), curso: c.id, trabajador: tid, grupo: t.grupo, puesto: t.puesto, tipo: s.tipo || c.tipo, dc3, folio: dc3 ? folio(s.fecha.slice(0, 4)) : null, fecha: s.fecha, vence: d.vence !== undefined ? d.vence : (c.vigencia ? masMeses(s.fecha, c.vigencia) : null), sesion: s.id, horas: s.horas, instructor: s.instructor });
    });
  }
  CAP.validarSesion = function (d) {
    if (!d.curso) return 'Elige el curso.';
    if (!d.fecha) return 'Escribe la fecha.';
    if (!d.participantes || !d.participantes.length) return 'Agrega al menos un trabajador.';
    if (d.realizada && d.fecha > CAP.hoy()) return 'Una capacitación ya impartida no puede tener fecha futura. Usa “Programar”.';
    if (d.realizada && d.vence && d.vence <= d.fecha) return 'La fecha de vencimiento debe ser posterior a la de aplicación.';
    return '';
  };
  CAP.guardarSesion = function (d, editId) {
    const err = CAP.validarSesion(d); if (err) return { error: err };
    const st = S(); const c = CAP.curso(d.curso);
    const base = { curso: d.curso, fecha: d.fecha, hora: d.hora || '08:00', horas: +d.horas || c.horas, tipo: d.tipo || c.tipo, instructor: String(d.instructor || '').trim() || (c.tipo === 'externo' ? c.proveedor : 'Seguridad Industrial'), lugar: d.lugar || 'Sala de capacitación', participantes: [...new Set(d.participantes)], nota: d.nota || '' };
    if (editId) {
      const s = st.sesiones.find((x) => x.id === editId); Object.assign(s, base); CAP.store.save(); return { s };
    }
    const s = { id: CAP.nextSesion(), ...base, estado: d.realizada ? 'realizada' : 'programada', asistentes: d.realizada ? base.participantes : [], creado: MP.iso(new Date()) };
    st.sesiones.push(s);
    if (d.realizada) crearRegistros(s, s.asistentes, { dc3: d.dc3, vence: d.vence });
    CAP.store.save();
    return { s };
  };
  CAP.realizar = function (sid, asistentes, extra = {}) {
    const s = CAP.sesion(sid);
    if (!asistentes.length) return { error: 'Marca al menos a una persona que asistió, o cancela la sesión.' };
    if (extra.fecha) s.fecha = extra.fecha;
    if (s.fecha > CAP.hoy()) return { error: 'La sesión todavía no llega; no se puede cerrar con fecha futura.' };
    s.estado = 'realizada'; s.asistentes = asistentes; s.cerrada = MP.iso(new Date()); if (extra.nota) s.nota = extra.nota;
    crearRegistros(s, asistentes, {});
    CAP.store.save();
    return { s, faltaron: s.participantes.filter((x) => !asistentes.includes(x)) };
  };
  CAP.cancelar = function (sid, motivo) { const s = CAP.sesion(sid); s.estado = 'cancelada'; s.motivo = motivo || 'Cancelada'; CAP.store.save(); return s; };
  CAP.borrarSesion = function (sid) { const st = S(); st.sesiones = st.sesiones.filter((s) => s.id !== sid); st.registros = st.registros.filter((r) => r.sesion !== sid); CAP.store.save(); };
  CAP.borrarRegistro = function (rid) { const st = S(); st.registros = st.registros.filter((r) => r.id !== rid); CAP.store.save(); };
})();
