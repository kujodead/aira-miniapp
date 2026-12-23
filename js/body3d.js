// Каркасная 3D-фигура человека (three.js). Сама сетка строится в figure.js, без внешних моделей.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildFigure } from './figure.js';

const ZONES = { // x, высота и сторона тела; глубину находим лучом по поверхности
  head: [0, 1.735, 1], jaw: [.026, 1.632, 1], heart: [.058, 1.335, 1], lungs: [-.085, 1.355, 1],
  stomach: [0, 1.115, 1], back: [0, 1.2, -1], knee: [.108, .51, 1],
};
const ZONE_VIEW = { // азимут камеры и дистанция при фокусе
  head: [0, 0.75], jaw: [0.35, 0.62], heart: [0.15, 0.95], lungs: [-0.15, 0.95],
  stomach: [0, 0.95], back: [Math.PI, 1.0], knee: [0.3, 0.95],
};

const LINE = new THREE.LineBasicMaterial({ transparent: true });
const SOLID = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

function buildBody() {
  const fig = buildFigure();
  const body = new THREE.Group();
  const position = new THREE.Float32BufferAttribute(fig.position, 3);
  const solid = new THREE.BufferGeometry();
  solid.setAttribute('position', position);
  solid.setIndex(fig.solid);
  const mesh = new THREE.Mesh(solid, SOLID);
  mesh.userData.body = true;
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', position);
  lines.setIndex(fig.lines);
  body.add(mesh, new THREE.LineSegments(lines, LINE));
  return body;
}

function zonePositions(body) {
  const ray = new THREE.Raycaster();
  const res = {};
  for (const [id, [x, y, side]] of Object.entries(ZONES)) {
    ray.set(new THREE.Vector3(x, y, side), new THREE.Vector3(0, 0, -side));
    const hit = ray.intersectObject(body.children[0])[0];
    res[id] = [x, y, (hit ? hit.point.z : .1 * side) + .018 * side];
  }
  return res;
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

export function createBody(container, { onZone, light = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const body = buildBody();
  scene.add(body);
  const ZONE_POS = zonePositions(body);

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

  // светлая тема: серые линии по белому телу; свечение не складываем с фоном, иначе на белом его не видно
  function setTheme(isLight) {
    LINE.color.set(isLight ? 0x92929b : 0xffffff);
    LINE.opacity = isLight ? 1 : .8;
    SOLID.color.set(isLight ? 0xffffff : 0x000000);
    for (const { sp } of Object.values(spots)) {
      sp.material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      sp.material.needsUpdate = true;
    }
  }
  setTheme(light);

  let active = new Set();
  let focused = null;
  let running = true;
  let anim = null;
  const homeTarget = new THREE.Vector3(0, 0.93, 0);

  function fitDistance() {
    const a = camera.aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(1.0 / t, 0.78 / (t * a)) * 1.04;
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

  // WebGL рисует линии толщиной в один пиксель, поэтому сетку повторяем со сдвигом
  function draw() {
    renderer.autoClear = true;
    renderer.render(scene, camera);
    renderer.autoClear = false;
    const { width: w, height: h } = renderer.domElement;
    const [mesh] = body.children;
    const hidden = [mesh, ...scene.children.filter(o => o !== body && o.visible)];
    hidden.forEach(o => { o.visible = false; });
    for (const [x, y] of [[.8, 0], [0, .8]]) {
      camera.setViewOffset(w, h, x, y, w, h);
      renderer.render(scene, camera);
    }
    camera.clearViewOffset();
    hidden.forEach(o => { o.visible = true; });
  }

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
    draw();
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
    setTheme,
    resize,
  };
}
