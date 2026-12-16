/* Utilidades de interfaz: íconos, avisos, etiquetas, panel lateral y gráficos. */
(function () {
  const MP = window.MP;
  MP.views = {};

  MP.icons = (root) => { if (window.lucide) window.lucide.createIcons({ attrs: { 'stroke-width': 1.75 }, ...(root ? { root } : {}) }); };
  MP.icon = (n) => `<i data-lucide="${n}"></i>`;

  MP.chip = (tono, texto, icon) => `<span class="chip chip--${tono}">${icon ? MP.icon(icon) : ''}${MP.esc(texto)}</span>`;
  MP.chipTol = (c) => { const L = MP.TOL_LABEL[c.estadoTol]; return MP.chip(L.tono, L.t, L.icon); };
  MP.chipNivel = (n) => { const L = MP.NIVEL[n]; return MP.chip(L.tono, L.t, n >= 3 ? 'octagon-alert' : n === 2 ? 'triangle-alert' : n === 1 ? 'info' : 'circle-check'); };
  MP.chipDictamen = (id) => { const d = MP.DICTAMENES.find((x) => x.id === id); return d ? MP.chip(d.tono, d.nombre) : ''; };
  MP.difCls = (c) => (c.estadoTol === 'grave' ? 'v-danger' : c.estadoTol === 'fuera' ? 'v-warn' : c.estadoTol === 'sobrante' ? 'v-info' : 'v-ok');

  MP.empty = (icon, titulo, texto) => `<div class="vacio">${MP.icon(icon)}<strong>${MP.esc(titulo)}</strong><p>${MP.esc(texto)}</p></div>`;

  // Avisos
  MP.toast = function (titulo, texto, tono = 'ok') {
    const el = document.createElement('div');
    el.className = `toast toast--${tono}`;
    el.innerHTML = `${MP.icon(tono === 'ok' ? 'circle-check' : tono === 'warn' ? 'triangle-alert' : 'info')}<div><strong>${MP.esc(titulo)}</strong>${texto ? `<p>${MP.esc(texto)}</p>` : ''}</div>`;
    document.getElementById('toasts').appendChild(el);
    MP.icons(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 260); }, 4200);
  };

  // Panel lateral (ficha de detalle)
  const sheet = () => document.getElementById('sheet');
  MP.openSheet = function (html, onMount) {
    const d = sheet();
    MP.destroyCharts('sheet');
    d.innerHTML = `<div class="sheet__in">${html}</div>`;
    MP.icons(d);
    if (!d.open) d.showModal();
    d.querySelector('.sheet__in').scrollTop = 0;
    d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', MP.closeSheet));
    if (onMount) onMount(d);
  };
  MP.closeSheet = function () { const d = sheet(); if (d.open) { d.classList.add('is-closing'); setTimeout(() => { d.classList.remove('is-closing'); d.close(); MP.destroyCharts('sheet'); }, 180); } };
  document.addEventListener('click', (e) => { const d = sheet(); if (e.target === d) MP.closeSheet(); });

  // Gráficos
  const charts = { main: [], sheet: [] };
  MP.chart = function (canvas, cfg, scope = 'main') {
    if (!window.Chart || !canvas) return null;
    const c = new Chart(canvas, cfg);
    charts[scope].push(c);
    return c;
  };
  MP.destroyCharts = (scope) => { (scope ? [scope] : ['main', 'sheet']).forEach((s) => { charts[s].forEach((c) => c.destroy()); charts[s] = []; }); };

  MP.COL = {
    ink: '#18222B', ink2: '#44515E', ink3: '#66727F', line: '#E3DFD7', grid: 'rgba(24,34,43,.07)',
    brand: '#EE7814', steel: '#2F5D7C', steel2: '#6E93AE', ok: '#23774A', warn: '#C97A00', danger: '#B42318', info: '#2F5D7C',
  };
  if (window.Chart) {
    Chart.defaults.font.family = '"Fira Sans", system-ui, sans-serif';
    Chart.defaults.font.size = 12;
    Chart.defaults.color = MP.COL.ink3;
    Chart.defaults.borderColor = MP.COL.grid;
    Chart.defaults.animation.duration = 420;
    Chart.defaults.plugins.legend.display = false;
    Object.assign(Chart.defaults.plugins.tooltip, {
      backgroundColor: '#18222B', titleColor: '#fff', bodyColor: '#E9EDF0', padding: 10, cornerRadius: 6,
      titleFont: { weight: '600', size: 12.5 }, bodyFont: { size: 12 }, displayColors: true, boxPadding: 4, usePointStyle: true,
    });
  }

  // Lista de sugerencias propia (datalist accesible y estilizable)
  MP.sugerir = function (input, fuente, onPick) {
    const box = document.createElement('div');
    box.className = 'sug'; box.hidden = true; box.setAttribute('role', 'listbox');
    input.parentElement.appendChild(box);
    input.setAttribute('autocomplete', 'off');
    let items = [], idx = -1;
    const pintar = () => {
      const q = MP.norm(input.value);
      items = fuente().filter((s) => !q || MP.norm(s.t).includes(q) || MP.norm(s.sub || '').includes(q)).slice(0, 6);
      if (!items.length || (items.length === 1 && MP.norm(items[0].t) === q)) { box.hidden = true; return; }
      box.innerHTML = items.map((s, i) => `<button type="button" role="option" class="sug__it${i === idx ? ' is-on' : ''}" data-i="${i}"><span>${MP.esc(s.t)}</span>${s.sub ? `<small>${MP.esc(s.sub)}</small>` : ''}</button>`).join('');
      box.hidden = false;
    };
    input.addEventListener('input', () => { idx = -1; pintar(); });
    input.addEventListener('focus', pintar);
    input.addEventListener('blur', () => setTimeout(() => (box.hidden = true), 150));
    input.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); pintar(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); pintar(); e.preventDefault(); }
      else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); pick(items[idx]); }
      else if (e.key === 'Escape') box.hidden = true;
    });
    box.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); pick(items[+b.dataset.i]); } });
    function pick(s) { input.value = s.t; box.hidden = true; input.dispatchEvent(new Event('input', { bubbles: true })); if (onPick) onPick(s); }
  };
})();
