/* Ilustraciones SVG originales: camión con tolva, medidor de báscula, productos y planta. */
(function () {
  const MP = window.MP;
  const esc = (s) => MP.esc(s);
  let uid = 0;

  // Camión tractor con remolque de dos tolvas, visto de lado. La carga toma el color del producto.
  MP.svgCamion = function ({ color = '#E3A92B', placas = '', estado = 'vacio', carga = 1, w = 360 } = {}) {
    const id = 'c' + uid++;
    const luz = { ok: '#23774A', fuera: '#C97A00', grave: '#B42318', sobrante: '#2F5D7C', vacio: '#8D97A2' }[estado] || '#8D97A2';
    const h = Math.max(0, Math.min(1, carga));
    const top = 52 - h * 20; // altura del montículo
    return `<svg class="camion" viewBox="0 0 360 150" width="${w}" role="img" aria-label="Unidad ${esc(placas)}">
      <defs>
        <pattern id="${id}g" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="rgba(0,0,0,.18)"/><circle cx="4.5" cy="4.5" r=".8" fill="rgba(255,255,255,.35)"/></pattern>
        <clipPath id="${id}t"><path d="M22 52 H232 L222 92 H196 L186 108 H168 L158 92 H96 L86 108 H68 L58 92 H32 Z"/></clipPath>
      </defs>
      <line x1="6" y1="134" x2="354" y2="134" stroke="#D3CEC4" stroke-width="2" stroke-linecap="round"/>
      <!-- carga -->
      ${h > 0 ? `<g clip-path="url(#${id}t)"><rect x="20" y="40" width="216" height="80" fill="${color}"/><rect x="20" y="40" width="216" height="80" fill="url(#${id}g)"/></g>
      <path d="M24 53 Q60 ${top} 92 ${top + 6} T162 ${top + 2} T230 53 Z" fill="${color}"/><path d="M24 53 Q60 ${top} 92 ${top + 6} T162 ${top + 2} T230 53 Z" fill="url(#${id}g)"/>` : ''}
      <!-- remolque -->
      <path d="M22 52 H232 L222 92 H196 L186 108 H168 L158 92 H96 L86 108 H68 L58 92 H32 Z" fill="none" stroke="#18222B" stroke-width="3" stroke-linejoin="round"/>
      <path d="M22 52 H232" stroke="#18222B" stroke-width="5" stroke-linecap="round"/>
      <line x1="127" y1="54" x2="127" y2="92" stroke="#18222B" stroke-width="2" opacity=".5"/>
      <rect x="24" y="108" width="210" height="6" rx="2" fill="#44515E"/>
      <!-- placa trasera -->
      <rect x="6" y="96" width="34" height="14" rx="2" fill="#FDF1E6" stroke="#18222B" stroke-width="1.5"/>
      <text x="23" y="106.5" text-anchor="middle" font-family="Fira Code, monospace" font-size="7.5" font-weight="600" fill="#18222B">${esc(String(placas).slice(0, 9))}</text>
      <!-- quinta rueda y tractor -->
      <rect x="232" y="102" width="20" height="8" fill="#44515E"/>
      <path d="M250 112 V70 Q250 58 262 58 H300 Q312 58 318 70 L336 92 Q342 98 342 106 V114 H250 Z" fill="#EE7814" stroke="#18222B" stroke-width="3" stroke-linejoin="round"/>
      <path d="M298 66 H306 Q311 66 314 71 L328 90 H298 Z" fill="#E8EFF4" stroke="#18222B" stroke-width="2" stroke-linejoin="round"/>
      <rect x="262" y="40" width="8" height="26" rx="2" fill="#44515E"/>
      <line x1="258" y1="78" x2="290" y2="78" stroke="#18222B" stroke-width="2" opacity=".35"/>
      <!-- luz de estado -->
      <circle cx="336" cy="102" r="4.5" fill="${luz}" stroke="#18222B" stroke-width="1.5"/>
      <!-- llantas -->
      ${[44, 70, 176, 202, 268, 318].map((x) => `<g><circle cx="${x}" cy="122" r="12" fill="#18222B"/><circle cx="${x}" cy="122" r="5" fill="#8D97A2"/></g>`).join('')}
    </svg>`;
  };

  // Medidor horizontal de diferencia, en kilos de esta carga (o en % si aún no hay peso).
  // Arriba: aguja con el valor. Abajo: escala y la franja de lo permitido.
  MP.svgMedidor = function ({ pct = null, tol = 0.25, env = 0, rango = null, w = 460 } = {}) {
    const W = 460, x0 = 22, x1 = W - 22, cx = (x0 + x1) / 2;
    if (!rango) rango = Math.max(1.5, tol * 5);
    const sx = (v) => cx + (Math.max(-rango, Math.min(rango, v)) / rango) * (x1 - cx);
    const enKg = env > 0;
    const etq = (v) => { if (!enKg) return `${v > 0 ? '+' : v < 0 ? '−' : ''}${MP.f.n1(Math.abs(v))}%`; const kg = Math.round((env * v * 10) / 10) * 10; return `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${MP.f.n(Math.abs(kg))}`; };
    const ticks = []; for (let v = -rango; v <= rango + 1e-9; v += rango / 3) ticks.push(Math.round(v * 1000) / 1000);
    const has = pct != null && isFinite(pct);
    const col = !has ? '#8D97A2' : pct < -2 * tol ? '#B42318' : pct < -tol ? '#B86E00' : pct > tol ? '#2F5D7C' : '#23774A';
    const xa = has ? sx(pct) : cx;
    const tolKg = Math.round(env * tol * 10);
    const valor = has ? (enKg ? `${pct * env * 10 > 0 ? '+' : pct < 0 ? '−' : ''}${MP.f.n(Math.abs(Math.round(pct * env * 10)))} kg` : MP.f.pct(pct)) : '';
    const xt = Math.max(x0 + 30, Math.min(x1 - 30, xa));
    const bandTxt = enKg ? `permitido: hasta ${MP.f.n(tolKg)} kg de diferencia (${MP.f.n2(tol)} %)` : `permitido: ±${MP.f.n2(tol)} %`;
    return `<svg class="medidor" viewBox="0 0 ${W} 112" width="${w}" role="img" aria-label="${has ? `Diferencia ${valor}. ${bandTxt}` : 'Sin datos de peso'}">
      ${has ? `<text x="${xt}" y="15" text-anchor="middle" font-size="13" font-weight="700" fill="${col}" font-family="Fira Code, monospace">${valor}</text>
      <g class="aguja" style="transform: translateX(${xa - cx}px)"><path d="M${cx} 30 l-6 -8 h12 z" fill="${col}"/><rect x="${cx - 2}" y="29" width="4" height="23" rx="2" fill="${col}"/></g>` : ''}
      <rect x="${x0}" y="32" width="${x1 - x0}" height="16" rx="8" fill="#E6EEF4"/>
      <rect x="${x0}" y="32" width="${sx(-2 * tol) - x0 + 8}" height="16" rx="8" fill="#FBE6E3"/>
      <rect x="${sx(-2 * tol)}" y="32" width="${sx(-tol) - sx(-2 * tol)}" height="16" fill="#FBF0D6"/>
      <rect x="${sx(-tol)}" y="32" width="${sx(tol) - sx(-tol)}" height="16" fill="#CFE8D8"/>
      <rect x="${x0}" y="32" width="${x1 - x0}" height="16" rx="8" fill="none" stroke="#D3CEC4"/>
      ${has ? `<g class="aguja" style="transform: translateX(${xa - cx}px)"><rect x="${cx - 2}" y="29" width="4" height="23" rx="2" fill="${col}"/></g>` : ''}
      ${ticks.map((v) => `<line x1="${sx(v)}" y1="50" x2="${sx(v)}" y2="${Math.abs(v) < 1e-9 ? 58 : 54}" stroke="#8D97A2" stroke-width="${Math.abs(v) < 1e-9 ? 1.5 : 1}"/><text x="${sx(v)}" y="70" text-anchor="middle" font-size="10.5" fill="#66727F" font-family="Fira Code, monospace">${etq(v)}</text>`).join('')}
      ${enKg ? `<text x="${x1}" y="84" text-anchor="end" font-size="10" fill="#8D97A2">kg</text>` : ''}
      <path d="M${sx(-tol)} 78 v6 H${sx(tol)} v-6" fill="none" stroke="#23774A" stroke-width="1.5"/>
      <text x="${cx}" y="102" text-anchor="middle" font-size="11.5" font-weight="600" fill="#23774A">${bandTxt}</text>
    </svg>`;
  };

  // Explicación en palabras de la diferencia contra la tolerancia
  MP.explicaTol = function (c) {
    const f = MP.f, p = c.prod;
    const perm = f.n(Math.round(c.tolT * 1000)), dif = f.n(Math.abs(Math.round(c.dif * 1000)));
    const base = `Para ${p.nombre.toLowerCase()} se acepta una diferencia de hasta ${f.n2(p.tol)} %: en esta carga de ${f.n2(c.env)} t son ${perm} kg.`;
    if (c.dif === 0) return `${base} Llegó exactamente lo enviado.`;
    if (c.estadoTol === 'ok') return `${base} ${c.dif < 0 ? `Faltaron ${dif} kg` : `Sobraron ${dif} kg`}: está dentro de lo permitido, no hay castigo.`;
    if (c.estadoTol === 'sobrante') return `${base} Sobraron ${dif} kg, más de lo permitido: hay que revisar la báscula o la remisión.`;
    return `${base} Faltaron ${dif} kg: ${f.n(Math.round(c.castigoT * 1000))} kg de más, que se cobran como castigo (${p.precio ? f.money(c.castigo$) : 'falta capturar el precio de este insumo para calcular el monto'}).`;
  };

  // Glifo de producto: costal, montón de grano, bidón o polvo.
  MP.svgProducto = function (id, size = 36) {
    const p = MP.prod(id);
    const c = p.color;
    const k = 'p' + uid++;
    let body;
    if (p.tipo === 'liquido') {
      body = `<rect x="11" y="7" width="18" height="27" rx="3" fill="${c}" stroke="#18222B" stroke-width="1.6"/><rect x="11" y="13" width="18" height="2" fill="#18222B" opacity=".35"/><rect x="11" y="26" width="18" height="2" fill="#18222B" opacity=".35"/><rect x="16" y="4" width="8" height="4" rx="1" fill="#44515E"/>`;
    } else if (p.tipo === 'mineral') {
      body = `<path d="M5 33 Q20 9 35 33 Z" fill="${c}" stroke="#18222B" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="25" r="1.3" fill="#8D97A2"/><circle cx="22" cy="21" r="1.1" fill="#8D97A2"/><circle cx="25" cy="28" r="1.2" fill="#8D97A2"/>`;
    } else if (p.tipo === 'harina') {
      body = `<path d="M9 12 Q20 7 31 12 L33 32 Q20 36 7 32 Z" fill="${c}" stroke="#18222B" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10 Q20 4 28 10" fill="none" stroke="#18222B" stroke-width="1.6"/><rect x="13" y="18" width="14" height="8" rx="1.5" fill="#fff" opacity=".7"/>`;
    } else {
      body = `<defs><pattern id="${k}" width="5" height="5" patternUnits="userSpaceOnUse"><ellipse cx="2.5" cy="2.5" rx="1.6" ry="1.1" fill="rgba(0,0,0,.22)"/></pattern></defs><path d="M4 33 Q20 7 36 33 Z" fill="${c}" stroke="#18222B" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 33 Q20 7 36 33 Z" fill="url(#${k})"/>`;
    }
    return `<svg class="glifo" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
  };

  // Escena de planta para encabezados y estados vacíos.
  MP.svgPlanta = function (w = 520) {
    return `<svg class="planta" viewBox="0 0 520 170" width="${w}" aria-hidden="true">
      <rect x="0" y="146" width="520" height="24" fill="#E3DFD7"/>
      <line x1="0" y1="146" x2="520" y2="146" stroke="#D3CEC4" stroke-width="2"/>
      ${[[300, 34], [346, 26], [392, 40]].map(([x, top]) => `<g><rect x="${x}" y="${top}" width="40" height="${146 - top}" fill="#F8F7F3" stroke="#18222B" stroke-width="2.5"/><path d="M${x} ${top} Q${x + 20} ${top - 16} ${x + 40} ${top}" fill="#F8F7F3" stroke="#18222B" stroke-width="2.5"/>${[0, 1, 2, 3, 4].map((i) => `<line x1="${x}" y1="${top + 18 + i * 20}" x2="${x + 40}" y2="${top + 18 + i * 20}" stroke="#D3CEC4" stroke-width="1.5"/>`).join('')}</g>`).join('')}
      <rect x="440" y="14" width="34" height="132" fill="#EE7814" stroke="#18222B" stroke-width="2.5"/>
      <rect x="448" y="30" width="18" height="10" fill="#FDF1E6" stroke="#18222B" stroke-width="1.5"/>
      <path d="M440 50 L392 56" stroke="#18222B" stroke-width="2"/>
      <text x="457" y="110" text-anchor="middle" font-family="Fira Sans" font-weight="700" font-size="11" fill="#fff" transform="rotate(-90 457 110)">NUTRIKOWI</text>
      <!-- báscula -->
      <rect x="20" y="140" width="240" height="8" rx="2" fill="#44515E"/>
      <rect x="208" y="98" width="38" height="30" rx="3" fill="#18222B"/>
      <rect x="213" y="104" width="28" height="10" rx="1.5" fill="#0F1A12"/>
      <text x="227" y="112" text-anchor="middle" font-family="Fira Code, monospace" font-size="7" fill="#6EE39A">34.52</text>
      <line x1="227" y1="128" x2="227" y2="140" stroke="#18222B" stroke-width="3"/>
    </svg>`;
  };

  MP.avatar = function (nombre, cls = '') {
    const ini = String(nombre || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    let h = 0; for (const ch of String(nombre)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const tonos = ['#2F5D7C', '#5B4B8A', '#23774A', '#8F5B00', '#44515E', '#B4520A'];
    return `<span class="avatar ${cls}" style="--av:${tonos[h % tonos.length]}" aria-hidden="true">${esc(ini)}</span>`;
  };
})();
