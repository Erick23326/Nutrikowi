/* ERP · Supervisión de patio: hallazgos de seguridad industrial y mantenimiento convertidos en
   órdenes de trabajo, con fotos, urgencia, responsable y fecha compromiso. Todo es ficticio. */
(function () {
  const MP = window.MP;
  const PAT = (MP.PAT = {});
  const D = 864e5;
  const haceDias = (n) => { const d = new Date(MP.TODAY); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

  // ------------------------------------------------------------------
  // Catálogos base (editables desde Catálogos)
  // ------------------------------------------------------------------
  PAT.TIPOS = [
    { id: 'seg', nombre: 'Seguridad industrial', icon: 'shield-alert' },
    { id: 'mant', nombre: 'Mantenimiento', icon: 'wrench' },
  ];
  PAT.tipo = (id) => PAT.TIPOS.find((t) => t.id === id) || PAT.TIPOS[0];

  // La urgencia define el plazo para corregir. Es un orden (de mayor a menor), por eso usa una sola
  // familia de color de oscuro a claro, siempre acompañada de su nombre.
  const BASE_URG = [
    { id: 'critica', nombre: 'Crítica', plazo: 1, unidad: 'dia', texto: 'Riesgo de accidente o paro. Aislar el área y corregir hoy.', color: '#7A1A12', icon: 'siren' },
    { id: 'alta', nombre: 'Alta', plazo: 3, texto: 'Puede causar lesión o daño al equipo si se deja.', color: '#B4381B', icon: 'triangle-alert' },
    { id: 'media', nombre: 'Media', plazo: 7, texto: 'Hay que programarla esta semana.', color: '#D9672E', icon: 'circle-alert' },
    { id: 'baja', nombre: 'Baja', plazo: 15, texto: 'Mejora u orden; entra en el programa normal.', color: '#E59563', icon: 'circle-dot' },
  ];
  PAT.URG_IDS = BASE_URG.map((u) => u.id);
  PAT.urg = (id) => (PAT.store.state.urgencias.find((u) => u.id === id)) || BASE_URG[2];
  PAT.urgRank = (id) => Math.max(0, PAT.URG_IDS.indexOf(id));
  PAT.plazoTxt = (u) => (u.plazo <= 1 ? 'Corregir en 24 h' : `Corregir en ${u.plazo} días`);

  const BASE_AREAS = [
    ['recepcion', 'Recepción de granos'], ['molienda', 'Molienda'], ['mezclado', 'Mezclado y peletizado'], ['ensacado', 'Ensacado'],
    ['bodega-pt', 'Bodega de producto terminado'], ['caldera', 'Caldera y vapor'], ['subestacion', 'Subestación eléctrica'],
    ['taller', 'Taller mecánico'], ['patio', 'Patio de maniobras'], ['quimicos', 'Almacén de químicos'], ['oficinas', 'Oficinas y comedor'],
  ].map(([id, nombre]) => ({ id, nombre, activo: true }));

  const BASE_EQ = [
    ['tolva-1', 'Tolva de recepción 1', 'recepcion'], ['elevador-3', 'Elevador de cangilones 3', 'recepcion'], ['bascula-cam', 'Báscula camionera', 'recepcion'],
    ['molino-1', 'Molino de martillos 1', 'molienda'], ['molino-2', 'Molino de martillos 2', 'molienda'], ['helicoidal-4', 'Transportador helicoidal T-4', 'molienda'],
    ['mezcladora', 'Mezcladora horizontal 2 t', 'mezclado'], ['peletizadora-1', 'Peletizadora CPM 1', 'mezclado'], ['enfriador', 'Enfriador de pellet', 'mezclado'],
    ['ensacadora-1', 'Ensacadora 1', 'ensacado'], ['ensacadora-2', 'Ensacadora 2', 'ensacado'], ['cosedora', 'Cosedora de costales', 'ensacado'],
    ['racks', 'Racks de tarimas', 'bodega-pt'], ['anden-4', 'Andén y cortina 4', 'bodega-pt'],
    ['caldera-150', 'Caldera 150 HP', 'caldera'], ['suavizador', 'Suavizador de agua', 'caldera'],
    ['tablero-ppal', 'Tablero eléctrico principal', 'subestacion'], ['transformador', 'Transformador 500 kVA', 'subestacion'],
    ['compresor', 'Compresor de tornillo', 'taller'], ['esmeril', 'Esmeril de banco', 'taller'], ['soldadora', 'Soldadora', 'taller'],
    ['montacargas', 'Montacargas M-2', 'patio'], ['tanque-diesel', 'Tanque de diésel', 'patio'], ['iluminacion', 'Luminarias del patio', 'patio'],
    ['anaquel-q', 'Anaqueles de químicos', 'quimicos'], ['regadera', 'Regadera y lavaojos', 'quimicos'],
    ['instalacion', 'Instalación general', null], ['extintores', 'Red contra incendio', null],
  ].map(([id, nombre, area]) => ({ id, nombre, area, activo: true }));

  const BASE_CAT = [
    ['electrico', 'Eléctrico', 'zap'], ['mecanico', 'Mecánico y guardas', 'cog'], ['fuga', 'Fugas (aceite, aire, vapor)', 'droplets'],
    ['orden', 'Orden y limpieza', 'brush'], ['senal', 'Señalización', 'signpost'], ['incendio', 'Equipo contra incendio', 'fire-extinguisher'],
    ['estructura', 'Estructura e instalaciones', 'building-2'], ['epp', 'Acto inseguro y EPP', 'hard-hat'],
  ].map(([id, nombre, icon]) => ({ id, nombre, icon, activo: true }));
  PAT._PLANT = () => PLANT;
  PAT.ICONOS_CAT = ['zap', 'cog', 'droplets', 'brush', 'signpost', 'fire-extinguisher', 'building-2', 'hard-hat', 'flask-conical', 'thermometer', 'lightbulb', 'wrench', 'shield-alert', 'triangle-alert'];
  // Cada categoría tiene una escena para las fotos de demostración
  PAT.ESCENAS = ['electrico', 'mecanico', 'fuga', 'orden', 'senal', 'incendio', 'estructura', 'epp'];

  const BASE_RESP = [
    ['Martín Osuna', 'Mantenimiento mecánico'], ['Luis Camacho', 'Electricista'], ['Andrea Félix', 'Seguridad e higiene'],
    ['Héctor Rubio', 'Jefe de producción'], ['Ramón Zazueta', 'Servicios generales'], ['Servicios Industriales del Valle', 'Contratista'],
  ].map(([nombre, puesto], i) => ({ id: 'p' + i, nombre, puesto, activo: true }));

  // ------------------------------------------------------------------
  // Plantillas de hallazgos de la demostración (área y equipo coherentes con el texto)
  // ------------------------------------------------------------------
  const PLANT = [
    { c: 'fuga', t: 'mant', eq: 'molino-2', d: 'Fuga de aceite en la chumacera lado motor; charco bajo el equipo.', a: 'Cambiar el retén de la chumacera, limpiar y poner charola de contención.', u: ['alta', 'media'], r: 0 },
    { c: 'fuga', t: 'mant', eq: 'compresor', d: 'Fuga de aire en la conexión rápida de la línea principal; se escucha en todo el taller.', a: 'Cambiar conexión y abrazadera; probar con agua jabonosa.', u: ['media', 'baja'], r: 0 },
    { c: 'fuga', t: 'mant', eq: 'caldera-150', d: 'Fuga de vapor por el empaque de la válvula de purga.', a: 'Despresurizar, cambiar empaque y verificar el apriete.', u: ['alta', 'critica'], r: 0 },
    { c: 'fuga', t: 'mant', eq: 'peletizadora-1', d: 'Goteo de grasa del reductor sobre el pasillo.', a: 'Revisar sello del reductor y colocar charola.', u: ['media'], r: 0 },
    { c: 'electrico', t: 'seg', eq: 'ensacadora-2', d: 'Cable de alimentación con aislamiento dañado junto al tablero de la ensacadora.', a: 'Desenergizar, cambiar el tramo de cable y entubarlo.', u: ['critica', 'alta'], r: 1 },
    { c: 'electrico', t: 'seg', eq: 'tablero-ppal', d: 'Tablero sin tapa; interruptores expuestos y sin identificar.', a: 'Instalar tapa, rotular circuitos y colocar candado.', u: ['alta', 'critica'], r: 1 },
    { c: 'electrico', t: 'mant', eq: 'iluminacion', d: 'Tres luminarias fundidas en la zona de maniobras nocturnas.', a: 'Cambiar por luminarias LED y revisar la fotocelda.', u: ['media', 'baja'], r: 1 },
    { c: 'electrico', t: 'seg', eq: 'esmeril', d: 'Extensión eléctrica improvisada en el esmeril, pasa por el piso mojado.', a: 'Retirar extensión e instalar contacto fijo con tierra.', u: ['alta'], r: 1 },
    { c: 'mecanico', t: 'seg', eq: 'helicoidal-4', d: 'Falta la guarda del acoplamiento del transportador; partes en movimiento expuestas.', a: 'Fabricar e instalar guarda de malla; no operar sin ella.', u: ['critica', 'alta'], r: 0 },
    { c: 'mecanico', t: 'mant', eq: 'elevador-3', d: 'Banda del elevador desalineada, roza con la carcasa.', a: 'Alinear banda y revisar cangilones flojos.', u: ['media', 'alta'], r: 0 },
    { c: 'mecanico', t: 'mant', eq: 'mezcladora', d: 'Ruido anormal en el rodamiento del eje de la mezcladora.', a: 'Medir vibración y programar cambio de rodamiento.', u: ['media'], r: 0 },
    { c: 'mecanico', t: 'seg', eq: 'esmeril', d: 'Esmeril sin guarda de ojo ni apoyo de pieza ajustado.', a: 'Instalar guarda transparente y ajustar el apoyo a 3 mm.', u: ['alta'], r: 0 },
    { c: 'mecanico', t: 'mant', eq: 'cosedora', d: 'La cosedora rompe hilo con frecuencia; tensor desgastado.', a: 'Cambiar tensor y calibrar.', u: ['baja', 'media'], r: 0 },
    { c: 'orden', t: 'seg', eq: 'instalacion', d: 'Costales rotos y producto derramado en el pasillo peatonal.', a: 'Limpiar, retirar costales dañados y marcar el pasillo.', u: ['baja', 'media'], r: 4 },
    { c: 'orden', t: 'seg', eq: 'racks', d: 'Tarimas dañadas apiladas a más de 3 niveles junto al rack.', a: 'Retirar tarimas dañadas y respetar estiba máxima.', u: ['media', 'alta'], r: 4 },
    { c: 'orden', t: 'seg', eq: 'instalacion', d: 'Material y herramienta obstruyen la salida de emergencia.', a: 'Despejar salida y pintar zona de no obstrucción.', u: ['alta', 'critica'], r: 4 },
    { c: 'senal', t: 'seg', eq: 'instalacion', d: 'Líneas amarillas de pasillo borradas en la zona de montacargas.', a: 'Repintar líneas peatonales y de circulación.', u: ['baja', 'media'], r: 4 },
    { c: 'senal', t: 'seg', eq: 'anaquel-q', d: 'Falta la hoja de seguridad y el rombo de riesgo en anaqueles de químicos.', a: 'Colocar hojas de seguridad y señalización NOM-018.', u: ['media'], r: 2 },
    { c: 'senal', t: 'seg', eq: 'transformador', d: 'Señal de “Riesgo eléctrico” caída y rota en la reja del transformador.', a: 'Reponer señal y fijarla con tornillería.', u: ['media', 'baja'], r: 2 },
    { c: 'incendio', t: 'seg', eq: 'extintores', d: 'Extintor con manómetro en zona roja y etiqueta de recarga vencida.', a: 'Recargar o sustituir y actualizar etiqueta.', u: ['alta'], r: 2 },
    { c: 'incendio', t: 'seg', eq: 'extintores', d: 'Extintor obstruido por tarimas; no se ve ni se alcanza.', a: 'Despejar 1 m alrededor y señalizar en piso.', u: ['media', 'alta'], r: 2 },
    { c: 'estructura', t: 'mant', eq: 'anden-4', d: 'Cortina del andén no cierra completo; guía doblada.', a: 'Enderezar guía y ajustar resortes.', u: ['media', 'baja'], r: 5 },
    { c: 'estructura', t: 'seg', eq: 'instalacion', d: 'Barandal flojo en la escalera de acceso a la plataforma.', a: 'Soldar soportes y probar resistencia.', u: ['alta', 'critica'], r: 5 },
    { c: 'estructura', t: 'mant', eq: 'tolva-1', d: 'Rejilla de la tolva con barras rotas.', a: 'Cambiar rejilla completa.', u: ['alta', 'media'], r: 5 },
    { c: 'estructura', t: 'mant', eq: 'instalacion', d: 'Goteras sobre el área de ensacado cuando llueve.', a: 'Sellar láminas y canalón.', u: ['media', 'baja'], r: 5 },
    { c: 'epp', t: 'seg', eq: 'molino-1', d: 'Operador sin protección auditiva junto al molino.', a: 'Dotar de tapones, plática de 5 minutos y verificar uso.', u: ['media', 'alta'], r: 3 },
    { c: 'epp', t: 'seg', eq: 'montacargas', d: 'Montacargas circulando con carga elevada y sin claxon.', a: 'Reparar claxon y reforzar capacitación del operador.', u: ['alta'], r: 3 },
    { c: 'epp', t: 'seg', eq: 'soldadora', d: 'Trabajo de soldadura sin pantalla ni permiso de trabajo en caliente.', a: 'Suspender, emitir permiso y usar equipo completo.', u: ['critica', 'alta'], r: 2 },
    { c: 'fuga', t: 'seg', eq: 'tanque-diesel', d: 'Manchas de diésel alrededor de la bomba del tanque; sin material absorbente.', a: 'Limpiar con absorbente y revisar la manguera.', u: ['media', 'alta'], r: 0 },
    { c: 'incendio', t: 'seg', eq: 'regadera', d: 'Lavaojos sin agua; la válvula está cerrada.', a: 'Abrir válvula, probar semanalmente y registrar.', u: ['alta'], r: 2 },
  ];
  const AREA_GEN = ['molienda', 'mezclado', 'ensacado', 'bodega-pt', 'recepcion', 'patio', 'taller'];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const iso = (d) => MP.iso(d);
  const finDelDia = (d) => { const x = new Date(d); x.setHours(23, 59, 0, 0); return x; };
  PAT.compromiso = function (fecha, urgId) {
    const u = PAT.urg(urgId), d = new Date(fecha);
    if (u.plazo <= 1) return iso(new Date(d.getTime() + 24 * 36e5));
    d.setDate(d.getDate() + u.plazo);
    return iso(finDelDia(d));
  };

  // ------------------------------------------------------------------
  // Demostración: 150 días de hallazgos con patrones sembrados
  // ------------------------------------------------------------------
  function generar(st) {
    const r = rng(40917);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const DIAS = 150;
    const out = [];
    const eqArea = (eq) => { const e = BASE_EQ.find((x) => x.id === eq); return e.area || pick(AREA_GEN); };
    const resp = (i) => BASE_RESP[i].nombre;
    const DUR = { critica: [0.15, 1.6], alta: [0.8, 4.5], media: [2, 10], baja: [4, 22] };
    const reporto = ['Jefe de Seguridad Industrial', 'Jefe de Seguridad Industrial', 'Andrea Félix', 'Martín Osuna'];
    let seq = 1;
    const nuevo = (dia, p, extra = {}) => {
      const f = haceDias(dia); f.setHours(7 + Math.floor(r() * 10), Math.floor(r() * 60));
      if (f > MP.TODAY) f.setTime(MP.TODAY.getTime() - 40 * 60e3);
      const urg = extra.urgencia || pick(p.u);
      const respN = extra.responsable || (p.r === 0 && r() < 0.18 ? resp(5) : resp(p.r));
      const fotos = []; const nf = 1 + Math.floor(r() * 2.4);
      for (let k = 0; k < nf; k++) fotos.push(`demo:${p.c}:${(seq * 7 + k * 13) % 97}`);
      const h = {
        id: 'OT-' + String(seq++).padStart(4, '0'), fecha: iso(f), creado: iso(f), tipo: p.t, categoria: p.c, area: extra.area || eqArea(p.eq), equipo: p.eq,
        descripcion: p.d, accion: p.a, urgencia: urg, responsable: respN, reporto: pick(reporto), fotos, estado: 'abierta', eventos: [{ fecha: iso(f), t: 'alta', texto: 'Hallazgo registrado y orden de trabajo creada.' }],
      };
      h.compromiso = PAT.compromiso(h.fecha, urg);
      // ¿Se atendió?
      let dur = DUR[urg][0] + r() * (DUR[urg][1] - DUR[urg][0]);
      if (respN === resp(5)) dur *= 1.6; // el contratista tarda más
      if (r() < 0.1) dur *= 2.2; // algunas se atrasan
      const inicio = new Date(f.getTime() + Math.min(dur * 0.35, 2) * D);
      const cierre = new Date(f.getTime() + dur * D);
      if (inicio < MP.TODAY) { h.estado = 'proceso'; h.inicio = iso(inicio); h.eventos.push({ fecha: iso(inicio), t: 'inicio', texto: `${respN.split(' ')[0]} comenzó el trabajo.` }); }
      if (cierre < MP.TODAY && !extra.abierta) {
        h.estado = 'cerrada';
        h.cierre = { fecha: iso(cierre), nota: 'Trabajo terminado y área liberada.', por: respN, fotos: [`demo:${p.c}:${(seq * 7) % 97}:ok`] };
        h.eventos.push({ fecha: iso(cierre), t: 'cierre', texto: 'Orden cerrada con foto de evidencia.' });
      }
      if (extra.abierta) { h.estado = extra.estado || 'abierta'; if (h.estado === 'abierta') { delete h.inicio; h.eventos = h.eventos.slice(0, 1); } }
      out.push(h);
      return h;
    };
    for (let d = DIAS; d >= 0; d--) {
      const dt = haceDias(d); const dow = dt.getDay();
      if (dow === 0) continue;
      const n = dow === 6 ? (r() < 0.4 ? 1 : 0) : 1 + (r() < 0.35 ? 1 : 0) - (r() < 0.22 ? 1 : 0);
      for (let k = 0; k < n; k++) nuevo(d, pick(PLANT));
    }
    // Patrones sembrados: el molino 2 tira aceite una y otra vez
    [118, 92, 71, 47, 25, 9].forEach((d) => nuevo(d, PLANT[0]));
    // Pendientes graves para el tablero: una crítica vencida y varias altas abiertas
    nuevo(3, PLANT[4], { urgencia: 'critica', abierta: true, estado: 'proceso' });
    nuevo(5, PLANT[8], { urgencia: 'alta', abierta: true });
    nuevo(9, PLANT[22], { urgencia: 'alta', abierta: true, responsable: resp(5), estado: 'proceso' });
    nuevo(1, PLANT[19], { urgencia: 'alta', abierta: true });
    nuevo(0, PLANT[15], { urgencia: 'critica', abierta: true });
    nuevo(12, PLANT[23], { urgencia: 'media', abierta: true, responsable: resp(5) });
    nuevo(20, PLANT[21], { urgencia: 'baja', abierta: true, responsable: resp(5) });
    out.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    out.forEach((h, i) => (h.id = 'OT-' + String(i + 1).padStart(4, '0')));
    return out;
  }

  // ------------------------------------------------------------------
  // Almacenamiento
  // ------------------------------------------------------------------
  const KEY = 'nutrikowi.erp.patio.v1';
  const DIA = () => MP.iso(MP.TODAY).slice(0, 10);
  PAT.AJUSTES_BASE = { reporteDia: 1, reporteHora: '07:00', reporteAuto: true };
  PAT.store = {
    state: null, version: 0,
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.ordenes) && (s.editado || s.generado === DIA())) { this.state = s; const sinSol = !s.solicitudes; migrar(s); if (sinSol && PAT.demoSolicitudes) PAT.demoSolicitudes(s); this.version++; return; } } catch (e) { /* se regenera */ }
      this.reset();
    },
    reset() {
      this.state = { ordenes: [], generado: DIA(), editado: false, reportes: [] };
      migrar(this.state);
      this.state.ordenes = generar(this.state);
      if (PAT.demoSolicitudes) PAT.demoSolicitudes(this.state);
      this.save(false);
    },
    save(editado = true) {
      if (editado) this.state.editado = true;
      this.version++;
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { MP.toast('No se pudo guardar', 'El almacenamiento del navegador está lleno.', 'warn'); }
    },
    nextId() { const m = this.state.ordenes.reduce((a, h) => Math.max(a, +h.id.split('-')[1] || 0), 0); return 'OT-' + String(m + 1).padStart(4, '0'); },
  };
  function migrar(st) {
    st.listas = st.listas || {};
    if (!st.listas.areas) st.listas.areas = BASE_AREAS.map((x) => ({ ...x }));
    if (!st.listas.equipos) st.listas.equipos = BASE_EQ.map((x) => ({ ...x }));
    if (!st.listas.categorias) st.listas.categorias = BASE_CAT.map((x) => ({ ...x }));
    if (!st.listas.responsables) st.listas.responsables = BASE_RESP.map((x) => ({ ...x }));
    if (!st.urgencias) st.urgencias = BASE_URG.map((x) => ({ ...x }));
    st.ajustes = { ...PAT.AJUSTES_BASE, ...(st.ajustes || {}) };
    st.reportes = st.reportes || [];
    st.solicitudes = st.solicitudes || [];
  }

  // ------------------------------------------------------------------
  // Consultas
  // ------------------------------------------------------------------
  const L = (k) => PAT.store.state.listas[k];
  PAT.area = (id) => L('areas').find((x) => x.id === id) || { id, nombre: id || 'Sin área' };
  PAT.equipo = (id) => L('equipos').find((x) => x.id === id) || { id, nombre: id || 'Sin equipo' };
  PAT.cat = (id) => L('categorias').find((x) => x.id === id) || { id, nombre: id || 'Otro', icon: 'circle-help' };
  PAT.resp = (n) => L('responsables').find((x) => MP.norm(x.nombre) === MP.norm(n)) || { nombre: n, puesto: '' };
  PAT.escena = (catId) => (PAT.ESCENAS.includes(catId) ? catId : (PAT.cat(catId).escena || 'orden'));

  PAT.ahora = () => MP.TODAY.getTime();
  PAT.vencida = (h) => h.estado !== 'cerrada' && new Date(h.compromiso).getTime() < PAT.ahora();
  PAT.aTiempo = (h) => h.estado === 'cerrada' && h.cierre && h.cierre.fecha <= h.compromiso;
  PAT.diasAbierta = (h) => ((h.estado === 'cerrada' && h.cierre ? new Date(h.cierre.fecha) : MP.TODAY) - new Date(h.fecha)) / D;
  PAT.restante = (h) => (new Date(h.compromiso).getTime() - PAT.ahora()) / 36e5; // horas
  // Orden de prioridad: urgencia, luego vencidas, luego la fecha compromiso más cercana
  PAT.ordenar = (a, b) => (a.estado === 'cerrada') - (b.estado === 'cerrada') || PAT.urgRank(a.urgencia) - PAT.urgRank(b.urgencia) || PAT.vencida(b) - PAT.vencida(a) || (a.compromiso < b.compromiso ? -1 : 1);
  PAT.activas = () => PAT.store.state.ordenes.filter((h) => h.estado !== 'cerrada').sort(PAT.ordenar);

  PAT.plazoTexto = function (h) {
    if (h.estado === 'cerrada') return PAT.aTiempo(h) ? { t: 'Cerrada a tiempo', c: 'ok' } : { t: `Cerrada ${tiempo((new Date(h.cierre.fecha) - new Date(h.compromiso)) / 36e5)} tarde`, c: 'warn' };
    const hr = PAT.restante(h);
    if (hr < 0) return { t: `Vencida hace ${tiempo(-hr)}`, c: 'danger' };
    if (hr < 48) return { t: `Vence en ${tiempo(hr)}`, c: 'warn' };
    return { t: `Vence el ${MP.f.dateS(h.compromiso)}`, c: 'muted' };
  };
  function tiempo(h) { return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 36 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`; }
  PAT.tiempo = tiempo;

  // Carga de trabajo de un responsable
  PAT.cargaDe = function (nombre) {
    const l = PAT.store.state.ordenes.filter((h) => MP.norm(h.responsable) === MP.norm(nombre) && h.estado !== 'cerrada');
    return { activas: l.length, vencidas: l.filter(PAT.vencida).length, criticas: l.filter((h) => h.urgencia === 'critica').length };
  };
  // Reincidencia de un equipo en los últimos días
  PAT.historialEquipo = function (eq, dias = 90, excepto) {
    const desde = iso(haceDias(dias));
    return PAT.store.state.ordenes.filter((h) => h.equipo === eq && h.fecha >= desde && h.id !== excepto && eq !== 'instalacion' && eq !== 'extintores').sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  };

  // Periodos (mismo criterio que diésel)
  PAT.periodo = (modo, off) => MP.DSL.periodo(modo, off);
  PAT.semanaNum = function (d) {
    const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7));
    const w1 = new Date(x.getFullYear(), 0, 4);
    return 1 + Math.round(((x - w1) / D - 3 + ((w1.getDay() + 6) % 7)) / 7);
  };
  const activaEn = (h, t) => h.fecha < t && (h.estado !== 'cerrada' || h.cierre.fecha >= t);
  PAT.activaEn = activaEn;

  // Resumen de un periodo: lo nuevo, lo cerrado, lo que quedó pendiente al corte
  PAT.resumen = function (p) {
    const st = PAT.store.state;
    const corte = p.enCurso ? iso(MP.TODAY) : p.fin;
    const nuevos = st.ordenes.filter((h) => h.fecha >= p.ini && h.fecha < p.fin);
    const cerrados = st.ordenes.filter((h) => h.estado === 'cerrada' && h.cierre.fecha >= p.ini && h.cierre.fecha < p.fin);
    const pendientes = st.ordenes.filter((h) => activaEn(h, corte));
    const vencidas = pendientes.filter((h) => h.compromiso < corte);
    const aTiempo = cerrados.filter(PAT.aTiempo).length;
    const dias = cerrados.map((h) => (new Date(h.cierre.fecha) - new Date(h.fecha)) / D);
    return {
      nuevos, cerrados, pendientes, vencidas,
      criticas: nuevos.filter((h) => h.urgencia === 'critica').length,
      pctATiempo: cerrados.length ? (aTiempo / cerrados.length) * 100 : null,
      diasProm: dias.length ? dias.reduce((a, b) => a + b, 0) / dias.length : null,
      corte,
    };
  };

  // Hallazgos del periodo, en palabras
  PAT.lectura = function (p, s, sa) {
    const out = [];
    const crit = s.pendientes.filter((h) => h.urgencia === 'critica');
    if (crit.length) out.push({ nivel: 3, icon: 'siren', titulo: `${crit.length} ${crit.length > 1 ? 'órdenes' : 'orden'} crítica${crit.length > 1 ? 's' : ''} sin cerrar`, texto: crit.map((h) => `${h.id}: ${h.descripcion.replace(/[.;].*$/, '')} (${PAT.equipo(h.equipo).nombre})`).join(' · '), ref: crit[0].id });
    if (s.vencidas.length) {
      const porR = new Map(); s.vencidas.forEach((h) => porR.set(h.responsable, (porR.get(h.responsable) || 0) + 1));
      const top = [...porR.entries()].sort((a, b) => b[1] - a[1])[0];
      out.push({ nivel: 2, icon: 'calendar-x-2', titulo: `${s.vencidas.length} ${s.vencidas.length > 1 ? 'órdenes' : 'orden'} pasaron su fecha compromiso`, texto: `${top[0]} tiene ${top[1]} de ellas. Revisa si le falta material, apoyo o si el plazo no era realista.`, ref: s.vencidas.sort(PAT.ordenar)[0].id });
    }
    // Equipos reincidentes en 90 días
    const eqs = new Map(); PAT.store.state.ordenes.filter((h) => h.fecha >= iso(haceDias(90)) && h.fecha < p.fin && !['instalacion', 'extintores'].includes(h.equipo)).forEach((h) => eqs.set(h.equipo, (eqs.get(h.equipo) || 0) + 1));
    const rein = [...eqs.entries()].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]);
    if (rein.length) {
      const [eq, n] = rein[0]; const l = PAT.historialEquipo(eq, 90); const cat = PAT.cat(l[0].categoria).nombre.toLowerCase();
      out.push({ nivel: 2, icon: 'repeat-2', titulo: `${PAT.equipo(eq).nombre}: ${n} hallazgos en 90 días`, texto: `La mayoría de ${cat}. Corregir cada vez no está resolviendo la causa; conviene una revisión de fondo o un mantenimiento mayor.`, ref: l[0].id });
    }
    if (sa && s.nuevos.length && sa.nuevos.length) {
      const d = (s.nuevos.length - sa.nuevos.length) / sa.nuevos.length * 100;
      if (Math.abs(d) >= 25) out.push({ nivel: d > 0 ? 1 : 0, icon: d > 0 ? 'trending-up' : 'trending-down', titulo: `${d > 0 ? 'Más' : 'Menos'} hallazgos que el periodo anterior`, texto: `${s.nuevos.length} contra ${sa.nuevos.length}. ${d > 0 ? 'Puede ser más supervisión o más condiciones inseguras: revisa las áreas que subieron.' : 'Si la supervisión fue la misma, las correcciones están funcionando.'}` });
    }
    const porA = new Map(); s.nuevos.forEach((h) => porA.set(h.area, (porA.get(h.area) || 0) + 1));
    const ta = [...porA.entries()].sort((a, b) => b[1] - a[1])[0];
    if (ta && ta[1] >= 3) out.push({ nivel: 1, icon: 'map-pin', titulo: `${PAT.area(ta[0]).nombre} concentra ${ta[1]} de ${s.nuevos.length} hallazgos`, texto: 'Es el área a recorrer primero en la próxima supervisión.' });
    if (s.pctATiempo != null && s.pctATiempo >= 85 && s.cerrados.length >= 3) out.push({ nivel: 0, icon: 'circle-check', titulo: `${MP.f.n(s.pctATiempo)} % de las órdenes se cerraron a tiempo`, texto: `${s.cerrados.length} órdenes cerradas en promedio en ${MP.f.n1(s.diasProm)} días.` });
    return out;
  };

  // ------------------------------------------------------------------
  // Altas y cambios
  // ------------------------------------------------------------------
  PAT.LISTAS = {
    areas: { t: 'Áreas', uno: 'área', icon: 'map-pin', campo: 'area', porId: true },
    equipos: { t: 'Equipos', uno: 'equipo', icon: 'cog', campo: 'equipo', porId: true },
    categorias: { t: 'Tipos de hallazgo', uno: 'tipo de hallazgo', icon: 'tags', campo: 'categoria', porId: true },
    responsables: { t: 'Responsables', uno: 'responsable', icon: 'user-cog', campo: 'responsable' },
  };
  PAT.lista = (k) => L(k);
  PAT.usos = function (k, e) {
    const C = PAT.LISTAS[k], st = PAT.store.state;
    const n = st.ordenes.filter((h) => (C.porId ? h[C.campo] === e.id : MP.norm(h[C.campo]) === MP.norm(e.nombre))).length;
    return k === 'areas' ? n + L('equipos').filter((q) => q.area === e.id).length : n;
  };
  const limpio = (v) => String(v || '').trim().replace(/\s+/g, ' ');
  PAT.listaAlta = function (k, d) {
    const nombre = limpio(d.nombre);
    if (!nombre) return { error: 'Escribe el nombre.' };
    const l = L(k);
    const ya = l.find((x) => MP.norm(x.nombre) === MP.norm(nombre) && (k !== 'equipos' || x.area === (d.area || null)));
    if (ya) return { error: `“${ya.nombre}” ya existe${ya.activo === false ? ' (dado de baja: puedes reactivarlo)' : ''}.` };
    const id = MP.norm(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) + '-' + Date.now().toString(36).slice(-4);
    const item = { ...d, id, nombre, activo: true, alta: iso(new Date()) };
    if (k === 'equipos') item.area = d.area || null;
    if (k === 'categorias') { item.icon = d.icon || 'tags'; item.escena = d.escena || 'orden'; }
    l.push(item);
    PAT.store.save();
    return { item };
  };
  PAT.listaEditar = function (k, id, d) {
    const l = L(k), e = l.find((x) => x.id === id);
    const nombre = limpio(d.nombre);
    if (!nombre) return { error: 'Escribe el nombre.' };
    if (l.some((x) => x !== e && MP.norm(x.nombre) === MP.norm(nombre) && (k !== 'equipos' || x.area === (d.area || null)))) return { error: `Ya existe “${nombre}”.` };
    let corregidas = 0;
    if (k === 'responsables' && nombre !== e.nombre) PAT.store.state.ordenes.forEach((h) => { if (MP.norm(h.responsable) === MP.norm(e.nombre)) { h.responsable = nombre; corregidas++; } });
    Object.assign(e, d, { nombre });
    if (k === 'equipos') e.area = d.area || null;
    PAT.store.save();
    return { item: e, corregidas };
  };
  PAT.listaActivar = function (k, id, on) {
    const e = L(k).find((x) => x.id === id);
    e.activo = on; if (on) delete e.baja; else e.baja = iso(new Date());
    PAT.store.save();
    return e;
  };
  PAT.asegurarResp = function (nombre, puesto) {
    const n = limpio(nombre); if (!n) return;
    const l = L('responsables'), e = l.find((x) => MP.norm(x.nombre) === MP.norm(n));
    if (e) { e.activo = true; return; }
    l.push({ id: 'p' + Date.now().toString(36), nombre: n, puesto: puesto || '', activo: true, alta: iso(new Date()) });
  };

  PAT.guardarOrden = function (datos, editId) {
    const st = PAT.store.state;
    if (editId) {
      const h = st.ordenes.find((x) => x.id === editId);
      const cambioUrg = h.urgencia !== datos.urgencia;
      Object.assign(h, datos);
      h.eventos.push({ fecha: iso(new Date()), t: 'edicion', texto: cambioUrg ? `Datos corregidos; urgencia cambiada a ${PAT.urg(datos.urgencia).nombre}.` : 'Datos de la orden corregidos.' });
      PAT.asegurarResp(datos.responsable);
      PAT.store.save();
      return h;
    }
    const h = { id: PAT.store.nextId(), creado: iso(new Date()), estado: 'abierta', reporto: 'Jefe de Seguridad Industrial', ...datos, eventos: [{ fecha: iso(new Date()), t: 'alta', texto: 'Hallazgo registrado y orden de trabajo creada.' }] };
    st.ordenes.push(h);
    PAT.asegurarResp(datos.responsable);
    PAT.store.save();
    return h;
  };
  PAT.evento = function (h, t, texto, extra) {
    h.eventos.push({ fecha: iso(new Date()), t, texto, ...(extra || {}) });
  };
  PAT.iniciar = function (h) { h.estado = 'proceso'; h.inicio = iso(new Date()); PAT.evento(h, 'inicio', `${h.responsable.split(' ')[0]} comenzó el trabajo.`); PAT.store.save(); };
  PAT.cerrar = function (h, d) {
    h.estado = 'cerrada';
    h.cierre = { fecha: d.fecha || iso(new Date()), nota: d.nota || '', por: d.por || h.responsable, fotos: d.fotos || [] };
    if (!h.inicio) h.inicio = h.cierre.fecha;
    PAT.evento(h, 'cierre', `Orden cerrada${d.fotos && d.fotos.length ? ' con foto de evidencia' : ''}.${d.nota ? ' ' + d.nota : ''}`);
    PAT.store.save();
  };
  PAT.reabrir = function (h, motivo) { h.estado = 'proceso'; delete h.cierre; PAT.evento(h, 'reabre', `Orden reabierta${motivo ? ': ' + motivo : ''}.`); PAT.store.save(); };
  PAT.borrar = function (id) { const st = PAT.store.state; st.ordenes = st.ordenes.filter((h) => h.id !== id); PAT.store.save(); };

  // ------------------------------------------------------------------
  // Fotos: las que se suben se comprimen y se guardan en IndexedDB (no caben en localStorage)
  // ------------------------------------------------------------------
  const DBN = 'nutrikowi-erp-fotos';
  let dbP = null; const mem = new Map();
  const db = () => dbP || (dbP = new Promise((res) => {
    try {
      const q = indexedDB.open(DBN, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('fotos');
      q.onsuccess = () => res(q.result); q.onerror = () => res(null);
    } catch (e) { res(null); }
  }));
  PAT.fotos = {
    async put(dataUrl) {
      const id = 'idb:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      mem.set(id, dataUrl);
      const d = await db();
      if (d) await new Promise((res) => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').put(dataUrl, id); t.oncomplete = res; t.onerror = res; });
      return id;
    },
    async get(ref) {
      if (!ref) return '';
      if (ref.startsWith('demo:')) return PAT.fotoDemo(ref);
      if (mem.has(ref)) return mem.get(ref);
      const d = await db(); if (!d) return '';
      const v = await new Promise((res) => { const q = d.transaction('fotos').objectStore('fotos').get(ref); q.onsuccess = () => res(q.result || ''); q.onerror = () => res(''); });
      if (v) mem.set(ref, v);
      return v;
    },
    async del(ref) { mem.delete(ref); const d = await db(); if (d && ref && ref.startsWith('idb:')) d.transaction('fotos', 'readwrite').objectStore('fotos').delete(ref); },
  };
  // Reduce la foto a 1280 px y la convierte a JPEG
  PAT.comprimir = (file) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const k = Math.min(1, (MP.nube && MP.nube.activa ? 1024 : 1280) / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', MP.nube && MP.nube.activa ? 0.72 : 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No es una imagen')); };
    img.src = url;
  });
  // Pinta las <img data-foto="ref"> de un contenedor
  PAT.pintarFotos = function (root) {
    (root || document).querySelectorAll('img[data-foto]:not([src])').forEach(async (img) => { const u = await PAT.fotos.get(img.dataset.foto); if (u) img.src = u; else img.closest('.foto')?.classList.add('foto--sin'); });
  };
  PAT.img = (ref, alt, cls) => `<span class="foto ${cls || ''}"><img data-foto="${MP.esc(ref)}" alt="${MP.esc(alt || 'Foto del hallazgo')}" loading="lazy" decoding="async"></span>`;
})();
