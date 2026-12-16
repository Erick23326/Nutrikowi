/* Catálogos, datos de demostración y almacenamiento local.
   Todo es ficticio: nombres, placas, remisiones, precios y tolerancias son de ejemplo. */
(function () {
  const MP = (window.MP = window.MP || {});
  MP.TODAY = new Date();
  const haceDias = (n) => { const d = new Date(MP.TODAY); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

  // ------------------------------------------------------------------
  // Catálogos
  // ------------------------------------------------------------------
  MP.PRODUCTOS = [
    { id: 'maiz', nombre: 'Maíz amarillo', tol: 0.25, precio: 5600, color: '#E3A92B', tipo: 'grano' },
    { id: 'sorgo', nombre: 'Sorgo', tol: 0.25, precio: 4900, color: '#A4532A', tipo: 'grano' },
    { id: 'soya', nombre: 'Pasta de soya', tol: 0.2, precio: 9800, color: '#C9A877', tipo: 'harina' },
    { id: 'trigo', nombre: 'Trigo', tol: 0.25, precio: 6100, color: '#C98E3C', tipo: 'grano' },
    { id: 'ddgs', nombre: 'DDGS', tol: 0.3, precio: 5200, color: '#9C6B2F', tipo: 'harina' },
    { id: 'harinolina', nombre: 'Harinolina', tol: 0.3, precio: 6400, color: '#B9A37A', tipo: 'harina' },
    { id: 'carbonato', nombre: 'Carbonato de calcio', tol: 0.15, precio: 1350, color: '#D9D6CF', tipo: 'mineral' },
    { id: 'aceite', nombre: 'Aceite crudo de soya', tol: 0.1, precio: 24500, color: '#D7A320', tipo: 'liquido' },
  ];

  MP.PROCEDENCIAS = [
    { id: 'bod-guasave', nombre: 'Bodega Guasave', tipo: 'bodega', km: 168 },
    { id: 'bod-navolato', nombre: 'Bodega Navolato', tipo: 'bodega', km: 242 },
    { id: 'bod-mochis', nombre: 'Bodega Los Mochis', tipo: 'bodega', km: 115 },
    { id: 'pto-topo', nombre: 'Terminal Topolobampo', tipo: 'bodega', km: 132 },
    { id: 'prov-fuerte', nombre: 'Granos del Fuerte', tipo: 'proveedor', km: 96 },
    { id: 'prov-pacifico', nombre: 'Agroinsumos del Pacífico', tipo: 'proveedor', km: 310 },
    { id: 'prov-oleag', nombre: 'Oleaginosas del Noroeste', tipo: 'proveedor', km: 285 },
    { id: 'prov-calizas', nombre: 'Calizas de Sinaloa', tipo: 'proveedor', km: 74 },
  ];

  MP.PROPIEDADES = [
    { id: 'propia', nombre: 'Propia (Nutrikowi)' },
    { id: 'proveedor', nombre: 'Del proveedor (en consignación)' },
    { id: 'maquila', nombre: 'De tercero (maquila)' },
  ];

  MP.CAUSAS = [
    { id: 'merma-natural', nombre: 'Merma natural (humedad, polvo)' },
    { id: 'bascula-origen', nombre: 'Báscula de origen descalibrada' },
    { id: 'bascula-planta', nombre: 'Báscula de planta' },
    { id: 'derrame', nombre: 'Derrame o lona en mal estado' },
    { id: 'sustraccion', nombre: 'Sustracción probable en trayecto' },
    { id: 'captura', nombre: 'Error de captura o de remisión' },
    { id: 'otra', nombre: 'Otra' },
  ];

  MP.DICTAMENES = [
    { id: 'aceptada', nombre: 'Aceptada sin castigo', tono: 'ok' },
    { id: 'castigo-transportista', nombre: 'Castigo al transportista', tono: 'danger' },
    { id: 'reclamacion-proveedor', nombre: 'Reclamación al proveedor', tono: 'warn' },
    { id: 'investigacion', nombre: 'En investigación', tono: 'info' },
    { id: 'corregir', nombre: 'Corregir captura', tono: 'muted' },
  ];

  MP.TIPOS = [
    { id: 'grano', nombre: 'Grano', tol: 0.25, color: '#D9A441' },
    { id: 'harina', nombre: 'Harina o pasta', tol: 0.3, color: '#BFA17A' },
    { id: 'mineral', nombre: 'Mineral o polvo', tol: 0.15, color: '#D9D6CF' },
    { id: 'liquido', nombre: 'Líquido', tol: 0.1, color: '#C99A2E' },
  ];

  // Guardias de báscula (ficticios). El turno A pesa con los dos primeros, el B con los otros dos.
  MP.GUARDIAS = ['Alonso Ibarra', 'Brenda Medina', 'Ciro Valdez', 'Diana Osuna'];

  MP.AJUSTES_BASE = { esperaHoras: 24, reincidenciaEventos: 3, reincidenciaDias: 60, capacidadMax: 40, capacidadMin: 8 };

  const BASE_PROD = MP.PRODUCTOS.map((p) => ({ ...p }));
  const BASE_PROC = MP.PROCEDENCIAS.map((p) => ({ ...p }));
  const BASE_LISTAS = { causas: MP.CAUSAS.map((x) => ({ ...x })), dictamenes: MP.DICTAMENES.map((x) => ({ ...x })), propiedades: MP.PROPIEDADES.map((x) => ({ ...x })) };
  const listasBase = () => JSON.parse(JSON.stringify(BASE_LISTAS));
  MP.prod = (id) => MP.PRODUCTOS.find((p) => p.id === id) || { id, nombre: id, tol: 0.25, precio: 0, color: '#bbb' };
  MP.proc = (id) => MP.PROCEDENCIAS.find((p) => p.id === id) || { id, nombre: id, tipo: 'bodega' };
  MP.prop = (id) => MP.PROPIEDADES.find((p) => p.id === id) || { id, nombre: id };

  // ------------------------------------------------------------------
  // Generador de demostración (determinista)
  // ------------------------------------------------------------------
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generar() {
    const r = rng(20261215);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const between = (a, b) => a + r() * (b - a);
    const gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

    // Choferes con su unidad habitual y las rutas que cubren
    const CH = [
      { n: 'Ramiro Félix Ochoa', placas: ['VK-48-213'], rutas: ['bod-navolato', 'bod-navolato', 'bod-guasave'] },
      { n: 'Héctor Lugo Inzunza', placas: ['VK-48-213', 'VL-10-554'], rutas: ['bod-navolato', 'bod-mochis'] },
      { n: 'Óscar Beltrán Zazueta', placas: ['UZ-77-902'], rutas: ['bod-guasave', 'bod-guasave', 'pto-topo'] },
      { n: 'Jesús Armenta López', placas: ['VB-31-640'], rutas: ['prov-pacifico', 'bod-guasave'] },
      { n: 'Martín Gastélum Ruiz', placas: ['VB-31-641'], rutas: ['prov-pacifico', 'pto-topo'] },
      { n: 'Luis Ángel Sauceda', placas: ['UY-05-118'], rutas: ['prov-pacifico', 'prov-fuerte'] },
      { n: 'Francisco Valenzuela', placas: ['VD-62-307'], rutas: ['pto-topo', 'bod-mochis'] },
      { n: 'Arturo Leyva Camacho', placas: ['VD-62-308'], rutas: ['pto-topo', 'prov-oleag'] },
      { n: 'José Manuel Quiñónez', placas: ['UX-90-015'], rutas: ['prov-oleag', 'prov-oleag', 'bod-mochis'] },
      { n: 'Rafael Soto Cázarez', placas: ['VF-14-722'], rutas: ['prov-calizas', 'prov-fuerte'] },
      { n: 'Ernesto Bojórquez', placas: ['VF-14-723'], rutas: ['prov-fuerte', 'bod-guasave'] },
      { n: 'Saúl Montoya Rubio', placas: ['UW-36-480'], rutas: ['bod-mochis', 'bod-navolato', 'prov-calizas'] },
      { n: 'Daniel Castro Félix', placas: ['VG-58-099'], rutas: ['bod-guasave', 'prov-fuerte'] },
      { n: 'Iván Rochín Torres', placas: ['VG-58-100', 'UW-36-480'], rutas: ['pto-topo', 'bod-navolato'] },
    ];

    const productosPorOrigen = {
      'bod-guasave': ['maiz', 'maiz', 'sorgo', 'trigo'],
      'bod-navolato': ['maiz', 'maiz', 'sorgo'],
      'bod-mochis': ['maiz', 'trigo', 'sorgo'],
      'pto-topo': ['soya', 'soya', 'trigo', 'maiz'],
      'prov-fuerte': ['maiz', 'sorgo'],
      'prov-pacifico': ['soya', 'ddgs', 'harinolina'],
      'prov-oleag': ['aceite', 'soya', 'harinolina'],
      'prov-calizas': ['carbonato'],
    };
    const prefRem = { 'bod-guasave': 'GSV', 'bod-navolato': 'NAV', 'bod-mochis': 'LMM', 'pto-topo': 'TOP', 'prov-fuerte': 'GDF', 'prov-pacifico': 'AGP', 'prov-oleag': 'OLN', 'prov-calizas': 'CSI' };
    const folioRem = {}; Object.keys(prefRem).forEach((k, i) => (folioRem[k] = 10400 + i * 1370));

    const out = [];
    let folio = 2610;
    const r2 = rng(4417); // aparte, para no mover los demás patrones
    const inicio = haceDias(120);
    let dupDone = false;

    for (let d = new Date(inicio); d < MP.TODAY; d.setDate(d.getDate() + 1)) {
      const dow = d.getDay();
      if (dow === 0) continue; // domingo sin recepciones
      const n = dow === 6 ? 2 : 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const ch = pick(CH);
        const origen = pick(ch.rutas);
        const prodId = pick(productosPorOrigen[origen]);
        const prod = MP.prod(prodId);
        let placas = ch.placas[0];
        if (ch.placas.length > 1 && r() < 0.35) placas = ch.placas[1];

        // Llegada entre 6:00 y 18:00
        const llegada = new Date(d); llegada.setHours(6 + Math.floor(r() * 12), Math.floor(r() * 12) * 5, 0, 0);
        let esperaH = Math.max(0.4, Math.abs(gauss() * 4 + 3));
        if (r() < 0.09) esperaH = between(26, 52); // unidades que esperan más de un día
        const descarga = new Date(llegada.getTime() + esperaH * 3600000);
        if (descarga > MP.TODAY) continue;

        const enviado = prod.tipo === 'liquido' ? between(24, 30) : prod.tipo === 'mineral' ? between(30, 35) : between(28.5, 37.5);
        // Merma base: pequeña, centrada cerca de -0.05 %
        let pct = gauss() * 0.07 - 0.05;
        // Humedad / polvo cuando la unidad espera mucho
        if (esperaH > 24 && (prod.tipo === 'grano' || prod.tipo === 'harina')) pct -= between(0.12, 0.3);
        // Patrón 1: chofer reincidente en ruta Navolato
        if (ch.n === 'Ramiro Félix Ochoa' && r() < 0.72) pct = -between(0.55, 1.15);
        // Patrón 2: báscula de origen descalibrada desde octubre (todos los choferes)
        if (origen === 'prov-pacifico' && llegada >= haceDias(75)) pct = -between(0.34, 0.62) + gauss() * 0.04;
        // Patrón 3: problema que empieza a finales de noviembre
        if (ch.n === 'Óscar Beltrán Zazueta' && llegada >= haceDias(21) && r() < 0.85) pct = -between(0.42, 0.78);
        // Sobrantes ocasionales (báscula o remisión)
        if (r() < 0.012) pct = between(0.35, 0.8);

        const turnoA = r2() < 0.6;
        const guardia = turnoA ? MP.GUARDIAS[r2() < 0.5 ? 0 : 1] : MP.GUARDIAS[r2() < 0.55 ? 2 : 3];
        // Patrón 5: la báscula del turno B con Ciro Valdez da sobrantes más seguido
        if (guardia === 'Ciro Valdez' && r2() < 0.07) pct = between(0.32, 0.7);
        const recibido = enviado * (1 + pct / 100);
        const pref = prefRem[origen];
        const remisiones = [`${pref}-${folioRem[origen]++}`];
        if (r() < 0.12) remisiones.push(`${pref}-${folioRem[origen]++}`);

        const rec = {
          id: `MP-${folio++}`,
          llegada: iso(llegada),
          descarga: iso(descarga),
          producto: prodId,
          remisiones,
          enviado: round3(enviado),
          recibido: round3(recibido),
          procedencia: origen,
          propiedad: origen === 'prov-oleag' && r() < 0.5 ? 'proveedor' : origen.startsWith('bod') && r() < 0.15 ? 'maquila' : 'propia',
          placas,
          chofer: ch.n,
          capturo: r() < 0.6 ? 'Almacenista turno A' : 'Almacenista turno B',
          guardia,
          creado: iso(new Date(descarga.getTime() + 20 * 60000)),
          estado: 'pendiente',
          revision: null,
        };
        // Patrón 4: una remisión duplicada en noviembre
        if (!dupDone && llegada >= haceDias(33) && origen === 'bod-guasave' && out.length) {
          const prev = [...out].reverse().find((x) => x.procedencia === 'bod-guasave');
          if (prev) { rec.remisiones = [prev.remisiones[0]]; dupDone = true; }
        }
        out.push(rec);
      }
    }
    // Revisiones históricas: todo lo anterior a 9 días ya fue revisado
    const corte = new Date(MP.TODAY.getTime() - 9 * 86400000);
    out.forEach((x) => {
      if (new Date(x.descarga) < corte) x.revision = revisionHistorica(x, r);
      if (x.revision) x.estado = 'revisado';
    });
    return out;
  }

  function revisionHistorica(x, r) {
    const p = MP.prod(x.producto);
    const pct = ((x.recibido - x.enviado) / x.enviado) * 100;
    const fuera = Math.abs(pct) > p.tol;
    const espera = (new Date(x.descarga) - new Date(x.llegada)) / 3600000;
    let causa = 'merma-natural', dictamen = 'aceptada', obs = 'Dentro de tolerancia. Sin observaciones.';
    if (fuera && pct > 0) { causa = 'bascula-planta'; dictamen = 'corregir'; obs = 'Sobrante. Se pidió verificar la báscula de planta y la remisión con origen.'; }
    else if (fuera && x.procedencia === 'prov-pacifico') { causa = 'bascula-origen'; dictamen = 'reclamacion-proveedor'; obs = 'Faltante similar al de otras unidades del mismo proveedor. Se envió reclamación por diferencia de peso.'; }
    else if (fuera && x.chofer === 'Ramiro Félix Ochoa') { causa = r() < 0.5 ? 'sustraccion' : 'derrame'; dictamen = r() < 0.6 ? 'castigo-transportista' : 'investigacion'; obs = causa === 'derrame' ? 'Lona con desgarre en costado izquierdo. Se aplica castigo por faltante.' : 'Faltante fuera de tolerancia. Sellos sin numeración legible. Se abre investigación.'; }
    else if (fuera && espera > 24) { causa = 'merma-natural'; dictamen = 'aceptada'; obs = `Unidad esperó ${Math.round(espera)} h para descargar. Merma atribuible a humedad.`; }
    else if (fuera) { causa = pick2(r, ['derrame', 'merma-natural', 'captura']); dictamen = causa === 'captura' ? 'corregir' : 'castigo-transportista'; obs = 'Faltante fuera de tolerancia. Revisado con el chofer en rampa.'; }
    return { causa, dictamen, observaciones: obs, por: 'Jefe de Seguridad Industrial', fecha: iso(new Date(new Date(x.descarga).getTime() + 26 * 3600000)) };
  }
  const pick2 = (r, a) => a[Math.floor(r() * a.length)];
  const round3 = (v) => Math.round(v * 1000) / 1000;
  function iso(d) { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
  MP.iso = iso;


  // ------------------------------------------------------------------
  // Catálogos que administra el jefe: procedencias, choferes, unidades y guardias
  // ------------------------------------------------------------------
  const LINEAS = ['Fletes del Valle', 'Transportes Évora', 'Autotransportes Humaya', 'Línea propia Nutrikowi'];
  MP.TIPOS_UNIDAD = ['Tolva', 'Torton', 'Pipa', 'Plataforma', 'Caja seca'];
  MP.TURNOS = [{ id: 'A', nombre: 'Turno A (día)' }, { id: 'B', nombre: 'Turno B (noche)' }, { id: 'M', nombre: 'Cubre ambos' }];

  function construirCatalogos(recs) {
    const alta = MP.iso(haceDias(200));
    const base = { activo: true, nuevo: false, alta, por: 'Carga inicial' };
    const hash = (t) => [...t].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const choferes = [...new Set(recs.map((x) => x.chofer))].sort((a, b) => a.localeCompare(b, 'es'))
      .map((n) => ({ ...base, id: 'ch-' + hash(n).toString(36), nombre: n, linea: LINEAS[hash(n) % 3], telefono: '' }));
    const porPlaca = new Map();
    recs.forEach((x) => { if (!porPlaca.has(x.placas)) porPlaca.set(x.placas, []); porPlaca.get(x.placas).push(x); });
    const unidades = [...porPlaca.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([pl, l]) => {
      const liq = l.filter((x) => (MP.prod(x.producto).tipo === 'liquido')).length > l.length / 2;
      const top = l.map((x) => x.chofer).sort().reduce((m, c, i, a) => (a.filter((y) => y === c).length > a.filter((y) => y === m).length ? c : m), l[0].chofer);
      return { ...base, id: 'un-' + pl.replace(/[^A-Z0-9]/gi, ''), nombre: pl, tipo: liq ? 'Pipa' : 'Tolva', linea: LINEAS[hash(top) % 3] };
    });
    const guardias = MP.GUARDIAS.map((n, i) => ({ ...base, id: 'gu-' + hash(n).toString(36), nombre: n, turno: i < 2 ? 'A' : 'B' }));
    const procedencias = BASE_PROC.map((p) => ({ ...base, ...p }));
    return { procedencias, choferes, unidades, guardias };
  }

  // Qué campo de la recepción apunta a cada catálogo
  MP.CAT = {
    procedencias: { campo: 'procedencia', dim: 'procedencia', uno: 'procedencia', una: true, icon: 'warehouse', clave: (v) => String(v || '') },
    choferes: { campo: 'chofer', dim: 'chofer', uno: 'chofer', icon: 'user-round', clave: (v) => MP.norm(v) },
    unidades: { campo: 'placas', dim: 'placas', uno: 'unidad', una: true, icon: 'truck', clave: (v) => MP.normPlaca(v) },
    guardias: { campo: 'guardia', dim: 'guardia', uno: 'guardia', icon: 'user-check', clave: (v) => MP.norm(v) },
  };
  const limpio = (v) => String(v || '').trim().replace(/\s+/g, ' ');

  MP.cat = {
    lista: (tipo) => (MP.store.state.catalogos || {})[tipo] || [],
    porId: (tipo, id) => MP.cat.lista(tipo).find((e) => e.id === id),
    // Busca por lo que escribió el almacén (sin importar acentos, mayúsculas o guiones en placas)
    buscar(tipo, valor) {
      const C = MP.CAT[tipo], k = C.clave(valor);
      if (!k) return null;
      return MP.cat.lista(tipo).find((e) => (tipo === 'procedencias' ? e.id === valor : C.clave(e.nombre) === k)) || null;
    },
    usos(tipo, e) {
      const C = MP.CAT[tipo];
      return MP.store.state.recepciones.filter((x) => (tipo === 'procedencias' ? x.procedencia === e.id : C.clave(x[C.campo]) === C.clave(e.nombre)));
    },
    alta(tipo, datos, quien, nuevo = false) {
      const C = MP.CAT[tipo];
      const nombre = tipo === 'unidades' ? limpio(datos.nombre).toUpperCase() : limpio(datos.nombre);
      if (!nombre) return { error: tipo === 'unidades' ? 'Escribe las placas.' : 'Escribe el nombre.' };
      const ya = MP.cat.lista(tipo).find((e) => C.clave(e.nombre) === C.clave(nombre) || (tipo === 'procedencias' && MP.norm(e.nombre) === MP.norm(nombre)));
      if (ya) return { error: `${ya.nombre} ya está en el catálogo${ya.activo ? '' : ' (dado de baja: puedes reactivarlo)'}.`, item: ya };
      const pre = { procedencias: datos.tipo === 'proveedor' ? 'prov-' : 'bod-', choferes: 'ch-', unidades: 'un-', guardias: 'gu-' }[tipo];
      const id = pre + MP.norm(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) + '-' + Date.now().toString(36).slice(-4);
      const item = { ...datos, id, nombre, activo: true, nuevo, alta: MP.iso(new Date()), por: quien };
      MP.store.state.catalogos[tipo].push(item);
      MP.store.save();
      return { item };
    },
    // Cambiar el nombre corrige también las recepciones que ya lo usan
    editar(tipo, id, datos) {
      const C = MP.CAT[tipo], e = MP.cat.porId(tipo, id);
      if (!e) return { error: 'No se encontró el registro.' };
      const nombre = tipo === 'unidades' ? limpio(datos.nombre).toUpperCase() : limpio(datos.nombre);
      if (!nombre) return { error: tipo === 'unidades' ? 'Escribe las placas.' : 'Escribe el nombre.' };
      const choca = MP.cat.lista(tipo).find((o) => o.id !== id && (C.clave(o.nombre) === C.clave(nombre) || MP.norm(o.nombre) === MP.norm(nombre)));
      if (choca) return { error: `Ya existe ${choca.nombre}. Si es la misma persona o unidad, usa “Es el mismo que…”.` };
      let corregidas = 0;
      if (tipo !== 'procedencias' && nombre !== e.nombre) MP.cat.usos(tipo, e).forEach((x) => { x[C.campo] = nombre; corregidas++; });
      Object.assign(e, datos, { nombre });
      MP.store.save();
      return { item: e, corregidas };
    },
    activar(tipo, id, on) {
      const e = MP.cat.porId(tipo, id);
      e.activo = on; e.nuevo = false;
      if (on) delete e.baja; else e.baja = MP.iso(new Date());
      MP.store.save();
      return e;
    },
    aprobar(tipo, id) { const e = MP.cat.porId(tipo, id); e.nuevo = false; MP.store.save(); return e; },
    // Une un alta duplicada con el registro correcto y corrige su historial
    unir(tipo, idOrigen, idDestino) {
      const C = MP.CAT[tipo], o = MP.cat.porId(tipo, idOrigen), d = MP.cat.porId(tipo, idDestino);
      if (!o || !d || o === d) return { error: 'Elige con quién unirlo.' };
      const usos = MP.cat.usos(tipo, o);
      usos.forEach((x) => { if (tipo === 'procedencias') x.procedencia = d.id; else x[C.campo] = d.nombre; });
      const l = MP.store.state.catalogos[tipo];
      l.splice(l.indexOf(o), 1);
      MP.store.save();
      return { item: d, corregidas: usos.length };
    },
    // Lo que captura el almacén y no existe se da de alta como "nuevo por revisar"
    asegurar(tipo, valor, quien, extra) {
      if (!limpio(valor) || MP.cat.buscar(tipo, valor)) return null;
      return MP.cat.alta(tipo, { nombre: valor, ...(extra || {}) }, quien, true).item;
    },
    nuevos() { return Object.keys(MP.CAT).reduce((n, t) => n + MP.cat.lista(t).filter((e) => e.nuevo).length, 0); },
  };

  // ------------------------------------------------------------------
  // Almacenamiento
  // ------------------------------------------------------------------
  const KEY = 'nutrikowi.materiasPrimas.v1';
  const DIA = () => MP.iso(MP.TODAY).slice(0, 10);
  MP.store = {
    state: null,
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.recepciones) && (s.editado || s.generado === DIA())) { this.state = s; if (!s.catalogos) s.catalogos = construirCatalogos(s.recepciones); if (!s.listas) s.listas = listasBase(); return; } } catch (e) { /* datos dañados: se regeneran */ }
      this.reset();
    },
    reset() {
      const recepciones = generar();
      this.state = { recepciones, catalogos: construirCatalogos(recepciones), listas: listasBase(), ajustes: { ...MP.AJUSTES_BASE }, productos: BASE_PROD.map((p) => ({ id: p.id, tol: p.tol, precio: p.precio })), productosExtra: [], rol: (this.state && this.state.rol) || 'almacenista', generado: DIA(), editado: false };
      this.save(false);
    },
    save(editado = true) { if (editado && this.state) this.state.editado = true; try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* almacenamiento lleno o bloqueado */ } this.applyProductos(); },
    applyProductos() {
      // Insumos dados de alta en planta: se suman al catálogo
      (this.state.productosExtra || []).forEach((x) => { if (!MP.PRODUCTOS.some((p) => p.id === x.id)) MP.PRODUCTOS.push({ ...x }); });
      MP.PRODUCTOS.splice(0, MP.PRODUCTOS.length, ...MP.PRODUCTOS.filter((p) => BASE_PROD.some((b) => b.id === p.id) || (this.state.productosExtra || []).some((x) => x.id === p.id)));
      BASE_PROD.forEach((b) => { const p = MP.PRODUCTOS.find((x) => x.id === b.id); if (p && !(this.state.productos || []).some((c) => c.id === b.id)) { p.tol = b.tol; p.precio = b.precio; } });
      (this.state.productos || []).forEach((c) => { const p = MP.PRODUCTOS.find((x) => x.id === c.id); if (p) { p.tol = c.tol; p.precio = c.precio; } });
      // Las procedencias viven en el catálogo del jefe; MP.PROCEDENCIAS apunta a esos mismos objetos
      if (this.state.catalogos) MP.PROCEDENCIAS.splice(0, MP.PROCEDENCIAS.length, ...this.state.catalogos.procedencias);
      // Causas, dictámenes y propiedad: listas editables por el jefe
      if (this.state.listas) [['causas', MP.CAUSAS], ['dictamenes', MP.DICTAMENES], ['propiedades', MP.PROPIEDADES]].forEach(([k, arr]) => arr.splice(0, arr.length, ...this.state.listas[k]));
    },
    // Alta de un insumo nuevo. Queda pendiente de que el jefe confirme tolerancia y precio.
    agregarInsumo(nombre, tipo, quien) {
      const n = String(nombre || '').trim().replace(/\s+/g, ' ');
      if (!n) return { error: 'Escribe el nombre del insumo.' };
      if (MP.PRODUCTOS.some((p) => MP.norm(p.nombre) === MP.norm(n))) return { error: 'Ese insumo ya existe en la lista.' };
      const t = MP.TIPOS.find((x) => x.id === tipo) || MP.TIPOS[0];
      const id = 'x-' + MP.norm(n).replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '-' + Date.now().toString(36).slice(-4);
      const prod = { id, nombre: n, tol: t.tol, precio: 0, color: t.color, tipo: t.id, nuevo: true, alta: MP.iso(new Date()), por: quien };
      this.state.productosExtra = this.state.productosExtra || [];
      this.state.productosExtra.push(prod);
      this.state.productos.push({ id, tol: t.tol, precio: 0 });
      this.save();
      return { prod: MP.prod(id) };
    },
    // Operaciones de las listas simples (causas, dictámenes, propiedad)
    listaAlta(k, d) {
      const n = String(d.nombre || '').trim().replace(/\s+/g, ' ');
      if (!n) return { error: 'Escribe el nombre.' };
      const l = this.state.listas[k];
      if (l.some((x) => MP.norm(x.nombre) === MP.norm(n))) return { error: `“${n}” ya existe.` };
      const item = { ...d, id: MP.norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) + '-' + Date.now().toString(36).slice(-4), nombre: n, activo: true };
      l.push(item); this.save();
      return { item };
    },
    listaEditar(k, id, d) {
      const l = this.state.listas[k], e = l.find((x) => x.id === id);
      const n = String(d.nombre || '').trim().replace(/\s+/g, ' ');
      if (!n) return { error: 'Escribe el nombre.' };
      if (l.some((x) => x !== e && MP.norm(x.nombre) === MP.norm(n))) return { error: `Ya existe “${n}”.` };
      Object.assign(e, d, { nombre: n }); this.save();
      return { item: e };
    },
    listaActivar(k, id, on) { const e = this.state.listas[k].find((x) => x.id === id); e.activo = on; this.save(); return e; },
    nextId() {
      const max = this.state.recepciones.reduce((m, x) => Math.max(m, +x.id.split('-')[1] || 0), 0);
      return `MP-${max + 1}`;
    },
  };
})();
