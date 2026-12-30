// 3D agents 뷰어: studio/agents/*.glb 를 한 캔버스에 렌더링한다. 좌우로 도는 캐러셀이고, 가운데 캐릭터를 누르면 크게 본다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// turn: 기본 방향, mid: 세로 중심, size: 크게 볼 때의 높이
const AGENTS = [
  { id: 'puff', name: 'Puff', mid: 0, size: 2.6 },
  { id: 'bun', name: 'Bun', turn: -0.1, mid: 0.4, size: 2.8 },
  { id: 'byte', name: 'Byte', turn: -0.24, mid: 0, size: 2.4 },
  { id: 'apple', name: 'Apple', mid: 0.2, size: 2.8 },
  { id: 'inky', name: 'Inky', mid: -0.25, size: 2.5 },
  // KeyKong
  { id: 'dot', name: 'Dot', mid: 0, size: 2.8 },
  { id: 'ming', name: 'Ming', mid: 0, size: 2.4 },
  { id: 'gem', name: 'Gem', mid: -0.15, size: 2.3 },
  { id: 'boomi', name: 'Boomi', mid: 0.2, size: 2.8 },
  { id: 'slug', name: 'Slug', turn: -0.12, mid: 0, size: 2.6 },
  { id: 'dew', name: 'Glass', mid: 0, size: 2.5 },
  { id: 'bullion', name: 'Bullion', turn: -0.18, mid: 0, size: 2.2 },
  { id: 'brick', name: 'Brick', turn: -0.42, mid: 0, size: 2.6 },
  { id: 'volt', name: 'Volt', mid: 0.2, size: 3 },
  { id: 'pop', name: 'Pop', mid: 0.1, size: 2.4 },
];
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FOV = 17, SIDE = 0.62; // SIDE: 옆 캐릭터의 크기
let W = 1, H = 1;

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
  label.addEventListener('click', () => pick(i)); $('labels').append(label);
  return { ...a, holder, label, off: 0, show: 0, ready: false, yaw: 0, pitch: 0, spin: 0, tilt: 0 };
});

// pos: 지금 가운데 있는 자리(소수), goal: 멈출 자리. 끝없이 돌기 때문에 범위를 두지 않는다
let current = -1, pos = 0, goal = 0, gap = 2.95, unit = 1; // unit: 1px의 월드 길이
const N = items.length, target = { y: 0, z: 40 }, cam = { y: 0, z: 40 };
const front = () => ((Math.round(goal) % N) + N) % N;
const around = (d) => d - Math.round(d / N) * N; // 가까운 쪽으로 도는 거리
function go(i) { goal = Math.round(goal) + around(i - front()); count(); }
function count() { $('name').textContent = current >= 0 ? items[current].name : `${front() + 1} / ${N}`; }
const pick = (i) => (i === front() ? select(i) : go(i));
function select(i, push = true) {
  const from = current;
  current = i;
  document.documentElement.classList.toggle('focus', i >= 0);
  if (i >= 0) {
    const a = items[i]; a.spin = a.tilt = 0; go(i);
    $('download').href = `agents/${a.id}.glb`; $('download').download = `${a.id}.glb`;
    if (from < 0) $('back').focus({ preventScroll: true });
  } else if (from >= 0) { items[from].label.style.visibility = ''; items[from].label.focus({ preventScroll: true }); }
  count();
  if (push) history.replaceState(null, '', i >= 0 ? `#${items[i].id}` : location.pathname);
  frame();
}
function frame() { // 화면 비율에 맞춰 카메라 거리와 간격을 정한다
  const tan = Math.tan(FOV * Math.PI / 360), aspect = W / H, narrow = W < 560;
  const halfH = Math.max(2.9, (narrow ? 1.95 : 2.6) / aspect), halfW = halfH * aspect;
  gap = narrow ? 2.3 : 2.95; unit = halfH * 2 / H;
  if (current >= 0) Object.assign(target, { y: -0.12, z: Math.max(items[current].size * 0.8 / tan, 1.8 / tan / aspect) });
  else Object.assign(target, { y: 0, z: halfH / tan });
  Object.assign(key.shadow.camera, { left: -halfW - 1, right: halfW + 1, top: 3, bottom: -3 }); key.shadow.camera.updateProjectionMatrix();
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  W = document.documentElement.clientWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  frame(); Object.assign(cam, target);
}
addEventListener('resize', resize);
addEventListener('wheel', (e) => { // 휠과 트랙패드: 움직인 만큼 돌다가 멈추면 가던 쪽 캐릭터에 맞춘다
  if (e.ctrlKey) return;
  e.preventDefault(); if (current >= 0) return;
  const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 33 : 1);
  goal += THREE.MathUtils.clamp(d / 300, -0.5, 0.5); count();
  clearTimeout(wheel); wheel = setTimeout(() => settle(d), 140);
}, { passive: false });
let wheel = 0;
function settle(dir) { goal = dir > 0 ? Math.ceil(goal - 0.12) : Math.floor(goal + 0.12); count(); }

// 입력: 시선 따라가기, 드래그로 넘기기, 클릭으로 고르기, 크게 볼 때 드래그로 돌리기
const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), canvas = $('view');
let active = false, drag = null;
addEventListener('pointermove', (e) => {
  pointer.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); active = true;
  if (drag) {
    if (current >= 0) { const a = items[current]; a.spin += (e.clientX - drag.x) * 0.01; a.tilt = THREE.MathUtils.clamp(a.tilt + (e.clientY - drag.y) * 0.008, -1.2, 1.2); }
    else { const d = (drag.x - e.clientX) * unit / gap; goal += d; pos = goal; drag.v = drag.v * 0.6 + d * 0.4; drag.t = e.timeStamp; count(); }
    drag.x = e.clientX; drag.y = e.clientY;
  } else if (e.target === canvas) canvas.style.cursor = current >= 0 ? 'grab' : hit() >= 0 ? 'pointer' : 'grab';
});
document.documentElement.addEventListener('pointerleave', () => { active = false; });
canvas.addEventListener('pointerdown', (e) => { clearTimeout(wheel); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, v: 0, t: 0, from: Math.round(goal) }; if (current < 0) goal = pos; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag, click = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6; drag = null;
  pointer.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2);
  canvas.style.cursor = 'grab';
  if (current < 0) {
    if (click) { goal = d.from; const i = hit(); if (i >= 0) pick(i); }
    else { // 튕기면 관성만큼 더 가고, 조금만 끌어도 다음으로 넘어간다
      if (e.timeStamp - d.t < 80) goal += THREE.MathUtils.clamp(d.v * 8, -2, 2);
      if (Math.abs(goal - d.from) < 1) settle(goal - d.from); else goal = Math.round(goal);
    }
    count();
  }
  if (e.pointerType !== 'mouse') active = false;
});
canvas.addEventListener('pointercancel', () => { drag = null; active = false; goal = Math.round(goal); count(); });
const ball = new THREE.Sphere(), at = new THREE.Vector3();
function hit() { // 털 메시를 직접 검사하면 느리므로 감싸는 구로 판정한다
  ray.setFromCamera(pointer, camera);
  let best = -1;
  items.forEach((a, i) => { if (a.holder.visible && ray.ray.intersectSphere(ball.set(at.set(a.holder.position.x, 0, 0), 1.35 * a.holder.scale.x), at) && (best < 0 || Math.abs(a.off) < Math.abs(items[best].off))) best = i; });
  return best;
}
function step(d) { if (current >= 0) select((current + d + N) % N); else { goal = Math.round(goal) + d; count(); } }
$('back').onclick = () => select(-1); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && current >= 0) select(-1); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

const clock = new THREE.Timer(), v = new THREE.Vector3();
function tick(ms) {
  clock.update(ms);
  const dt = Math.min(clock.getDelta(), 0.05), ease = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
  pos += (goal - pos) * ease;
  for (const k of ['y', 'z']) cam[k] += (target[k] - cam[k]) * ease;
  camera.position.set(0, cam.y, cam.z); camera.updateMatrixWorld();
  const halfH = Math.tan(FOV * Math.PI / 360) * cam.z, halfW = halfH * camera.aspect;
  items.forEach((a, i) => {
    a.show += ((a.ready && (current < 0 || current === i) ? 1 : 0) - a.show) * ease;
    a.off = around(i - pos);
    const far = Math.abs(a.off), t = Math.min(far, 1), size = THREE.MathUtils.lerp(1, SIDE, t * t * (3 - 2 * t));
    const x = Math.sign(a.off) * (t * gap + Math.max(far - 1, 0) * gap * 0.74), y = -a.mid * size;
    // 화면 밖 캐릭터는 그리지도 움직이지도 않는다
    const near = Math.abs(x) < halfW + 1.2;
    a.label.style.visibility = near && current < 0 ? '' : 'hidden';
    a.holder.visible = near && a.show > 0.01;
    if (!near) return;
    a.holder.scale.setScalar(Math.max(a.show * size, 0.001)); a.holder.position.set(x, y, 0);
    // 커서가 있는 쪽을 바라본다
    const look = active && !calm.matches && !drag;
    const dx = look ? pointer.x * halfW - x : 0, dy = look ? cam.y + pointer.y * halfH : 0;
    a.yaw += (Math.atan2(dx, 7) * 0.8 - a.yaw) * ease; a.pitch += (-Math.atan2(dy, 7) * 0.7 - a.pitch) * ease;
    if (current !== i) { a.spin += (0 - a.spin) * ease; a.tilt += (0 - a.tilt) * ease; }
    const face = Math.atan2(-x, cam.z); // 옆에서도 카메라를 정면으로 본다
    a.holder.rotation.set(a.pitch + a.tilt, a.yaw + a.spin + face + (a.turn ?? 0), 0);
    if (!calm.matches) a.mixer?.update(dt);
    v.set(x, THREE.MathUtils.lerp(-1.75, -1.25, t), 0).project(camera);
    a.label.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * H}px) translate(-50%, -50%)`;
    a.label.style.opacity = 1 - 0.35 * t;
  });
  renderer.render(scene, camera);
}

resize(); count();
renderer.setAnimationLoop(tick);
const start = items.findIndex((a) => `#${a.id}` === location.hash);
if (start >= 0) { select(start, false); pos = goal; Object.assign(cam, target); }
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
