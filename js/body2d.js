// Статичная 2D SVG-фигура человека (вид спереди), проецируемая из геометрии figure.js.
// Без WebGL и Three.js: мгновенная отрисовка, ноль нагрузки на батарею.
import { buildFigure } from './figure.js';
import { zoneName } from './store.js';

const NS = 'http://www.w3.org/2000/svg';

// Точки зон на виде спереди (координаты в метрах, как в исходной 3D-фигуре).
// Зона «Спина» и общие документы без зоны показываются чипами под силуэтом.
export const FRONT_ZONES = {
  head: [0, 1.735, 0.11],
  jaw: [0.026, 1.632, 0.095],
  heart: [0.058, 1.335, 0.125],
  lungs: [-0.085, 1.355, 0.12],
  stomach: [0, 1.115, 0.10],
  knee: [0.108, 0.51, 0.04],
};

const CAM_Y = 0.93;
const CAM_Z = 4.2;
const SCALE = 780;
const CX = 200;
const CY = 216;

function project([x, y, z]) {
  const k = SCALE / (CAM_Z - z);
  return [CX + x * k, CY - (y - CAM_Y) * k];
}

function faceNormalZ(verts, f) {
  const a = verts[f[0]], b = verts[f[1]], c = verts[f[2]];
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

let cachedPolys = null;
function getFrontPolys() {
  if (cachedPolys) return cachedPolys;
  const { vertices, faces } = buildFigure();
  const polys = [];
  for (const f of faces) {
    if (faceNormalZ(vertices, f) <= -1e-5) continue;
    let zSum = 0;
    for (const idx of f) zSum += vertices[idx][2];
    const pts = f.map(idx => {
      const [px, py] = project(vertices[idx]);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    }).join(' ');
    polys.push({ z: zSum / f.length, pts });
  }
  polys.sort((a, b) => a.z - b.z);
  cachedPolys = polys;
  return polys;
}

function el(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function createBody2D(container, { onZone } = {}) {
  const svg = el('svg', {
    class: 'body2d-svg',
    viewBox: '0 0 400 430',
    role: 'img',
    'aria-label': 'Карта тела',
  });

  const defs = el('defs');
  const grad = el('radialGradient', { id: 'aira-zone-glow' });
  grad.append(
    el('stop', { offset: '0%', 'stop-color': '#ff5a5a', 'stop-opacity': '1' }),
    el('stop', { offset: '32%', 'stop-color': '#ff2222', 'stop-opacity': '0.9' }),
    el('stop', { offset: '65%', 'stop-color': '#ff1424', 'stop-opacity': '0.32' }),
    el('stop', { offset: '100%', 'stop-color': '#ff0018', 'stop-opacity': '0' })
  );
  defs.appendChild(grad);
  svg.appendChild(defs);

  const meshGroup = el('g', { class: 'b2-mesh' });
  for (const p of getFrontPolys()) {
    meshGroup.appendChild(el('polygon', { points: p.pts }));
  }
  svg.appendChild(meshGroup);

  const spotsGroup = el('g', { class: 'b2-spots' });
  const spots = {};
  for (const [id, pt] of Object.entries(FRONT_ZONES)) {
    const [px, py] = project(pt);
    const g = el('g', {
      class: 'b2-spot',
      'data-zone': id,
      tabindex: '0',
      role: 'button',
      'aria-label': zoneName(id) || id,
      style: 'display:none',
    });
    g.append(
      el('circle', { class: 'b2-glow', cx: px.toFixed(1), cy: py.toFixed(1), r: '18', fill: 'url(#aira-zone-glow)' }),
      el('circle', { class: 'b2-core', cx: px.toFixed(1), cy: py.toFixed(1), r: '4.5' }),
      el('circle', { class: 'b2-hit', cx: px.toFixed(1), cy: py.toFixed(1), r: '22' })
    );
    spotsGroup.appendChild(g);
    spots[id] = g;
  }
  svg.appendChild(spotsGroup);

  const trigger = e => {
    const spot = e.target.closest('[data-zone]');
    if (spot && onZone) onZone(spot.dataset.zone);
  };
  svg.addEventListener('click', trigger);
  svg.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const spot = e.target.closest('[data-zone]');
      if (spot && onZone) { e.preventDefault(); onZone(spot.dataset.zone); }
    }
  });

  container.innerHTML = '';
  container.appendChild(svg);

  return {
    setZones(ids) {
      const active = new Set(ids);
      for (const [id, g] of Object.entries(spots)) {
        const on = active.has(id);
        g.style.display = on ? '' : 'none';
        g.setAttribute('aria-label', zoneName(id) || id);
      }
    },
    focus(id) {
      svg.classList.toggle('has-focus', !!id && !!spots[id]);
      for (const [zid, g] of Object.entries(spots)) {
        g.classList.toggle('focused', zid === id);
      }
    },
    reset() {
      svg.classList.remove('has-focus');
      for (const g of Object.values(spots)) g.classList.remove('focused');
    },
  };
}
