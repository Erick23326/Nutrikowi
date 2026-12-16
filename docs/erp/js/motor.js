/* Motor de cálculo: diferencia, castigo, anomalías, agregados y hallazgos. */
(function () {
  const MP = window.MP;
  const H = 3600000, D = 86400000;

  // ------------------------------------------------------------------
  // Formato
  // ------------------------------------------------------------------
  const nf = new Intl.NumberFormat('es-MX');
  const nf1 = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf3 = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const sign = (v, s) => (v > 0 ? '+' : v < 0 ? '−' : '') + s;
  MP.f = {
    n: (v) => nf.format(Math.round(v)),
    n1: (v) => nf1.format(v),
    n2: (v) => nf2.format(v),
    t: (v) => nf3.format(v) + ' t',
    t2: (v) => nf2.format(v) + ' t',
    kg: (v) => sign(v, nf.format(Math.abs(Math.round(v)))) + ' kg',
    kgAbs: (v) => nf.format(Math.abs(Math.round(v))) + ' kg',
    pct: (v, d = 2) => sign(v, (d === 1 ? nf1 : nf2).format(Math.abs(v))) + ' %',
    pctAbs: (v, d = 0) => (d ? nf1.format(v) : nf.format(Math.round(v))) + ' %',
    money: (v) => '$' + nf.format(Math.round(v)),
    moneyK: (v) => { const a = Math.abs(v); if (a >= 1e6) return '$' + nf2.format(v / 1e6) + ' M'; if (a >= 1e4) return '$' + nf1.format(v / 1e3) + ' mil'; return '$' + nf.format(Math.round(v)); },
    date: (s) => { const d = new Date(s); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; },
    dateS: (s) => { const d = new Date(s); return `${d.getDate()} ${MES[d.getMonth()]}`; },
    dt: (s) => { const d = new Date(s); return `${d.getDate()} ${MES[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; },
    horas: (h) => (h < 1 ? `${Math.round(h * 60)} min` : h < 48 ? `${nf1.format(h)} h` : `${nf1.format(h / 24)} días`),
  };
  MP.MES = MES;
  MP.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MP.norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  MP.normPlaca = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  // ------------------------------------------------------------------
  // Cálculo de una recepción
  // ------------------------------------------------------------------
  MP.calc = function (x) {
    const p = MP.prod(x.producto);
    const env = +x.enviado || 0, rec = +x.recibido || 0;
    const dif = rec - env; // t (negativo = faltante)
    const pct = env > 0 ? (dif / env) * 100 : 0;
    const tolT = (env * p.tol) / 100;
    const faltante = Math.max(0, -dif);
    const sobrante = Math.max(0, dif);
    const castigoT = Math.max(0, faltante - tolT);
    const espera = x.llegada && x.descarga ? (new Date(x.descarga) - new Date(x.llegada)) / H : null;
    let estadoTol = 'ok';
    if (env > 0 && rec > 0) {
      if (pct < -p.tol) estadoTol = pct < -2 * p.tol ? 'grave' : 'fuera';
      else if (pct > p.tol) estadoTol = 'sobrante';
    }
    return {
      prod: p, env, rec, dif, pct, tolT, faltante, sobrante, castigoT,
      castigo$: castigoT * p.precio,
      perdida$: faltante * p.precio,
      espera, estadoTol, fuera: estadoTol !== 'ok',
    };
  };

  MP.TOL_LABEL = {
    ok: { t: 'Dentro de tolerancia', tono: 'ok', icon: 'circle-check' },
    fuera: { t: 'Faltante fuera de tolerancia', tono: 'warn', icon: 'triangle-alert' },
    grave: { t: 'Faltante grave', tono: 'danger', icon: 'octagon-alert' },
    sobrante: { t: 'Sobrante fuera de tolerancia', tono: 'info', icon: 'scale' },
  };

  // ------------------------------------------------------------------
  // Anomalías de una recepción, considerando el historial
  // ------------------------------------------------------------------
  MP.detectar = function (x, todas) {
    const aj = MP.store.state.ajustes;
    const c = MP.calc(x);
    const out = [];
    const add = (nivel, codigo, titulo, detalle, ref) => out.push({ nivel, codigo, titulo, detalle, ref });
    const otras = todas.filter((o) => o.id !== x.id);
    const t0 = new Date(x.descarga || x.llegada || MP.TODAY).getTime();

    if (c.env > 0 && c.rec > 0) {
      if (c.estadoTol === 'grave' || c.estadoTol === 'fuera') {
        add(c.estadoTol === 'grave' ? 3 : 2, 'tolerancia', `Faltante de ${MP.f.kgAbs(c.faltante * 1000)} (${MP.f.pct(c.pct)})`,
          `La tolerancia para ${c.prod.nombre.toLowerCase()} es ${MP.f.n2(c.prod.tol)} % (${MP.f.kgAbs(c.tolT * 1000)}). Castigo: ${MP.f.kgAbs(c.castigoT * 1000)}, ${c.prod.precio ? MP.f.money(c.castigo$) : 'monto pendiente: el insumo no tiene precio'}.`);
      } else if (c.estadoTol === 'sobrante') {
        add(2, 'sobrante', `Llegó más de lo enviado: ${MP.f.kg(c.dif * 1000)}`, 'Un sobrante no es ganancia: suele indicar báscula descalibrada o una remisión mal capturada. Verificar ambas.');
      }
      if (c.env > aj.capacidadMax || c.env < aj.capacidadMin) add(1, 'capacidad', `Peso enviado poco común (${MP.f.t2(c.env)})`, `Fuera del rango habitual de ${aj.capacidadMin}–${aj.capacidadMax} t por unidad. Confirmar la remisión.`);
    }

    if (c.espera != null) {
      if (c.espera < 0) add(3, 'fechas', 'La descarga es anterior a la llegada', 'Corregir las fechas: así no se puede calcular el tiempo de espera.');
      else if (c.espera > aj.esperaHoras) add(1, 'espera', `Esperó ${MP.f.horas(c.espera)} para descargar`, 'Las esperas largas aumentan la merma por humedad y la exposición de la carga.');
    }

    if (x.producto && c.prod.nuevo && !c.prod.precio) add(1, 'insumo', `Insumo nuevo sin precio: ${c.prod.nombre}`, 'Lo dio de alta el almacén. Confirma su tolerancia y precio en Catálogos › Insumos para poder valorizar el castigo.');

    // Contra los catálogos: dados de baja o capturados por primera vez
    if (MP.cat && MP.store.state.catalogos) {
      [['choferes', 'chofer', 'El chofer'], ['unidades', 'placas', 'La unidad'], ['guardias', 'guardia', 'El guardia'], ['procedencias', 'procedencia', 'La procedencia']].forEach(([tipo, campo, art]) => {
        if (!x[campo]) return;
        const e = MP.cat.buscar(tipo, x[campo]);
        if (!e) return;
        const cuando = x.llegada || x.creado || '';
        if (!e.activo && e.baja && cuando >= e.baja.slice(0, 10)) add(2, 'baja', `${art} ${e.nombre} está dado de baja`, `Se dio de baja el ${MP.f.date(e.baja)} en Catálogos y aun así se registró esta recepción. Confirmar quién hizo el viaje o el pesaje.`, { tipo: MP.CAT[tipo].dim, id: x[campo] });
        else if (e.nuevo) add(1, 'catalogo', `${art} ${e.nombre} no estaba en el catálogo`, `Lo dio de alta ${e.por || 'el almacén'} al capturar. Revísalo en Catálogos: apruébalo o únelo con el registro correcto si es un error de escritura.`, { tipo: 'catalogo', id: tipo });
      });
    }

    // Remisión duplicada
    (x.remisiones || []).forEach((rem) => {
      const k = MP.normPlaca(rem);
      if (!k) return;
      const dup = otras.find((o) => (o.remisiones || []).some((r) => MP.normPlaca(r) === k));
      if (dup) add(3, 'remision', `Remisión ${rem} ya registrada`, `Aparece también en ${dup.id} (${MP.f.date(dup.llegada)}, ${dup.chofer}). Una remisión no debe usarse dos veces.`, { tipo: 'recepcion', id: dup.id });
    });

    // Reincidencia del chofer
    if (x.chofer) {
      const kc = MP.norm(x.chofer);
      const ventana = otras.filter((o) => MP.norm(o.chofer) === kc && t0 - new Date(o.descarga).getTime() <= aj.reincidenciaDias * D && new Date(o.descarga).getTime() <= t0);
      const fuera = ventana.filter((o) => { const k = MP.calc(o); return k.estadoTol === 'fuera' || k.estadoTol === 'grave'; });
      if (fuera.length >= aj.reincidenciaEventos) {
        const kg = fuera.reduce((s, o) => s + MP.calc(o).faltante, 0) * 1000;
        add(3, 'reincidencia', `Chofer reincidente: ${fuera.length} faltantes en ${aj.reincidenciaDias} días`, `${x.chofer} tiene ${fuera.length} de ${ventana.length} viajes fuera de tolerancia (${MP.f.kgAbs(kg)} en total).`, { tipo: 'chofer', id: x.chofer });
      } else if (fuera.length > 0 && c.fuera && c.dif < 0) {
        add(1, 'antecedente', `Antecedente: ${fuera.length} faltante${fuera.length > 1 ? 's' : ''} previo${fuera.length > 1 ? 's' : ''} del chofer`, `En los últimos ${aj.reincidenciaDias} días.`, { tipo: 'chofer', id: x.chofer });
      }
    }

    // Placas con varios choferes
    if (x.placas) {
      const kp = MP.normPlaca(x.placas);
      const choferes = new Set(otras.filter((o) => MP.normPlaca(o.placas) === kp && Math.abs(t0 - new Date(o.descarga).getTime()) <= 30 * D).map((o) => MP.norm(o.chofer)));
      choferes.delete(MP.norm(x.chofer));
      if (choferes.size >= 1) add(1, 'placas', `La unidad ${x.placas} la manejan ${choferes.size + 1} choferes`, 'Normal si la línea rota choferes; útil para separar si el faltante es de la unidad o de la persona.', { tipo: 'placas', id: x.placas });
    }

    // Patrón de la procedencia (todas las unidades)
    if (x.procedencia) {
      const ult = otras.filter((o) => o.procedencia === x.procedencia && t0 - new Date(o.descarga).getTime() <= 30 * D && new Date(o.descarga).getTime() <= t0);
      if (ult.length >= 5) {
        const env = ult.reduce((s, o) => s + o.enviado, 0), dif = ult.reduce((s, o) => s + (o.recibido - o.enviado), 0);
        const merma = (dif / env) * 100;
        const chofs = new Set(ult.filter((o) => MP.calc(o).fuera).map((o) => MP.norm(o.chofer)));
        if (merma < -MP.prod(x.producto).tol && chofs.size >= 3) add(2, 'origen', `Faltante sistemático desde ${MP.proc(x.procedencia).nombre}`, `Merma de ${MP.f.pct(merma)} en ${ult.length} recepciones de 30 días con ${chofs.size} choferes distintos: apunta a la báscula de origen, no al chofer.`, { tipo: 'procedencia', id: x.procedencia });
      }
    }
    return out.sort((a, b) => b.nivel - a.nivel);
  };

  MP.nivelMax = (hall) => hall.reduce((m, h) => Math.max(m, h.nivel), 0);
  MP.NIVEL = { 0: { t: 'Sin hallazgos', tono: 'ok' }, 1: { t: 'Atención', tono: 'info' }, 2: { t: 'Revisar', tono: 'warn' }, 3: { t: 'Crítico', tono: 'danger' } };

  MP.sugerirObs = function (x, hall) {
    const c = MP.calc(x);
    if (!hall.length) return `Recepción dentro de tolerancia (${MP.f.pct(c.pct)}). Sin anomalías.`;
    return hall.map((h) => `• ${h.titulo}. ${h.detalle}`).join('\n');
  };
  MP.sugerirCausa = function (hall, x) {
    const cods = hall.map((h) => h.codigo);
    if (cods.includes('remision') || cods.includes('fechas')) return 'captura';
    if (cods.includes('sobrante')) return 'bascula-planta';
    if (cods.includes('origen')) return 'bascula-origen';
    if (cods.includes('reincidencia')) return 'sustraccion';
    if (cods.includes('espera') && MP.calc(x).fuera) return 'merma-natural';
    if (cods.includes('tolerancia')) return 'derrame';
    return 'merma-natural';
  };
  MP.sugerirDictamen = function (hall) {
    const cods = hall.map((h) => h.codigo);
    if (cods.includes('remision') || cods.includes('fechas') || cods.includes('sobrante')) return 'corregir';
    if (cods.includes('origen')) return 'reclamacion-proveedor';
    if (cods.includes('reincidencia')) return 'investigacion';
    if (cods.includes('tolerancia')) return 'castigo-transportista';
    return 'aceptada';
  };

  // ------------------------------------------------------------------
  // Agregados
  // ------------------------------------------------------------------
  MP.DIMS = {
    chofer: { t: 'Chofer', plural: 'Choferes', key: (x) => x.chofer, label: (k) => k, icon: 'user-round' },
    placas: { t: 'Placas', plural: 'Unidades', key: (x) => x.placas, label: (k) => k, icon: 'truck' },
    procedencia: { t: 'Procedencia', plural: 'Procedencias', key: (x) => x.procedencia, label: (k) => MP.proc(k).nombre, icon: 'warehouse' },
    producto: { t: 'Producto', plural: 'Productos', key: (x) => x.producto, label: (k) => MP.prod(k).nombre, icon: 'wheat' },
    guardia: { t: 'Guardia que pesó', plural: 'Guardias', key: (x) => x.guardia || 'Sin registrar', label: (k) => k, icon: 'user-check' },
    propiedad: { t: 'Propiedad', plural: 'Propiedad', key: (x) => x.propiedad, label: (k) => MP.prop(k).nombre, icon: 'badge-check' },
  };

  MP.resumen = function (lista) {
    const s = { n: 0, env: 0, rec: 0, dif: 0, faltante: 0, sobrante: 0, castigoT: 0, castigo$: 0, perdida$: 0, fuera: 0, graves: 0, sobrantes: 0, ultima: null, lista: [] };
    lista.forEach((x) => {
      const c = MP.calc(x);
      s.n++; s.env += c.env; s.rec += c.rec; s.dif += c.dif; s.faltante += c.faltante; s.sobrante += c.sobrante;
      s.castigoT += c.castigoT; s.castigo$ += c.castigo$; s.perdida$ += c.perdida$;
      if (c.estadoTol === 'fuera' || c.estadoTol === 'grave') s.fuera++;
      if (c.estadoTol === 'grave') s.graves++;
      if (c.estadoTol === 'sobrante') s.sobrantes++;
      if (!s.ultima || x.descarga > s.ultima) s.ultima = x.descarga;
      s.lista.push(x);
    });
    s.merma = s.env ? (s.dif / s.env) * 100 : 0;
    s.pctFuera = s.n ? (s.fuera / s.n) * 100 : 0;
    return s;
  };

  MP.agrupar = function (lista, dim) {
    const D_ = MP.DIMS[dim];
    const m = new Map();
    lista.forEach((x) => { const k = D_.key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return [...m.entries()].map(([k, l]) => ({ key: k, label: D_.label(k), ...MP.resumen(l) }));
  };

  // Reincidente: al menos N faltantes fuera de tolerancia y 40 % o más de sus viajes
  MP.esReincidente = (g) => g.fuera >= MP.store.state.ajustes.reincidenciaEventos && g.pctFuera >= 40;

  MP.semanas = function (lista) {
    const m = new Map();
    lista.forEach((x) => {
      const d = new Date(x.descarga); const lunes = new Date(d); lunes.setHours(0, 0, 0, 0); lunes.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const k = MP.iso(lunes).slice(0, 10);
      if (!m.has(k)) m.set(k, []); m.get(k).push(x);
    });
    return [...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, l]) => ({ semana: k, ...MP.resumen(l) }));
  };

  // ------------------------------------------------------------------
  // Hallazgos automáticos para los reportes (texto explicado)
  // ------------------------------------------------------------------
  MP.hallazgos = function (lista) {
    const out = [];
    const total = MP.resumen(lista);
    if (!lista.length) return out;
    const f = MP.f;

    // 1. Choferes reincidentes, comparados con el resto de choferes en sus mismas rutas
    MP.agrupar(lista, 'chofer').filter(MP.esReincidente).forEach((g) => {
      const porOrigen = MP.agrupar(g.lista, 'procedencia').sort((a, b) => b.faltante - a.faltante)[0];
      const resto = lista.filter((x) => x.procedencia === porOrigen.key && x.chofer !== g.key);
      const rs = MP.resumen(resto);
      const veces = rs.merma < 0 ? porOrigen.merma / rs.merma : null;
      // Si en su ruta principal todos pierden parecido, el faltante lo explica el origen, no el chofer
      if (rs.n >= 4 && rs.merma < -0.2 && veces !== null && veces < 1.5) {
        out.push({
          nivel: 1, tipo: 'chofer', id: g.key, icon: 'user-round',
          titulo: `${g.key}: sus faltantes los explica el origen`,
          texto: `${g.fuera} de ${g.n} viajes fuera de tolerancia, casi todos desde ${porOrigen.label}. Ahí el resto de los choferes pierde lo mismo (${f.pct(rs.merma)} contra su ${f.pct(porOrigen.merma)}), así que la causa probable está en el origen. No conviene castigarlo hasta aclararlo.`,
          valor: 0,
        });
        return;
      }
      out.push({
        nivel: 3, tipo: 'chofer', id: g.key, icon: 'user-round-x',
        titulo: `${g.key} pierde carga de forma repetida`,
        texto: `${g.fuera} de ${g.n} viajes fuera de tolerancia (${f.pctAbs(g.pctFuera)}). Faltante acumulado ${f.t2(g.faltante)}, ${f.money(g.perdida$)}. ` +
          (rs.n >= 4 ? `En ${porOrigen.label}, el resto de los choferes tiene una merma de ${f.pct(rs.merma)}; la suya es ${f.pct(porOrigen.merma)}${veces && veces > 1.5 ? ` (${f.n1(veces)} veces más)` : ''}. El problema sigue a la persona, no a la ruta.` : ''),
        valor: g.perdida$,
      });
    });

    // 2. Procedencias con faltante sistemático (varios choferes)
    MP.agrupar(lista, 'procedencia').forEach((g) => {
      const chofs = MP.agrupar(g.lista, 'chofer').filter((c) => c.fuera > 0);
      const tol = MP.prod(g.lista[0].producto).tol;
      if (g.n >= 6 && g.merma < -tol && chofs.length >= 3) {
        // ¿desde cuándo?
        const sem = MP.semanas(g.lista);
        const primera = sem.find((s) => s.merma < -tol);
        out.push({
          nivel: 3, tipo: 'procedencia', id: g.key, icon: 'scale',
          titulo: `${g.label}: faltante en casi todas las unidades`,
          texto: `Merma promedio ${f.pct(g.merma)} en ${g.n} recepciones y ${chofs.length} choferes distintos con faltante. Cuando todos pierden, la causa suele ser la báscula de origen o la remisión del proveedor${primera ? `; empezó la semana del ${f.dateS(primera.semana)}` : ''}. Pérdida ${f.money(g.perdida$)}.`,
          valor: g.perdida$,
        });
      }
    });

    // 3. Problema que empieza: chofer con últimas 3 semanas mucho peor que su historial
    const corte = new Date(MP.TODAY.getTime() - 21 * D);
    MP.agrupar(lista, 'chofer').forEach((g) => {
      if (MP.esReincidente(g) && out.some((o) => o.id === g.key)) return;
      const rec = g.lista.filter((x) => new Date(x.descarga) >= corte), ant = g.lista.filter((x) => new Date(x.descarga) < corte);
      if (rec.length < 3 || ant.length < 4) return;
      const r = MP.resumen(rec), a = MP.resumen(ant);
      if (r.fuera >= 2 && r.merma < a.merma - 0.25) {
        out.push({
          nivel: 2, tipo: 'chofer', id: g.key, icon: 'trending-down',
          titulo: `${g.key}: el faltante empezó hace poco`,
          texto: `Antes tenía una merma de ${f.pct(a.merma)} (${ant.length} viajes). En las últimas 3 semanas: ${f.pct(r.merma)}, con ${r.fuera} de ${rec.length} viajes fuera de tolerancia. Conviene hablar con él antes de que sea costumbre.`,
          valor: r.perdida$,
        });
      }
    });

    // 4. Placas compartidas donde sólo un chofer pierde
    MP.agrupar(lista, 'placas').forEach((g) => {
      const ch = MP.agrupar(g.lista, 'chofer').filter((c) => c.n >= 2);
      if (ch.length < 2) return;
      ch.sort((a, b) => a.merma - b.merma);
      const peor = ch[0], mejor = ch[ch.length - 1];
      if (peor.fuera >= 2 && peor.merma < mejor.merma - 0.3) {
        out.push({
          nivel: 2, tipo: 'placas', id: g.key, icon: 'truck',
          titulo: `Unidad ${g.key}: misma unidad, resultados distintos`,
          texto: `Con ${peor.key} la merma es ${f.pct(peor.merma)} (${peor.n} viajes); con ${mejor.key}, ${f.pct(mejor.merma)} (${mejor.n} viajes). Si la unidad estuviera dañada, ambos perderían: descarta la tolva o la lona como causa.`,
          valor: peor.perdida$,
        });
      }
    });

    // 5. Esperas largas y humedad
    const aj = MP.store.state.ajustes;
    const granos = lista.filter((x) => ['grano', 'harina'].includes(MP.prod(x.producto).tipo) && !MP.esReincidente(MP.resumen(lista.filter((o) => o.chofer === x.chofer))));
    const largas = granos.filter((x) => MP.calc(x).espera > aj.esperaHoras), cortas = granos.filter((x) => MP.calc(x).espera <= aj.esperaHoras);
    if (largas.length >= 4 && cortas.length >= 10) {
      const l = MP.resumen(largas), c = MP.resumen(cortas);
      if (l.merma < c.merma - 0.08) out.push({
        nivel: 1, tipo: 'espera', id: null, icon: 'hourglass',
        titulo: 'Las unidades que esperan más de un día pierden más',
        texto: `Granos y harinas con más de ${aj.esperaHoras} h entre llegada y descarga: merma ${f.pct(l.merma)} (${largas.length} recepciones). Descargadas el mismo día: ${f.pct(c.merma)}. Priorizar la descarga ahorraría cerca de ${f.money(((c.merma - l.merma) / 100) * l.env * 6000)}.`,
        valor: l.perdida$ - c.perdida$,
      });
    }

    // 6. Remisiones duplicadas
    const vistos = new Map(); const dups = [];
    lista.forEach((x) => (x.remisiones || []).forEach((r) => { const k = MP.normPlaca(r); if (vistos.has(k)) dups.push([vistos.get(k), x, r]); else vistos.set(k, x); }));
    dups.forEach(([a, b, r]) => out.push({
      nivel: 3, tipo: 'recepcion', id: b.id, icon: 'copy',
      titulo: `Remisión ${r} usada dos veces`,
      texto: `${a.id} (${f.date(a.llegada)}, ${a.chofer}) y ${b.id} (${f.date(b.llegada)}, ${b.chofer}). Puede ser un error de captura o un intento de justificar carga que no llegó.`,
      valor: 0,
    }));

    // 7b. Guardia con sobrantes concentrados (báscula o procedimiento de pesaje)
    if (total.sobrantes >= 3) MP.agrupar(lista, 'guardia').forEach((g) => {
      if (g.sobrantes >= 3 && g.sobrantes / total.sobrantes >= 0.5) out.push({
        nivel: 2, tipo: 'guardia', id: g.key, icon: 'scale',
        titulo: `${g.key} pesó ${g.sobrantes} de los ${total.sobrantes} sobrantes`,
        texto: `Pesó ${f.pctAbs((g.n / total.n) * 100)} de las recepciones pero concentra ${f.pctAbs((g.sobrantes / total.sobrantes) * 100)} de los sobrantes. Revisar la calibración de la báscula en su turno y cómo registra el peso (tara, unidad con chofer arriba, lectura antes de estabilizar).`,
        valor: 0,
      });
    });

    // 7. Sobrantes
    if (total.sobrantes) out.push({
      nivel: 1, tipo: 'sobrante', id: null, icon: 'scale',
      titulo: `${total.sobrantes} recepción${total.sobrantes > 1 ? 'es' : ''} con sobrante`,
      texto: 'Recibir más de lo enviado también es una diferencia: indica básculas que no coinciden o remisiones mal llenadas, y esconde faltantes en otros viajes.',
      valor: 0,
    });

    return out.sort((a, b) => b.nivel - a.nivel || b.valor - a.valor);
  };
})();
