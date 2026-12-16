/* ERP · Supervisión de patio: fotos de demostración. Escenas dibujadas en SVG (una por tipo de
   hallazgo), con el problema marcado en rojo; la versión ":ok" muestra la corrección. En la
   versión real estas son las fotos que se toman con el celular. */
(function () {
  const MP = window.MP, PAT = MP.PAT;
  const cache = new Map();

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const MUROS = [['#D9D3C7', '#BDB5A6'], ['#D5D9D6', '#B3BAB6'], ['#E0D6C3', '#C2B49B'], ['#CBD2D8', '#A9B3BC']];
  const marca = (x, y, rx, ry) => `<g class="mk"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-width="9" opacity=".55"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#E5241B" stroke-width="5"/>
    <path d="M${x + rx * 0.72 + 46} ${y - ry * 0.72 - 46} L${x + rx * 0.72 + 6} ${y - ry * 0.72 - 6}" stroke="#E5241B" stroke-width="6" stroke-linecap="round"/><path d="M${x + rx * 0.72 + 4} ${y - ry * 0.72 - 4} l20 -2 l-18 -18z" fill="#E5241B"/></g>`;

  // Cada escena dibuja el objeto principal sobre muro y piso; devuelve [svg, marca]
  const ESC = {
    electrico(r, ok) {
      const x = 200 + r() * 60;
      return [`<g transform="translate(${x} 60)">
        <rect x="0" y="0" width="210" height="250" rx="6" fill="#8E979E"/><rect x="10" y="12" width="190" height="226" fill="#3F474D"/>
        ${[0, 1, 2, 3].map((i) => `<rect x="22" y="${26 + i * 46}" width="166" height="30" rx="2" fill="#20262A"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect x="${28 + k * 22}" y="${30 + i * 46}" width="16" height="22" rx="2" fill="${k % 3 === 0 ? '#2A2F33' : '#ECEBE6'}"/>`).join('')}`).join('')}
        ${ok ? '<rect x="0" y="0" width="210" height="250" rx="6" fill="#9AA3A9"/><rect x="88" y="110" width="34" height="46" rx="4" fill="#E8C21A"/><path d="M96 124 l12 -10 l-4 14 l10 0 l-16 16 l4 -14 h-8z" fill="#1E2428"/><rect x="186" y="118" width="12" height="24" rx="3" fill="#C53B1E"/>' : '<path d="M0 6 L-70 26 L-70 268 L0 250z" fill="#A4ACB2"/><path d="M-6 20 L-62 36 L-62 252 L-6 238z" fill="#8E979E"/>'}
        <path d="M60 250 C 58 300, 70 330, 66 380" stroke="#1D1F21" stroke-width="10" fill="none"/>
        <path d="M100 250 C 104 290, 96 320, 102 380" stroke="#2A5DA8" stroke-width="9" fill="none"/>
        ${ok ? '<rect x="134" y="250" width="22" height="135" rx="4" fill="#9097A0"/><rect x="130" y="300" width="30" height="8" fill="#6E757C"/>' : `<path d="M142 250 C 150 280, 128 300, 142 318" stroke="#B3251B" stroke-width="10" fill="none"/>
        <path d="M142 318 l-4 14 M142 318 l2 16 M142 318 l8 12 M142 318 l-9 9 M142 318 l5 18" stroke="#D9822B" stroke-width="3" stroke-linecap="round"/>
        <path d="M150 336 C 160 360, 150 372, 170 386" stroke="#B3251B" stroke-width="10" fill="none"/>`}
      </g>`, ok ? null : [x + 143, 388, 46, 40]];
    },
    mecanico(r, ok) {
      const x = 90 + r() * 50;
      return [`<g transform="translate(${x} 170)">
        <rect x="0" y="120" width="460" height="26" fill="#5E666C"/>
        <rect x="20" y="20" width="150" height="104" rx="14" fill="#2E5E8E"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${30 + i * 17}" y="14" width="7" height="116" rx="3" fill="#264F78"/>`).join('')}
        <rect x="170" y="58" width="40" height="28" fill="#9AA3A9"/>
        <circle cx="236" cy="72" r="36" fill="#A9B0B5"/><circle cx="236" cy="72" r="12" fill="#4B5257"/>
        ${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="232" y="40" width="8" height="18" fill="#6B7378" transform="rotate(${a} 236 72)"/>`).join('')}
        <rect x="272" y="40" width="150" height="84" rx="8" fill="#C9A227"/><rect x="290" y="56" width="112" height="10" fill="#A8861A"/>
        ${ok ? '<rect x="186" y="22" width="102" height="100" rx="6" fill="#E8C21A" opacity=".92"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M${192 + i * 11} 26 v92" stroke="#8C7410" stroke-width="2"/>`).join('') + Array.from({ length: 8 }, (_, i) => `<path d="M190 ${32 + i * 12} h94" stroke="#8C7410" stroke-width="2"/>`).join('') : '<path d="M200 22 q36 -22 72 0 M196 124 q40 22 80 0" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="6 6" opacity=".8"/>'}
      </g>`, ok ? null : [x + 236, 242, 70, 66]];
    },
    fuga(r, ok) {
      const x = 150 + r() * 60;
      return [`<g transform="translate(${x} 90)">
        <rect x="20" y="190" width="300" height="40" fill="#545C62"/>
        <rect x="40" y="40" width="260" height="160" rx="10" fill="#6E8A6A"/><rect x="40" y="40" width="260" height="34" rx="10" fill="#7F9C7B"/>
        <circle cx="300" cy="130" r="34" fill="#5B5F62"/><circle cx="300" cy="130" r="14" fill="#2C3033"/>
        <rect x="90" y="84" width="80" height="44" rx="4" fill="#ECEBE6" opacity=".85"/><rect x="98" y="92" width="64" height="6" fill="#9AA3A9"/><rect x="98" y="104" width="44" height="6" fill="#9AA3A9"/>
        ${ok ? '<rect x="200" y="232" width="190" height="22" rx="3" fill="#9097A0"/><rect x="206" y="236" width="178" height="12" fill="#C7CCD0"/>' : `<path d="M300 164 q4 20 2 34" stroke="#1C1A12" stroke-width="5" fill="none"/>
        <ellipse cx="292" cy="250" rx="118" ry="26" fill="#18160F" opacity=".9"/><ellipse cx="270" cy="244" rx="70" ry="9" fill="#5A5546" opacity=".55"/><ellipse cx="330" cy="256" rx="40" ry="5" fill="#77705C" opacity=".4"/>
        <circle cx="302" cy="214" r="4" fill="#1C1A12"/><circle cx="303" cy="228" r="3" fill="#1C1A12"/>`}
      </g>`, ok ? null : [x + 292, 340, 140, 52]];
    },
    orden(r, ok) {
      const x = 40 + r() * 60;
      const tar = (tx, ty) => `<g transform="translate(${tx} ${ty})"><rect width="170" height="14" fill="#A9783F"/><rect y="24" width="170" height="14" fill="#9A6B34"/><rect x="6" y="14" width="22" height="10" fill="#7F5626"/><rect x="74" y="14" width="22" height="10" fill="#7F5626"/><rect x="142" y="14" width="22" height="10" fill="#7F5626"/></g>`;
      return [`<g transform="translate(${x} 0)">
        ${tar(30, 300)}${tar(36, 262)}${tar(26, 224)}
        <path d="M20 452 L560 452" stroke="#E2B61B" stroke-width="12" opacity="${ok ? 1 : 0.45}"/><path d="M120 392 L600 392" stroke="#E2B61B" stroke-width="9" opacity="${ok ? 0.9 : 0.4}"/>
        ${ok ? '<rect x="250" y="290" width="120" height="86" rx="6" fill="#EFE7D6"/><rect x="256" y="296" width="108" height="74" rx="4" fill="#E2D6BD"/><text x="310" y="340" text-anchor="middle" font-family="Fira Sans, sans-serif" font-size="16" font-weight="600" fill="#6C5B3A">MAÍZ</text>' : `<path d="M260 380 q20 -60 70 -50 q40 10 30 60 z" fill="#E9E1CF"/><path d="M300 376 q30 -30 66 -8 q20 22 -6 40 z" fill="#DCD1B8"/>
        ${Array.from({ length: 70 }, () => `<circle cx="${240 + r() * 220}" cy="${388 + r() * 56}" r="${1.5 + r() * 2.5}" fill="${r() < 0.5 ? '#D9A12A' : '#E8C36A'}"/>`).join('')}`}
        <path d="M470 200 L430 440" stroke="#8A6A3A" stroke-width="7"/><path d="M412 430 l40 12 l-6 20 l-44 -12z" fill="#C4442A"/>
      </g>`, ok ? null : [x + 350, 410, 130, 50]];
    },
    senal(r, ok) {
      const x = 220 + r() * 80;
      return [`<g transform="translate(${x} 60)">
        <rect x="-10" y="-6" width="200" height="200" rx="6" fill="#F3F1EB" opacity=".9"/>
        ${ok ? '<path d="M90 14 L176 166 L4 166 Z" fill="#F2C318" stroke="#1E2428" stroke-width="8" stroke-linejoin="round"/><path d="M84 70 h12 l-2 52 h-8z M90 132 a8 8 0 1 1 0.1 0z" fill="#1E2428"/><text x="90" y="186" text-anchor="middle" font-family="Fira Sans, sans-serif" font-size="15" font-weight="700" fill="#1E2428">RIESGO ELÉCTRICO</text>'
          : '<g transform="rotate(14 90 100)"><path d="M90 14 L176 166 L60 166 L40 120 Z" fill="#D9B85A" stroke="#57514A" stroke-width="7" stroke-linejoin="round" opacity=".85"/><path d="M84 70 h12 l-2 52 h-8z" fill="#57514A" opacity=".7"/><path d="M110 60 l-24 40 l18 8 l-22 46" stroke="#F3F1EB" stroke-width="4" fill="none"/></g><circle cx="10" cy="10" r="5" fill="#6B7378"/><circle cx="170" cy="10" r="5" fill="#6B7378"/>'}
      </g>
      <path d="M0 460 L640 400" stroke="#E2B61B" stroke-width="12" opacity="${ok ? 1 : 0.28}" stroke-dasharray="${ok ? '0' : '40 26'}"/>`, ok ? null : [x + 90, 150, 112, 104]];
    },
    incendio(r, ok) {
      const x = 260 + r() * 60;
      return [`<g transform="translate(${x} 70)">
        <rect x="18" y="-6" width="80" height="54" rx="4" fill="#C8231B"/><path d="M42 36 q16 -34 18 -22 q12 -8 14 20 z" fill="#fff"/>
        <rect x="36" y="70" width="44" height="150" rx="16" fill="#C8231B"/><rect x="44" y="52" width="28" height="22" rx="3" fill="#2A2F33"/><path d="M72 60 q30 4 34 40 v60" stroke="#1D1F21" stroke-width="6" fill="none"/>
        <circle cx="58" cy="112" r="15" fill="#F4F2EC" stroke="#2A2F33" stroke-width="3"/><path d="M58 112 l${ok ? '4 -10' : '-10 4'}" stroke="#2A2F33" stroke-width="3"/><path d="M47 104 a15 15 0 0 1 6 -6" stroke="#C8231B" stroke-width="4" fill="none"/>
        <rect x="40" y="140" width="36" height="40" rx="2" fill="#F4F2EC"/><rect x="44" y="146" width="28" height="4" fill="#9AA3A9"/><rect x="44" y="156" width="20" height="4" fill="#9AA3A9"/>
        ${ok ? '<path d="M-30 360 h176 v40 h-176z" fill="#C8231B" opacity=".25"/><path d="M-30 360 h176 v40 h-176z" fill="none" stroke="#C8231B" stroke-width="5" stroke-dasharray="14 8"/>'
          : '<g><rect x="-80" y="210" width="130" height="110" fill="#B08A52"/><path d="M-80 238 h130 M-80 268 h130 M-80 296 h130" stroke="#8C6A38" stroke-width="3"/><rect x="40" y="250" width="150" height="80" fill="#C29A5E"/><path d="M40 276 h150 M40 302 h150" stroke="#8C6A38" stroke-width="3"/></g>'}
      </g>`, ok ? null : [x + 58, 182, 68, 128]];
    },
    estructura(r, ok) {
      const x = 120 + r() * 60;
      return [`<g transform="translate(${x} 60)">
        ${Array.from({ length: 8 }, (_, i) => `<rect x="${60 + i * 34}" y="${360 - i * 40}" width="60" height="10" fill="#6E767C"/>`).join('')}
        <path d="M60 370 L330 82" stroke="#4E565C" stroke-width="10"/><path d="M120 370 L390 82" stroke="#4E565C" stroke-width="10"/>
        <path d="M100 300 L100 250 M200 194 L200 142 M300 86 L300 34" stroke="#F0B419" stroke-width="7"/>
        ${ok ? '<path d="M100 250 L300 34" stroke="#F0B419" stroke-width="8"/>' : '<path d="M100 250 L184 160" stroke="#F0B419" stroke-width="8"/><path d="M214 128 L300 34" stroke="#F0B419" stroke-width="8"/><path d="M184 160 l12 22" stroke="#F0B419" stroke-width="8"/>'}
        ${ok ? '' : '<path d="M380 140 l14 30 l-10 22 l16 34 l-8 26 l12 30" stroke="#5C564B" stroke-width="3.5" fill="none"/>'}
      </g>`, ok ? null : [x + 200, 222, 60, 64]];
    },
    epp(r, ok) {
      const x = 150 + r() * 80;
      return [`<g transform="translate(${x} 70)">
        <rect x="200" y="90" width="220" height="250" rx="10" fill="#6E8A6A"/><rect x="216" y="110" width="80" height="60" rx="4" fill="#3C4A3A"/>
        <path d="M430 130 q20 20 0 40 M446 118 q32 32 0 64" stroke="#fff" stroke-width="4" fill="none" opacity=".75"/>
        <g transform="translate(40 40)">
          <rect x="48" y="120" width="104" height="150" rx="26" fill="#F06A13"/><path d="M60 150 h80 M60 190 h80" stroke="#E6E1A7" stroke-width="8"/>
          <rect x="60" y="262" width="34" height="110" rx="10" fill="#2E3B55"/><rect x="106" y="262" width="34" height="110" rx="10" fill="#2E3B55"/>
          <circle cx="100" cy="86" r="36" fill="#B07A57"/><path d="M64 80 q36 -46 72 0 q-10 -18 -36 -20 q-26 2 -36 20z" fill="#2B1E16"/>
          ${ok ? '<path d="M58 74 q42 -64 84 0 z" fill="#F2C318"/><rect x="52" y="70" width="96" height="10" rx="5" fill="#E0B00F"/><rect x="58" y="80" width="12" height="22" rx="5" fill="#2E5E8E"/><rect x="130" y="80" width="12" height="22" rx="5" fill="#2E5E8E"/>' : ''}
        </g>
      </g>`, ok ? null : [x + 140, 196, 64, 60]];
    },
  };

  PAT.fotoDemo = function (ref) {
    if (cache.has(ref)) return cache.get(ref);
    const [, cat, sd, ok] = ref.split(':');
    const seed = (+sd || 1) * 7919 + cat.length * 131;
    const r = rng(seed);
    const esc = ESC[PAT.escena ? PAT.escena(cat) : cat] || ESC.orden;
    const [m1, m2] = MUROS[Math.floor(r() * MUROS.length)];
    const tilt = (r() - 0.5) * 3, zoom = 1 + r() * 0.08, luz = 160 + r() * 320;
    const [obj, mk] = esc(r, ok === 'ok');
    const num = 4000 + Math.floor(r() * 5000);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
      <defs>
        <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m1}"/><stop offset="1" stop-color="${m2}"/></linearGradient>
        <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9C978D"/><stop offset="1" stop-color="#C4BFB4"/></linearGradient>
        <radialGradient id="l" cx="${luz / 640}" cy=".15" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
        <filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed % 97}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .09 0"/></filter>
      </defs>
      <g transform="rotate(${tilt.toFixed(2)} 320 240) translate(320 240) scale(${zoom.toFixed(3)}) translate(-320 -240)">
        <rect x="-40" y="-40" width="720" height="${360 + 40}" fill="url(#w)"/>
        ${[1, 2, 3].map((i) => `<path d="M${i * 170 - 20} -40 V320" stroke="#000" stroke-opacity=".06" stroke-width="3"/>`).join('')}
        <rect x="-40" y="0" width="720" height="22" fill="#000" opacity=".05"/>
        <path d="M-40 320 H680 V520 H-40z" fill="url(#f)"/><path d="M-40 320 H680" stroke="#7E796F" stroke-width="3"/>
        ${obj}
        ${mk ? marca(...mk) : ''}
      </g>
      <rect width="640" height="480" fill="url(#l)"/><rect width="640" height="480" filter="url(#g)"/><rect width="640" height="480" fill="url(#v)"/>
      ${mk ? '' : `<g transform="translate(24 24)"><rect width="166" height="38" rx="19" fill="#1E7A47"/><path d="M20 19 l7 7 l13 -14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="50" y="25" font-family="Fira Sans, sans-serif" font-size="16" font-weight="700" fill="#fff">CORREGIDO</text></g>`}
      <text x="616" y="462" text-anchor="end" font-family="Fira Code, monospace" font-size="13" fill="#fff" fill-opacity=".8">IMG_${num}.JPG</text>
    </svg>`;
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    cache.set(ref, url);
    return url;
  };
})();
