// 3D agents 뷰어: studio/agents/*.glb 를 한 캔버스에 렌더링한다. 화면을 스크롤하면 카메라가 따라 내려간다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// turn: 기본 방향, y: 줄 맞춤 보정, mid: 크게 볼 때의 세로 중심, size: 크게 볼 때의 높이
const AGENTS = [
  { id: 'puff', name: 'Puff', y: 0, mid: 0, size: 2.6 },
  { id: 'bun', name: 'Bun', turn: -0.1, y: 0, mid: 0.4, size: 2.8 },
  { id: 'byte', name: 'Byte', turn: -0.24, y: 0.22, mid: 0, size: 2.4 },
  { id: 'apple', name: 'Apple', y: -0.2, mid: 0.2, size: 2.8 },
  { id: 'inky', name: 'Inky', y: 0.3, mid: -0.25, size: 2.5 },
  // KeyKong
  { id: 'dot', name: 'Dot', y: 0, mid: 0, size: 2.8 },
  { id: 'ming', name: 'Ming', y: 0, mid: 0, size: 2.4 },
  { id: 'gem', name: 'Gem', y: 0.1, mid: -0.15, size: 2.3 },
  { id: 'boomi', name: 'Boomi', y: -0.05, mid: 0.2, size: 2.8 },
  { id: 'slug', name: 'Slug', turn: -0.12, y: 0, mid: 0, size: 2.6 },
  { id: 'dew', name: 'Dew', y: 0, mid: 0, size: 2.5 },
  { id: 'bullion', name: 'Bullion', turn: -0.18, y: -0.2, mid: 0, size: 2.2 },
  { id: 'brick', name: 'Brick', turn: -0.42, y: 0, mid: 0, size: 2.6 },
  { id: 'volt', name: 'Volt', y: -0.1, mid: 0.2, size: 3 },
  { id: 'pop', name: 'Pop', y: -0.1, mid: 0.1, size: 2.4 },
];
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FOV = 17, GAP = 3.17, ROW = 4.3;
let W = 1, H = 1; // 스크롤바를 뺀 화면 크기

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#030304');
const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);

// 조명: 금속과 렌즈에 비칠 소프트박스 스튜디오를 환경맵으로 굽는다
function studio() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#49515e', side: THREE.BackSide }));
  s.add(room);
  const panel = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel('#fff6ea', 7, 7, 5, -6, 8, 6);
  panel('#dfe9ff', 5, 2, 9, 10, 2, 1);
  panel('#cfd8ff', 3.5, 9, 2, 2, 8, -7);
  panel('#d3dcea', 1.0, 18, 13, 0, 0, 15); // 정면 채움: 금속 몸통이 검게 꺼지지 않게
  panel('#ffe6cf', 1.6, 10, 3, 0, -9, 4);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture;
  pm.dispose(); return t;
}
scene.environment = studio();
scene.environmentIntensity = 0.75;
const key = new THREE.DirectionalLight('#fff1e6', 2.5);
key.position.set(-5, 9, 12); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 5; key.shadow.normalBias = 0.03; key.shadow.bias = -0.0005;
const rim = new THREE.DirectionalLight('#b9c4ff', 1.4); rim.position.set(9, 4, -6);
scene.add(key, key.target, rim);

const items = AGENTS.map((a, i) => {
  const holder = new THREE.Group(); scene.add(holder);
  const label = document.createElement('button');
  label.className = 'label'; label.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${a.name}`;
  label.addEventListener('click', () => select(i)); $('labels').append(label);
  return { ...a, holder, label, home: new THREE.Vector3(), labelY: 0, show: 0, ready: false, yaw: 0, pitch: 0, spin: 0, tilt: 0 };
});

let current = -1, topY = 0, unit = 1; // topY: 문서 맨 위의 월드 y, unit: 1px의 월드 길이
const target = { x: 0, y: 0, z: 40 }, cam = { x: 0, y: 0, z: 40 };
function select(i, push = true) {
  const from = current;
  current = i;
  document.documentElement.classList.toggle('focus', i >= 0);
  if (i >= 0) {
    const a = items[i]; a.spin = a.tilt = 0;
    $('name').textContent = a.name; $('download').href = `agents/${a.id}.glb`; $('download').download = `${a.id}.glb`;
    if (from < 0) $('back').focus({ preventScroll: true });
  } else if (from >= 0) {
    // 보던 캐릭터가 화면 밖이면 그 줄로 스크롤해 돌아간다
    const y = (topY - items[from].home.y) / unit;
    if (y < scrollY + 120 || y > scrollY + H - 160) scrollTo(0, y - H / 2);
    items[from].label.focus({ preventScroll: true });
  }
  if (push) history.replaceState(null, '', i >= 0 ? `#${items[i].id}` : location.pathname);
  frame();
}
function frame() { // 화면 비율에 맞춰 카메라 거리와 배치를 정한다
  const tan = Math.tan(FOV * Math.PI / 360), cols = W >= 900 ? 5 : W >= 560 ? 3 : 2, last = items.length - 1;
  const gap = cols === 2 ? 3 : GAP, view = cols === 2 ? 6.6 : cols * GAP + 1.35, rows = Math.ceil(items.length / cols), title = document.querySelector('h1');
  unit = view / W;
  topY = (title.offsetTop + title.offsetHeight) * unit + 2.35;
  items.forEach((a, i) => {
    const row = Math.floor(i / cols), alone = i === last && items.length % cols === 1;
    a.home.set(alone ? 0 : (i % cols - (cols - 1) / 2) * gap, a.y - row * ROW, 0);
    a.labelY = -row * ROW - 2;
  });
  $('space').style.height = `${Math.ceil((topY + (rows - 1) * ROW + 2.9) / unit)}px`;
  if (current >= 0) { const a = items[current]; Object.assign(target, { x: a.home.x, y: a.home.y + a.mid - 0.12, z: Math.max(a.size * 0.8 / tan, 1.8 / tan / (W / H)) }); }
  else Object.assign(target, { x: 0, y: topY - (scrollY + H / 2) * unit, z: view / 2 / tan / (W / H) });
  Object.assign(key.shadow.camera, { left: -view / 2 - 0.5, right: view / 2 + 0.5, top: view / 2 * H / W + 2, bottom: -view / 2 * H / W - 2 }); key.shadow.camera.updateProjectionMatrix();
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  W = document.documentElement.clientWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  frame(); Object.assign(cam, target);
}
addEventListener('resize', resize);
addEventListener('scroll', () => { // 스크롤은 문서와 1:1로 붙어 움직여야 제목과 어긋나지 않는다
  if (current >= 0) return;
  const before = target.y; frame(); cam.y += target.y - before;
}, { passive: true });

// 입력: 시선 따라가기, 클릭으로 고르기, 크게 볼 때 드래그로 돌리기
const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), canvas = $('view');
let active = false, drag = null;
addEventListener('pointermove', (e) => {
  pointer.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); active = true;
  if (drag) {
    if (current >= 0) { const a = items[current]; a.spin += (e.clientX - drag.x) * 0.01; a.tilt = THREE.MathUtils.clamp(a.tilt + (e.clientY - drag.y) * 0.008, -1.2, 1.2); }
    drag.x = e.clientX; drag.y = e.clientY;
  } else if (e.target === canvas) canvas.style.cursor = current >= 0 ? 'grab' : hit() >= 0 ? 'pointer' : 'default';
});
document.documentElement.addEventListener('pointerleave', () => { active = false; });
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; canvas.setPointerCapture(e.pointerId); if (current >= 0) canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointerup', (e) => {
  const click = drag && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6; drag = null;
  pointer.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2);
  if (current >= 0) canvas.style.cursor = 'grab'; else if (click) { const i = hit(); if (i >= 0) select(i); }
  if (e.pointerType !== 'mouse') active = false;
});
canvas.addEventListener('pointercancel', () => { drag = null; active = false; });
const ball = new THREE.Sphere(), at = new THREE.Vector3();
function hit() { // 털 메시를 직접 검사하면 느리므로 감싸는 구로 판정한다
  ray.setFromCamera(pointer, camera);
  return items.findIndex((a) => ray.ray.intersectSphere(ball.set(at.copy(a.home).setY(a.home.y + a.mid * 0.6), 1.35), at));
}
const step = (d) => select((current + d + items.length) % items.length);
$('back').onclick = () => select(-1); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('keydown', (e) => { if (current < 0) return; if (e.key === 'Escape') select(-1); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

const clock = new THREE.Timer(), v = new THREE.Vector3();
function tick(ms) {
  clock.update(ms);
  const dt = Math.min(clock.getDelta(), 0.05), ease = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
  for (const k of ['x', 'y', 'z']) cam[k] += (target[k] - cam[k]) * ease;
  camera.position.set(cam.x, cam.y, cam.z); camera.updateMatrixWorld();
  const halfH = Math.tan(FOV * Math.PI / 360) * cam.z, halfW = halfH * camera.aspect;
  key.position.set(-5, cam.y + 9, 12); key.target.position.set(0, cam.y, 0); rim.position.y = cam.y + 4; rim.target.position.y = cam.y; rim.target.updateMatrixWorld();
  items.forEach((a, i) => {
    a.show += ((a.ready && (current < 0 || current === i) ? 1 : 0) - a.show) * ease;
    // 화면 밖 캐릭터는 그리지도 움직이지도 않는다
    const near = Math.abs(a.home.y - cam.y) < halfH + 2;
    a.label.style.visibility = near && current < 0 ? '' : 'hidden';
    a.holder.visible = near && a.show > 0.01;
    if (!near) return;
    a.holder.scale.setScalar(Math.max(a.show, 0.001)); a.holder.position.copy(a.home);
    // 커서가 있는 쪽을 바라본다
    const look = active && !calm.matches && !drag;
    const dx = look ? cam.x + pointer.x * halfW - a.home.x : 0, dy = look ? cam.y + pointer.y * halfH - a.home.y : 0;
    a.yaw += (Math.atan2(dx, 7) * 0.8 - a.yaw) * ease; a.pitch += (-Math.atan2(dy, 7) * 0.7 - a.pitch) * ease;
    if (current !== i) { a.spin += (0 - a.spin) * ease; a.tilt += (0 - a.tilt) * ease; }
    const face = Math.atan2(cam.x - a.home.x, cam.z); // 줄 끝에서도 카메라를 정면으로 본다
    a.holder.rotation.set(a.pitch + a.tilt, a.yaw + a.spin + face + (a.turn ?? 0), 0);
    if (!calm.matches) a.mixer?.update(dt);
    v.set(a.home.x, a.labelY, 0).project(camera);
    a.label.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * H}px) translate(-50%, -50%)`;
  });
  renderer.render(scene, camera);
}

resize();
renderer.setAnimationLoop(tick);
const start = items.findIndex((a) => `#${a.id}` === location.hash);
if (start >= 0) { select(start, false); Object.assign(cam, target); }
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const results = await Promise.allSettled(items.map(async (a, i) => {
  const { scene: model, animations } = await loader.loadAsync(`agents/${a.id}.glb`);
  model.traverse((o) => { if (o.isMesh) { const fur = o.name.startsWith('Fur'); o.castShadow = !fur; o.receiveShadow = !fur && !o.name.startsWith('Skin'); } });
  a.holder.add(model);
  a.mixer = new THREE.AnimationMixer(model);
  for (const c of animations) a.mixer.clipAction(c).play();
  a.mixer.setTime(i * 0.7); // 모두 같은 박자로 움직이지 않게
  a.ready = true;
}));
const failed = items.filter((_, i) => results[i].status === 'rejected');
results.forEach((r) => r.reason && console.error(r.reason));
$('status').textContent = failed.length ? `${failed.map((a) => a.name).join(', ')} 모델을 불러오지 못했습니다. 새로고침해 주세요.` : '';
