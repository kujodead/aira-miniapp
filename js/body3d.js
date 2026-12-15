// Каркасная 3D-фигура человека (three.js), собранная из примитивов — без внешних моделей.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const ZONE_POS = {
  head: [0.0, 1.72, 0.095],
  jaw: [0.055, 1.585, 0.085],
  heart: [0.06, 1.33, 0.125],
  lungs: [-0.085, 1.37, 0.115],
  stomach: [0.0, 1.11, 0.1],
  back: [0.0, 1.22, -0.105],
  knee: [0.095, 0.47, 0.06],
};
const ZONE_VIEW = { // азимут камеры и дистанция при фокусе
  head: [0, 0.75], jaw: [0.35, 0.62], heart: [0.15, 0.95], lungs: [-0.15, 0.95],
  stomach: [0, 0.95], back: [Math.PI, 1.0], knee: [0.3, 0.95],
};

const LINE = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 });
const SOLID = new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

/** Линии сетки без диагоналей: «квадратный» каркас как на макете */
function gridLines(geo, rows, cols, closeCols = false) {
  const pos = geo.attributes.position;
  const idx = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (c + 1 < cols) idx.push(i, i + 1);
    else if (closeCols) idx.push(i, r * cols);
    if (r + 1 < rows) idx.push(i, i + cols);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pos);
  g.setIndex(idx);
  return g;
}

function part(geo, rows, cols) {
  const grp = new THREE.Group();
  const solid = new THREE.Mesh(geo, SOLID);
  solid.userData.body = true;
  grp.add(solid);
  grp.add(new THREE.LineSegments(gridLines(geo, rows, cols), LINE));
  return grp;
}

function lathe(points, segs = 24) {
  // сглаживаем профиль сплайном — сетка получается плотнее и «органичнее»
  const raw = points.map(([r, y]) => new THREE.Vector2(r, y));
  const pts = new THREE.SplineCurve(raw).getPoints(Math.round(raw.length * 2.6));
  const geo = new THREE.LatheGeometry(pts, segs);
  return part(geo, segs + 1, pts.length);
}

function sphere(r, ws = 22, hs = 16) {
  const geo = new THREE.SphereGeometry(r, ws, hs);
  return part(geo, hs + 1, ws + 1);
}

function buildBody() {
  const body = new THREE.Group();

  const torso = lathe([[0.001, 0.86], [0.12, 0.87], [0.168, 0.92], [0.176, 0.99], [0.162, 1.06], [0.146, 1.12], [0.154, 1.2],
    [0.18, 1.28], [0.196, 1.35], [0.192, 1.41], [0.165, 1.45], [0.1, 1.48], [0.056, 1.5], [0.05, 1.56], [0.001, 1.57]], 30);
  torso.scale.z = 0.62;
  body.add(torso);

  const head = sphere(0.1, 28, 22);
  head.scale.set(0.95, 1.2, 1.08);
  head.position.set(0, 1.665, 0.012);
  body.add(head);

  for (const side of [1, -1]) {
    // руки
    const shoulder = new THREE.Group();
    shoulder.position.set(0.19 * side, 1.43, 0);
    shoulder.rotation.z = 0.13 * side;
    const upper = lathe([[0.001, -0.31], [0.036, -0.3], [0.042, -0.25], [0.05, -0.14], [0.058, -0.05], [0.052, 0], [0.001, 0.03]], 16);
    upper.scale.z = 0.9;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    elbow.rotation.z = 0.05 * side;
    const fore = lathe([[0.001, -0.27], [0.027, -0.26], [0.03, -0.22], [0.042, -0.1], [0.038, -0.02], [0.001, 0.01]], 14);
    fore.scale.z = 0.85;
    elbow.add(fore);
    const hand = sphere(0.045, 12, 10);
    hand.scale.set(0.75, 1.55, 0.45);
    hand.position.y = -0.33;
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);

    // ноги
    const hip = new THREE.Group();
    hip.position.set(0.088 * side, 0.9, 0);
    hip.rotation.z = 0.025 * side;
    const thigh = lathe([[0.001, -0.42], [0.048, -0.41], [0.054, -0.36], [0.07, -0.2], [0.084, -0.06], [0.078, 0], [0.001, 0.02]], 18);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    knee.rotation.z = -0.02 * side;
    const shin = lathe([[0.001, -0.4], [0.032, -0.39], [0.036, -0.33], [0.054, -0.18], [0.05, -0.05], [0.047, 0], [0.001, 0.01]], 16);
    knee.add(shin);
    const foot = sphere(0.05, 12, 8);
    foot.scale.set(0.85, 0.55, 2.1);
    foot.position.set(0, -0.425, 0.045);
    knee.add(foot);
    hip.add(knee);
    body.add(hip);
  }
  return body;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,90,90,1)');
  grd.addColorStop(0.25, 'rgba(255,30,30,0.95)');
  grd.addColorStop(0.55, 'rgba(255,0,0,0.35)');
  grd.addColorStop(1, 'rgba(255,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBody(container, { onZone } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const body = buildBody();
  scene.add(body);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = Math.PI / 2 - 0.35;
  controls.maxPolarAngle = Math.PI / 2 + 0.2;

  // точки-зоны
  const tex = glowTexture();
  const spots = {};
  const hitTargets = [];
  for (const [id, p] of Object.entries(ZONE_POS)) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(...p);
    sp.scale.setScalar(0.1);
    sp.visible = false;
    sp.userData.zone = id;
    scene.add(sp);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(...p);
    hit.userData.zone = id;
    scene.add(hit);
    spots[id] = { sp, hit };
  }

  let active = new Set();
  let focused = null;
  let running = true;
  let anim = null;
  const homeTarget = new THREE.Vector3(0, 0.93, 0);

  function fitDistance() {
    const a = camera.aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(1.0 / t, 0.44 / (t * a)) * 1.04;
  }

  // dist может быть функцией: при возврате из зоны холст меняет размер прямо во время анимации,
  // поэтому конечная дистанция пересчитывается на каждом кадре.
  function flyTo(target, azimuth, dist, ms = 700) {
    anim = { t0: performance.now(), ms, fromT: controls.target.clone(), fromP: camera.position.clone(),
      toT: target.clone(), azimuth, dist };
  }
  const tmpP = new THREE.Vector3();
  function animEndPos(a) {
    const d = typeof a.dist === 'function' ? a.dist() : a.dist;
    return tmpP.set(Math.sin(a.azimuth) * d, 0.04 * d, Math.cos(a.azimuth) * d).add(a.toT);
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!focused && !anim) {
      const dir = camera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      dir.setLength(fitDistance());
      controls.target.copy(homeTarget);
      camera.position.copy(homeTarget).add(dir);
    }
  }
  new ResizeObserver(resize).observe(container);
  camera.position.set(0, 0.95, 4);
  controls.target.copy(homeTarget);
  resize();

  // тап по зоне
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const bodyHits = ray.intersectObject(body, true).filter(h => h.object.userData.body);
    const zoneHits = ray.intersectObjects(hitTargets, false);
    const zh = zoneHits[0];
    if (zh && (!bodyHits[0] || zh.distance <= bodyHits[0].distance + 0.02)) onZone && onZone(zh.object.userData.zone);
  });

  const clock = new THREE.Clock();
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    if (anim) {
      let k = Math.min(1, (performance.now() - anim.t0) / anim.ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      controls.target.lerpVectors(anim.fromT, anim.toT, e);
      camera.position.lerpVectors(anim.fromP, animEndPos(anim), e);
      if (k >= 1) anim = null;
    }
    for (const [id, { sp }] of Object.entries(spots)) {
      if (!sp.visible) continue;
      const base = focused === id ? 0.07 : 0.1;
      sp.scale.setScalar(base * (1 + 0.14 * Math.sin(t * 3 + id.length)));
      sp.material.opacity = focused && focused !== id ? 0.35 : 1;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  loop();

  return {
    setZones(ids) {
      active = new Set(ids);
      hitTargets.length = 0;
      for (const [id, { sp, hit }] of Object.entries(spots)) {
        sp.visible = active.has(id);
        if (sp.visible) hitTargets.push(hit);
      }
    },
    focus(id) {
      focused = id;
      const [az, dist] = ZONE_VIEW[id] || [0, 1];
      const p = new THREE.Vector3(...ZONE_POS[id]);
      flyTo(new THREE.Vector3(p.x * 0.6, p.y, 0), az, dist);
    },
    reset() {
      focused = null;
      flyTo(homeTarget, 0, fitDistance, 750);
    },
    setActive(on) {
      if (on && !running) { running = true; clock.getDelta(); loop(); }
      if (!on) running = false;
    },
    resize,
  };
}
