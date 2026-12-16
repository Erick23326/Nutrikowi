/* ERP · Flejes y diésel: catálogo de unidades, cargas de combustible, cálculo de rendimiento y alertas.
   Solo lo usa el Jefe de Seguridad Industrial. Todo es ficticio. */
(function () {
  const MP = window.MP;
  const DSL = (MP.DSL = {});
  const D = 864e5;
  const haceDias = (n) => { const d = new Date(MP.TODAY); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

  // ------------------------------------------------------------------
  // Catálogos
  // ------------------------------------------------------------------
  const BASE_TIPOS = [
    { id: 'tracto', nombre: 'Tractocamión', icon: 'truck', medidor: 'km' },
    { id: 'torton', nombre: 'Torton', icon: 'truck', medidor: 'km' },
    { id: 'rabon', nombre: 'Rabón', icon: 'truck', medidor: 'km' },
    { id: 'pickup', nombre: 'Camioneta', icon: 'car-front', medidor: 'km' },
    { id: 'montacargas', nombre: 'Montacargas', icon: 'forklift', medidor: 'h' },
    { id: 'cargador', nombre: 'Cargador frontal', icon: 'tractor', medidor: 'h' },
    { id: 'otro', nombre: 'Otro equipo', icon: 'container', medidor: 'h' },
  ];
  DSL.TIPOS = BASE_TIPOS;
  DSL.ICONOS = ['truck', 'car-front', 'bus', 'forklift', 'tractor', 'container', 'caravan', 'zap', 'cog'];
  DSL.tipo = (id) => DSL.TIPOS.find((t) => t.id === id) || BASE_TIPOS.find((t) => t.id === id) || BASE_TIPOS[BASE_TIPOS.length - 1];

  const BASE_ACT = [
    { id: 'ruta-mp', nombre: 'Ruta de materia prima' },
    { id: 'reparto', nombre: 'Reparto de alimento' },
    { id: 'traslado', nombre: 'Traslado entre bodegas' },
    { id: 'maniobras', nombre: 'Maniobras en planta' },
    { id: 'patio', nombre: 'Manejo de granos en patio' },
    { id: 'servicio', nombre: 'Servicio y supervisión' },
    { id: 'taller', nombre: 'Prueba después de taller' },
  ];
  DSL.ACTIVIDADES = BASE_ACT;
  DSL.act = (id) => DSL.ACTIVIDADES.find((a) => a.id === id) || { id, nombre: id || 'Sin actividad' };

  const BASE_RESP = ['Patricia Ruelas', 'Ignacio Tirado', 'Jefe de Seguridad Industrial'];
  DSL.RESPONSABLES = BASE_RESP;
  DSL.AJUSTES_BASE = { precioLitro: 24.9, alertaRend: 15, graveRend: 30, horasSeguidas: 12 };

  // eff = recorrido / litros (km/L o h/L). Se muestra km/L o L/h.
  const UNIDADES = [
    { id: 'U-01', desc: 'Kenworth T680 2021', tipo: 'tracto', placas: '41-AK-7F', tanque: 760, eff: 2.35, dia: [380, 620], acts: ['ruta-mp', 'ruta-mp', 'traslado'], chofer: 'Rogelio Inzunza', km0: 312400 },
    { id: 'U-02', desc: 'Kenworth T680 2019', tipo: 'tracto', placas: '41-AK-3C', tanque: 760, eff: 2.25, dia: [360, 600], acts: ['ruta-mp', 'traslado'], chofer: 'Mario Cázarez', km0: 488150 },
    { id: 'U-03', desc: 'Freightliner Cascadia 2020', tipo: 'tracto', placas: '52-AL-9B', tanque: 700, eff: 2.4, dia: [380, 640], acts: ['ruta-mp', 'ruta-mp', 'traslado'], chofer: 'Juan Pablo Leyva', km0: 401920 },
    { id: 'U-04', desc: 'International 4400', tipo: 'torton', placas: 'SN-48-211', tanque: 380, eff: 3.4, dia: [170, 310], acts: ['reparto'], chofer: 'Alfredo Sánchez', km0: 205310 },
    { id: 'U-05', desc: 'International 4400', tipo: 'torton', placas: 'SN-48-212', tanque: 380, eff: 3.3, dia: [170, 300], acts: ['reparto', 'reparto', 'traslado'], chofer: 'Enrique Bernal', km0: 233870 },
    { id: 'U-06', desc: 'Hino 500 2022', tipo: 'rabon', placas: 'SN-51-077', tanque: 200, eff: 4.6, dia: [120, 230], acts: ['reparto'], chofer: 'Noé Aispuro', km0: 88140 },
    { id: 'U-07', desc: 'Freightliner M2 106', tipo: 'torton', placas: 'SN-39-540', tanque: 300, eff: 3.5, dia: [160, 290], acts: ['reparto', 'traslado'], chofer: 'Gerardo Ochoa', km0: 276500 },
    { id: 'U-08', desc: 'Nissan NP300', tipo: 'pickup', placas: 'VS-12-904', tanque: 80, eff: 9.5, dia: [50, 140], acts: ['servicio'], chofer: 'Laura Meza', km0: 64120 },
    { id: 'U-09', desc: 'Montacargas Toyota 8FDU30', tipo: 'montacargas', placas: '', tanque: 60, eff: 1 / 2.9, dia: [7, 13], acts: ['maniobras'], chofer: 'Pedro Valdez', km0: 6120 },
    { id: 'U-10', desc: 'Cargador frontal CAT 924K', tipo: 'cargador', placas: '', tanque: 240, eff: 1 / 11.5, dia: [5, 10], acts: ['patio'], chofer: 'Raúl Félix', km0: 9840 },
    { id: 'U-11', desc: 'Kenworth T370 2018', tipo: 'torton', placas: 'SN-33-118', tanque: 340, eff: 3.2, dia: [150, 280], acts: ['reparto', 'traslado'], chofer: 'Óscar Lara', km0: 341200 },
  ];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------
  // Datos de demostración: 150 días de cargas con patrones sembrados
  // ------------------------------------------------------------------
  function generar() {
    const r = rng(77031);
    const between = (a, b) => a + r() * (b - a);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const DIAS = 150;
    const cargas = [];
    const KEVIN = 'Kevin Lizárraga';
    const cambioU07 = haceDias(32).getTime();

    UNIDADES.forEach((u) => {
      const t = DSL.tipo(u.tipo);
      let lect = u.km0, uso = 0; // uso = litros consumidos desde la última carga
      for (let d = DIAS; d >= 0; d--) {
        const dia = haceDias(d);
        if (dia.getDay() === 0 && r() < 0.8) continue; // domingos casi no trabajan
        if (r() < 0.08) continue; // días sin operar
        const avance = between(u.dia[0], u.dia[1]);
        let chofer = u.chofer;
        let eff = u.eff * (1 + (r() - 0.5) * 0.08);
        // U-07: desde hace un mes la maneja Kevin Lizárraga y el rendimiento cae 27 %
        if (u.id === 'U-07' && dia.getTime() >= cambioU07) { chofer = KEVIN; eff = u.eff * 0.73 * (1 + (r() - 0.5) * 0.06); }
        // Kevin también cubre la U-05 algunos días y ahí también rinde menos
        if (u.id === 'U-05' && dia.getTime() >= haceDias(60).getTime() && r() < 0.3) { chofer = KEVIN; eff = u.eff * 0.8; }
        const gasto = avance / eff;
        // Carga antes de salir si el tanque ya no alcanza para el día o bajó de ~40 %
        if (uso > 0 && (uso + gasto > u.tanque * 0.92 || uso >= u.tanque * between(0.5, 0.72))) {
          const h = Math.floor(between(5, 9));
          const fecha = new Date(dia); fecha.setHours(h, Math.floor(r() * 60));
          cargas.push({ unidad: u.id, fecha: MP.iso(fecha), litros: Math.round(uso * (1 + (r() - 0.5) * 0.02)), km: Math.round(lect * 10) / 10, chofer, actividad: pick(u.acts), responsable: r() < 0.55 ? BASE_RESP[0] : BASE_RESP[1], obs: '' });
          uso = 0;
        }
        lect += t.medidor === 'km' ? Math.round(avance) : Math.round(avance * 10) / 10;
        uso += gasto;
      }
    });

    cargas.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    // Flejes: un rollo con folios consecutivos; cada carga rompe los anteriores y coloca nuevos.
    // Los tractocamiones llevan dos tanques: dos flejes por carga.
    let folio = 18240;
    const nf = (uid) => (UNIDADES.find((u) => u.id === uid).tipo === 'tracto' ? 2 : 1);
    const nuevos = (uid) => Array.from({ length: nf(uid) }, () => { folio += r() < 0.06 ? 2 : 1; return 'F-0' + folio; });
    const ultimo = {};
    UNIDADES.forEach((u) => (ultimo[u.id] = nuevos(u.id)));
    cargas.forEach((c, i) => {
      c.id = 'DSL-' + (1001 + i);
      c.flejesAnt = [...ultimo[c.unidad]];
      c.flejes = nuevos(c.unidad);
      ultimo[c.unidad] = c.flejes;
      c.creado = c.fecha;
    });

    const enVentana = (u, a, b) => cargas.filter((c) => c.unidad === u && c.fecha >= MP.iso(haceDias(a)) && c.fecha < MP.iso(haceDias(b)));
    // 1. U-03: el fleje que encontraron no es el que se dejó en la carga anterior
    const c3 = enVentana('U-03', 12, 8)[0];
    if (c3) { c3.flejesAnt[0] = 'F-017' + String(Math.floor(r() * 900) + 100); c3.obs = 'Un fleje se veía con marcas de pinza.'; }
    // 2. U-06: se usó otra vez un fleje que ya estaba en otra unidad
    const c6 = enVentana('U-06', 44, 38)[0];
    if (c6) {
      const otro = cargas.find((c) => c.unidad === 'U-04' && c.fecha < c6.fecha && c.fecha > MP.iso(haceDias(70)));
      if (otro) { const nxt = cargas.find((c) => c.unidad === 'U-06' && c.fecha > c6.fecha); c6.flejes = [otro.flejes[0]]; if (nxt) nxt.flejesAnt = [...c6.flejes]; }
    }
    // 3. U-11: kilometraje capturado con un dígito de menos
    const c11 = enVentana('U-11', 58, 50)[0];
    if (c11) c11.km = Math.round(c11.km / 10);
    // 4. U-04: cargó más de lo que cabe en el tanque
    const c4 = enVentana('U-04', 22, 17)[0];
    if (c4) { c4.litros = 455; c4.obs = 'Llenaron también un bidón para la planta de luz.'; }
    // 5. U-02: dos cargas el mismo día con pocas horas de diferencia
    const c2 = enVentana('U-02', 9, 5)[0];
    if (c2) {
      const i = cargas.indexOf(c2);
      const f2 = new Date(c2.fecha); f2.setHours(f2.getHours() + 4);
      const extra = { ...c2, id: 'DSL-X', fecha: MP.iso(f2), creado: MP.iso(f2), litros: 140, km: c2.km + 38, flejesAnt: [...c2.flejes], flejes: ['F-0' + (++folio), 'F-0' + (++folio)], obs: '' };
      const sig = cargas.find((c, j) => j > i && c.unidad === 'U-02');
      if (sig) sig.flejesAnt = [...extra.flejes];
      cargas.splice(i + 1, 0, extra);
      cargas.forEach((c, k) => (c.id = 'DSL-' + (1001 + k)));
    }
    return cargas;
  }

  function unidadesBase() {
    return UNIDADES.map((u) => ({ id: u.id, desc: u.desc, tipo: u.tipo, placas: u.placas, tanque: u.tanque, chofer: u.chofer, activo: true, alta: MP.iso(haceDias(400)) }));
  }

  // ------------------------------------------------------------------
  // Almacenamiento (aparte del de materias primas)
  // ------------------------------------------------------------------
  const KEY = 'nutrikowi.erp.diesel.v1';
  const DIA = () => MP.iso(MP.TODAY).slice(0, 10);
  DSL.store = {
    state: null, version: 0,
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.cargas) && (s.editado || s.generado === DIA())) { this.state = s; migrar(s); this.version++; this.aplicar(); return; } } catch (e) { /* se regenera */ }
      this.reset();
    },
    reset() {
      this.state = { cargas: generar(), unidades: unidadesBase(), ajustes: { ...DSL.AJUSTES_BASE }, generado: DIA(), editado: false };
      migrar(this.state);
      this.save(false);
    },
    // Las listas editables viven en el estado; DSL.TIPOS, DSL.ACTIVIDADES y DSL.RESPONSABLES apuntan a ellas
    aplicar() {
      const st = this.state;
      DSL.TIPOS = st.tipos; DSL.ACTIVIDADES = st.listas.actividades;
      DSL.RESPONSABLES = st.listas.responsables.filter((x) => x.activo).map((x) => x.nombre);
    },
    save(editado = true) {
      if (editado) this.state.editado = true;
      this.aplicar();
      this.version++;
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* lleno o bloqueado */ }
    },
    nextId() { const m = this.state.cargas.reduce((a, c) => Math.max(a, +c.id.split('-')[1] || 0), 1000); return 'DSL-' + (m + 1); },
  };

  // Datos guardados con versiones anteriores: un solo fleje por carga y listas fijas
  function migrar(st) {
    st.cargas.forEach((c) => {
      if (!Array.isArray(c.flejes)) c.flejes = c.fleje ? [c.fleje] : [];
      if (!Array.isArray(c.flejesAnt)) c.flejesAnt = c.flejeAnt ? [c.flejeAnt] : [];
      delete c.fleje; delete c.flejeAnt;
    });
    if (!st.tipos) st.tipos = BASE_TIPOS.map((t) => ({ ...t, activo: true }));
    st.listas = st.listas || {};
    if (!st.listas.actividades) st.listas.actividades = BASE_ACT.map((a) => ({ ...a, activo: true }));
    if (!st.listas.responsables) st.listas.responsables = [...new Set([...BASE_RESP, ...st.cargas.map((c) => c.responsable)])].filter(Boolean).map((n, i) => ({ id: 'r' + i, nombre: n, activo: true }));
    if (!st.listas.choferes) st.listas.choferes = [...new Set([...st.unidades.map((u) => u.chofer), ...st.cargas.map((c) => c.chofer)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es')).map((n, i) => ({ id: 'c' + i, nombre: n, activo: true }));
    st.ajustes = { ...DSL.AJUSTES_BASE, ...(st.ajustes || {}) };
  }

  // Agrega a una lista lo que se escribió y no existía (choferes, responsables)
  DSL.asegurar = function (lista, nombre) {
    const n = String(nombre || '').trim().replace(/\s+/g, ' ');
    if (!n) return;
    const l = DSL.store.state.listas[lista];
    const e = l.find((x) => MP.norm(x.nombre) === MP.norm(n));
    if (e) { if (!e.activo) e.activo = true; return; }
    l.push({ id: lista[0] + Date.now().toString(36) + l.length, nombre: n, activo: true, alta: MP.iso(new Date()) });
  };

  // Listas editables: actividades, choferes, responsables y tipos de unidad
  DSL.LISTAS = {
    actividades: { t: 'Actividades', uno: 'actividad', icon: 'route', campo: 'actividad', porId: true },
    choferes: { t: 'Choferes y operadores', uno: 'chofer u operador', icon: 'user-round', campo: 'chofer' },
    responsables: { t: 'Responsables de carga', uno: 'responsable', icon: 'user-check', campo: 'responsable' },
    tipos: { t: 'Tipos de unidad', uno: 'tipo de unidad', icon: 'truck', porId: true },
  };
  DSL.lista = (k) => (k === 'tipos' ? DSL.store.state.tipos : DSL.store.state.listas[k]);
  DSL.usos = function (k, e) {
    const st = DSL.store.state;
    if (k === 'tipos') return st.unidades.filter((u) => u.tipo === e.id).length;
    const C = DSL.LISTAS[k];
    return st.cargas.filter((c) => (C.porId ? c[C.campo] === e.id : MP.norm(c[C.campo]) === MP.norm(e.nombre))).length + (k === 'choferes' ? st.unidades.filter((u) => MP.norm(u.chofer) === MP.norm(e.nombre)).length : 0);
  };
  const limpio = (v) => String(v || '').trim().replace(/\s+/g, ' ');
  DSL.listaAlta = function (k, d) {
    const nombre = limpio(d.nombre);
    if (!nombre) return { error: 'Escribe el nombre.' };
    const l = DSL.lista(k);
    const ya = l.find((x) => MP.norm(x.nombre) === MP.norm(nombre));
    if (ya) return { error: `“${ya.nombre}” ya existe${ya.activo === false ? ' (dado de baja: puedes reactivarlo)' : ''}.` };
    const id = MP.norm(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) + '-' + Date.now().toString(36).slice(-4);
    const item = { ...d, id, nombre, activo: true, alta: MP.iso(new Date()) };
    if (k === 'tipos') { item.medidor = d.medidor === 'h' ? 'h' : 'km'; item.icon = d.icon || 'truck'; }
    l.push(item);
    DSL.store.save();
    return { item };
  };
  // Renombrar un chofer o responsable corrige también las cargas que lo usan
  DSL.listaEditar = function (k, id, d) {
    const l = DSL.lista(k), e = l.find((x) => x.id === id);
    const nombre = limpio(d.nombre);
    if (!nombre) return { error: 'Escribe el nombre.' };
    if (l.some((x) => x !== e && MP.norm(x.nombre) === MP.norm(nombre))) return { error: `Ya existe “${nombre}”.` };
    let corregidas = 0;
    const C = DSL.LISTAS[k];
    if (!C.porId && nombre !== e.nombre) {
      DSL.store.state.cargas.forEach((c) => { if (MP.norm(c[C.campo]) === MP.norm(e.nombre)) { c[C.campo] = nombre; corregidas++; } });
      if (k === 'choferes') DSL.store.state.unidades.forEach((u) => { if (MP.norm(u.chofer) === MP.norm(e.nombre)) u.chofer = nombre; });
    }
    Object.assign(e, d, { nombre });
    if (k === 'tipos') e.medidor = d.medidor === 'h' ? 'h' : 'km';
    DSL.store.save();
    return { item: e, corregidas };
  };
  DSL.listaActivar = function (k, id, on) {
    const e = DSL.lista(k).find((x) => x.id === id);
    e.activo = on; if (on) delete e.baja; else e.baja = MP.iso(new Date());
    DSL.store.save();
    return e;
  };

  DSL.flejesTxt = (a) => (a && a.length ? a.join(', ') : '—');
  DSL.partirFlejes = (t) => String(t || '').toUpperCase().split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);

  DSL.unidad = (id) => DSL.store.state.unidades.find((u) => u.id === id) || { id, desc: id, tipo: 'otro', tanque: 0 };
  DSL.medidor = (u) => DSL.tipo((typeof u === 'string' ? DSL.unidad(u) : u).tipo).medidor;
  DSL.normFleje = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]*)0+/, '$1');

  DSL.altaUnidad = function (d) {
    const id = String(d.id || '').trim().toUpperCase();
    if (!id) return { error: 'Escribe el número económico (por ejemplo U-12).' };
    if (DSL.store.state.unidades.some((u) => u.id === id)) return { error: `Ya existe la unidad ${id}.` };
    if (!String(d.desc || '').trim()) return { error: 'Escribe marca y modelo.' };
    const u = { id, desc: String(d.desc).trim(), tipo: d.tipo || 'torton', placas: String(d.placas || '').trim().toUpperCase(), tanque: Math.max(0, +d.tanque || 0), chofer: String(d.chofer || '').trim(), activo: true, alta: MP.iso(new Date()), nueva: true };
    DSL.store.state.unidades.push(u);
    DSL.store.save();
    return { unidad: u };
  };

  // ------------------------------------------------------------------
  // Análisis: recorrido, rendimiento y alertas de cada carga
  // ------------------------------------------------------------------
  let cache = { v: -1, map: null };
  const mediana = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  DSL.analisis = function () {
    if (cache.v === DSL.store.version && cache.map) return cache.map;
    const st = DSL.store.state, aj = st.ajustes;
    const map = new Map();
    const porFleje = new Map();
    st.cargas.forEach((c) => (c.flejes || []).forEach((fl) => { const k = DSL.normFleje(fl); if (!k) return; if (!porFleje.has(k)) porFleje.set(k, []); porFleje.get(k).push(c); }));
    const porUnidad = new Map();
    st.cargas.forEach((c) => { if (!porUnidad.has(c.unidad)) porUnidad.set(c.unidad, []); porUnidad.get(c.unidad).push(c); });

    porUnidad.forEach((lista, uid) => {
      lista.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.km - b.km));
      const u = DSL.unidad(uid), med = DSL.medidor(u);
      let base = null; // última carga con lectura confiable
      let prev = null;
      const effs = [];
      lista.forEach((c) => {
        const a = { c, u, med, prev, recorrido: null, eff: null, ref: null, desv: null, exceso: 0, alertas: [] };
        const add = (nivel, codigo, titulo, detalle) => a.alertas.push({ nivel, codigo, titulo, detalle });
        // Flejes: los encontrados deben ser exactamente los que dejó la carga anterior
        const N = (l) => (l || []).map(DSL.normFleje).filter(Boolean);
        const enc = N(c.flejesAnt), nue = N(c.flejes);
        if (prev) {
          const dej = N(prev.flejes);
          const extra = (c.flejesAnt || []).filter((x) => !dej.includes(DSL.normFleje(x)));
          const falta = (prev.flejes || []).filter((x) => !enc.includes(DSL.normFleje(x)));
          if (extra.length || falta.length) add(3, 'fleje', dej.length > 1 ? 'Los flejes anteriores no coinciden' : 'El fleje anterior no coincide', `La carga anterior (${prev.id}, ${MP.f.dateS(prev.fecha)}) dejó ${DSL.flejesTxt(prev.flejes)}.${falta.length ? ` No se encontró: ${falta.join(', ')}.` : ''}${extra.length ? ` Se encontró uno que no estaba registrado: ${extra.join(', ')}.` : ''} El tanque se abrió sin registro.`);
        }
        const igual = nue.filter((x) => enc.includes(x));
        if (igual.length) add(2, 'fleje-igual', 'Un fleje nuevo es igual a uno anterior', 'Cada carga debe romper los flejes y colocar nuevos con otro número.');
        (c.flejes || []).forEach((fl) => {
          const dup = (porFleje.get(DSL.normFleje(fl)) || []).filter((o) => o !== c);
          if (dup.length) add(3, 'fleje-dup', `El fleje ${fl} ya se había usado`, `También aparece en ${dup.map((o) => `${o.id} (${o.unidad}, ${MP.f.dateS(o.fecha)})`).join(', ')}. Un fleje es de un solo uso.`);
        });
        if (nue.length !== new Set(nue).size) add(2, 'fleje-igual', 'Un fleje nuevo está repetido en la misma carga', 'Revisa los números capturados.');
        // Capacidad
        if (u.tanque && c.litros > u.tanque * 1.03) add(3, 'tanque', `Cargó más de lo que cabe: ${MP.f.n(c.litros)} L`, `El tanque de la ${u.id} es de ${MP.f.n(u.tanque)} L. Revisar si se llenaron bidones u otro equipo.`);
        // Recorrido y rendimiento
        let valida = true;
        if (base) {
          const rec = c.km - base.km;
          const maxRec = u.tanque ? (u.tanque * (mediana(effs.slice(-12)) || 0) * 1.8) : Infinity;
          if (rec <= 0) { valida = false; add(3, 'lectura', `${med === 'km' ? 'El kilometraje' : 'El horómetro'} retrocede`, `Marca ${MP.f.n(c.km)} y la carga anterior marcó ${MP.f.n(base.km)}. Corregir la lectura: así no se puede calcular el rendimiento.`); }
          else if (effs.length >= 3 && rec > maxRec) { valida = false; add(2, 'lectura', `Recorrido imposible con un tanque: ${MP.f.n(rec)} ${med}`, 'La lectura anterior o esta están mal capturadas. No se usa para el rendimiento.'); }
          else {
            a.recorrido = rec;
            a.eff = rec / c.litros;
            a.ref = effs.length >= 4 ? mediana(effs.slice(-12)) : null;
            if (a.ref) {
              a.desv = (a.eff - a.ref) / a.ref * 100;
              a.exceso = Math.max(0, c.litros - rec / a.ref);
              if (a.desv <= -aj.graveRend) add(3, 'rend', `Rendimiento ${MP.f.n(-a.desv)} % abajo de lo normal`, `Con ${MP.f.n(rec)} ${med} recorridos debió cargar unos ${MP.f.n(rec / a.ref)} L y cargó ${MP.f.n(c.litros)} L: ${MP.f.n(a.exceso)} L de más (${MP.f.money(a.exceso * aj.precioLitro)}).`);
              else if (a.desv <= -aj.alertaRend) add(2, 'rend', `Rendimiento ${MP.f.n(-a.desv)} % abajo de lo normal`, `${MP.f.n(a.exceso)} L más de lo esperado para ${MP.f.n(rec)} ${med} (${MP.f.money(a.exceso * aj.precioLitro)}).`);
            }
          }
          const horas = (new Date(c.fecha) - new Date(prev.fecha)) / 36e5;
          if (horas >= 0 && horas < aj.horasSeguidas) add(1, 'seguidas', `Segunda carga en ${MP.f.horas(horas)}`, `La ${u.id} ya había cargado ${MP.f.n(prev.litros)} L ese mismo turno. Confirmar el motivo.`);
        }
        if (prev && c.chofer && u.chofer && MP.norm(c.chofer) !== MP.norm(u.chofer) && a.desv != null && a.desv <= -aj.alertaRend) add(1, 'chofer', `No la manejaba su chofer asignado`, `Chofer asignado: ${u.chofer}. En esta carga: ${c.chofer}.`);
        if (valida) { base = c; if (a.eff && !(a.desv != null && a.desv <= -aj.alertaRend)) effs.push(a.eff); }
        a.valida = valida;
        a.nivel = a.alertas.reduce((m, x) => Math.max(m, x.nivel), 0);
        map.set(c.id, a);
        prev = c;
      });
    });
    cache = { v: DSL.store.version, map };
    return map;
  };
  DSL.a = (c) => DSL.analisis().get(c.id);

  // Para la vista previa de una carga que todavía no se guarda
  DSL.simular = function (borrador, editId) {
    const st = DSL.store.state;
    const tmp = { ...borrador, id: '__sim' };
    const i = editId ? st.cargas.findIndex((c) => c.id === editId) : -1;
    const orig = i >= 0 ? st.cargas[i] : null;
    if (orig) st.cargas[i] = tmp; else st.cargas.push(tmp);
    DSL.store.version++;
    const a = DSL.analisis().get('__sim');
    if (orig) st.cargas[i] = orig; else st.cargas.pop();
    DSL.store.version++;
    return a;
  };

  // Rendimiento en el formato de cada equipo
  DSL.rend = (eff, med) => (eff == null || !isFinite(eff) || eff <= 0 ? '—' : med === 'km' ? `${MP.f.n2(eff)} km/L` : `${MP.f.n1(1 / eff)} L/h`);
  DSL.rendCorto = (eff, med) => (eff == null || !isFinite(eff) || eff <= 0 ? '—' : med === 'km' ? MP.f.n2(eff) : MP.f.n1(1 / eff));
  DSL.rendUnidad = (med) => (med === 'km' ? 'km/L' : 'L/h');

  // Resumen de un grupo de cargas
  DSL.resumen = function (lista) {
    const aj = DSL.store.state.ajustes;
    const s = { n: lista.length, litros: 0, costo: 0, recorrido: 0, litrosVal: 0, exceso: 0, alertas: 0, graves: 0, flejes: 0, ultima: null, desvs: [] };
    lista.forEach((c) => {
      const a = DSL.a(c);
      s.litros += c.litros;
      if (a && a.recorrido != null) { s.recorrido += a.recorrido; s.litrosVal += c.litros; }
      if (a) { s.exceso += a.exceso; if (a.nivel >= 2) s.alertas++; if (a.nivel >= 3) s.graves++; if (a.alertas.some((x) => x.codigo.startsWith('fleje'))) s.flejes++; if (a.desv != null) s.desvs.push(a.desv); }
      if (!s.ultima || c.fecha > s.ultima) s.ultima = c.fecha;
    });
    s.costo = s.litros * aj.precioLitro;
    s.costoExceso = s.exceso * aj.precioLitro;
    s.eff = s.litrosVal ? s.recorrido / s.litrosVal : null;
    s.desv = s.desvs.length ? s.desvs.reduce((x, y) => x + y, 0) / s.desvs.length : null;
    return s;
  };

  // Rendimiento normal de la unidad: mediana de sus cargas válidas sin alerta grave
  DSL.normal = function (uid, hasta) {
    const effs = DSL.store.state.cargas.filter((c) => c.unidad === uid && (!hasta || c.fecha < hasta)).map(DSL.a).filter((a) => a && a.eff && !(a.desv != null && a.desv <= -DSL.store.state.ajustes.alertaRend)).map((a) => a.eff);
    return effs.length >= 4 ? mediana(effs) : null;
  };

  // Periodos: semana (lunes a domingo) o mes calendario, con desplazamiento hacia atrás
  DSL.periodo = function (modo, offset) {
    const hoy = new Date(MP.TODAY); hoy.setHours(0, 0, 0, 0);
    let ini, fin;
    if (modo === 'semana') {
      ini = new Date(hoy); ini.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7) - 7 * offset);
      fin = new Date(ini); fin.setDate(ini.getDate() + 7);
    } else {
      ini = new Date(hoy.getFullYear(), hoy.getMonth() - offset, 1);
      fin = new Date(hoy.getFullYear(), hoy.getMonth() - offset + 1, 1);
    }
    const ult = new Date(fin.getTime() - D);
    const etiqueta = modo === 'semana'
      ? `Semana del ${ini.getDate()} ${MP.MES[ini.getMonth()]} al ${ult.getDate()} ${MP.MES[ult.getMonth()]} ${ult.getFullYear()}`
      : `${['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'][ini.getMonth()]} ${ini.getFullYear()}`;
    const corto = modo === 'semana' ? `${ini.getDate()} ${MP.MES[ini.getMonth()]}` : `${MP.MES[ini.getMonth()]} ${String(ini.getFullYear()).slice(2)}`;
    return { ini: MP.iso(ini), fin: MP.iso(fin), etiqueta, corto, enCurso: offset === 0 };
  };
  DSL.enPeriodo = (p) => DSL.store.state.cargas.filter((c) => c.fecha >= p.ini && c.fecha < p.fin);

  // Hallazgos de un periodo, en palabras
  DSL.hallazgos = function (lista) {
    const out = [], aj = DSL.store.state.ajustes;
    const porU = new Map(); lista.forEach((c) => { if (!porU.has(c.unidad)) porU.set(c.unidad, []); porU.get(c.unidad).push(c); });
    const fl = lista.filter((c) => DSL.a(c).alertas.some((x) => x.codigo === 'fleje' || x.codigo === 'fleje-dup'));
    if (fl.length) out.push({ nivel: 3, icon: 'tag', titulo: `${fl.length} carga${fl.length > 1 ? 's' : ''} con fleje que no cuadra`, texto: `${fl.map((c) => `${c.unidad} (${MP.f.dateS(c.fecha)})`).join(', ')}. Un fleje distinto o repetido significa que el tanque se abrió sin registro.`, ref: fl[0].unidad });
    porU.forEach((l, uid) => {
      const s = DSL.resumen(l), u = DSL.unidad(uid), med = DSL.medidor(u);
      const normal = DSL.normal(uid, l.reduce((m, c) => (c.fecha < m ? c.fecha : m), l[0].fecha));
      if (s.eff && normal) {
        const d = (s.eff - normal) / normal * 100;
        if (d <= -aj.alertaRend) out.push({ nivel: d <= -aj.graveRend ? 3 : 2, icon: 'gauge', valor: -d, titulo: `${uid} rinde ${MP.f.n(-d)} % menos que su normal`, texto: `${u.desc}: ${DSL.rend(s.eff, med)} contra ${DSL.rend(normal, med)} de costumbre. Son unos ${MP.f.n(s.exceso)} L de más (${MP.f.money(s.exceso * aj.precioLitro)}).`, ref: uid });
      }
    });
    // Chofer que baja el rendimiento en varias unidades
    const porCh = new Map(); lista.forEach((c) => { const a = DSL.a(c); if (a.desv == null || !c.chofer || a.alertas.some((x) => x.codigo === 'seguidas' || x.codigo === 'tanque')) return; const k = c.chofer; if (!porCh.has(k)) porCh.set(k, { d: [], u: new Set() }); porCh.get(k).d.push(a.desv); porCh.get(k).u.add(c.unidad); });
    porCh.forEach((v, ch) => {
      const m = mediana(v.d);
      if (v.d.length >= 3 && m <= -aj.alertaRend) out.push({ nivel: 2, icon: 'user-round', valor: -m, titulo: `Con ${ch} el diésel rinde ${MP.f.n(-m)} % menos`, texto: `En ${v.d.length} cargas${v.u.size > 1 ? ` y ${v.u.size} unidades distintas (${[...v.u].join(', ')})` : ` de la ${[...v.u][0]}`}. Cuando se repite en varias unidades apunta a la persona, no al equipo.`, refChofer: ch });
    });
    const tq = lista.filter((c) => DSL.a(c).alertas.some((x) => x.codigo === 'tanque'));
    if (tq.length) out.push({ nivel: 3, icon: 'fuel', titulo: `${tq.length} carga${tq.length > 1 ? 's' : ''} mayor${tq.length > 1 ? 'es' : ''} que el tanque`, texto: tq.map((c) => `${c.unidad}: ${MP.f.n(c.litros)} L en tanque de ${MP.f.n(DSL.unidad(c.unidad).tanque)} L`).join('; ') + '.', ref: tq[0].unidad });
    const lec = lista.filter((c) => DSL.a(c).alertas.some((x) => x.codigo === 'lectura'));
    if (lec.length) out.push({ nivel: 2, icon: 'gauge', titulo: `${lec.length} lectura${lec.length > 1 ? 's' : ''} de kilometraje u horómetro mal capturada${lec.length > 1 ? 's' : ''}`, texto: `${lec.map((c) => `${c.unidad} ${MP.f.dateS(c.fecha)}`).join(', ')}. Sin lectura correcta no se puede medir el rendimiento.`, ref: lec[0].unidad });
    const sg = lista.filter((c) => DSL.a(c).alertas.some((x) => x.codigo === 'seguidas'));
    if (sg.length) out.push({ nivel: 1, icon: 'clock', titulo: `${sg.length} carga${sg.length > 1 ? 's' : ''} repetida${sg.length > 1 ? 's' : ''} en el mismo turno`, texto: sg.map((c) => `${c.unidad} ${MP.f.dt(c.fecha)}`).join(', ') + '.', ref: sg[0].unidad });
    return out.sort((a, b) => b.nivel - a.nivel || (b.valor || 0) - (a.valor || 0));
  };
})();
