// studio/agents/*.glb 를 iOS(RealityKit)용 .usdz로 변환한다. macOS의 usdcat, usdzip을 쓴다.
//   node usdz.mjs boomi                      exports/usdz/ 에 저장
//   node usdz.mjs boomi --out <폴더>         다른 폴더에 저장
// sheen과 iridescence는 UsdPreviewSurface에 없어서 빠진다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FPS = 60;
const args = process.argv.slice(2), at = args.indexOf('--out');
const OUT = path.resolve(at >= 0 ? args.splice(at, 2)[1] : path.join(HERE, '../../exports/usdz'));
if (!args.length) { console.error('사용법: node usdz.mjs <id...> [--out <폴더>]'); process.exit(1); }

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const num = (x) => String(+x.toFixed(6)), tup = (a) => `(${a.map(num).join(', ')})`, quat = ([x, y, z, w]) => tup([w, x, y, z]);
const ident = (s) => s.replace(/\W/g, '_').replace(/^(?=\d)/, '_');
const elements = (acc) => Array.from({ length: acc.getCount() }, (_, i) => acc.getElement(i, []));
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

// RealityKit은 정점 색을 그리지 않는다. 한 재질의 색들은 거의 한 평면(그라데이션 × 음영) 위에 있으므로
// 그 평면을 텍스처로 만들고 정점 색을 UV로 바꾼다. UV 보간 = 색 보간이라 이음선이 없다.
function colorPlane(colors) {
  const n = colors.length, mean = [0, 1, 2].map((k) => colors.reduce((s, c) => s + c[k], 0) / n);
  const d = colors.map((c) => c.map((x, k) => x - mean[k])), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const axis = (rows) => { // 거듭제곱법으로 가장 긴 축을 찾는다
    let v = [0.6, 0.5, 0.62];
    for (let i = 0; i < 200; i++) { const s = [0, 0, 0]; for (const r of rows) { const p = dot(r, v); s[0] += r[0] * p; s[1] += r[1] * p; s[2] += r[2] * p; } const l = Math.hypot(...s); if (l < 1e-12) return [0, 0, 0]; v = s.map((x) => x / l); }
    return v;
  };
  const a = axis(d), b = axis(d.map((r) => { const p = dot(r, a); return r.map((x, k) => x - p * a[k]); }));
  const range = (v) => { const p = d.map((r) => dot(r, v)); let lo = Infinity, hi = -Infinity; for (const x of p) { lo = Math.min(lo, x); hi = Math.max(hi, x); } const pad = Math.max((hi - lo) * 0.1, 1e-4); return [p, lo - pad, hi - lo + pad * 2]; };
  const [pa, a0, aw] = range(a), [pb, b0, bw] = range(b), S = 128, px = Buffer.alloc(S * S * 3);
  const color = (u, v) => mean.map((m, k) => m + (a0 + u * aw) * a[k] + (b0 + v * bw) * b[k]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) color((x + 0.5) / S, 1 - (y + 0.5) / S).forEach((c, k) => { px[(y * S + x) * 3 + k] = Math.round(srgb(Math.min(1, Math.max(0, c))) * 255); });
  const uv = pa.map((p, i) => [(p - a0) / aw, (pb[i] - b0) / bw]);
  const error = Math.max(...colors.map((c, i) => Math.max(...color(...uv[i]).map((x, k) => Math.abs(srgb(Math.max(0, x)) - srgb(c[k])))))) * 255;
  return { uv, error, png: sharp(px, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer() };
}

async function convert(id) {
  const doc = await io.read(path.join(HERE, '../../studio/agents', `${id}.glb`)), root = doc.getRoot();
  if (root.listTextures().length) throw new Error(`${id}: 텍스처가 있는 모델은 아직 지원하지 않는다`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'usdz-'));
  try {
    // 재질별로 정점 색을 모아 색상표를 만든다
    const uvs = new Map(), tables = new Map();
    for (const m of root.listMaterials()) {
      const prims = root.listMeshes().flatMap((x) => x.listPrimitives()).filter((p) => p.getMaterial() === m && p.getAttribute('COLOR_0'));
      if (!prims.length) continue;
      const base = m.getBaseColorFactor(), sets = prims.map((p) => elements(p.getAttribute('COLOR_0')).map((c) => [0, 1, 2].map((k) => c[k] * base[k])));
      const t = colorPlane(sets.flat()), file = `${ident(m.getName())}.png`;
      fs.writeFileSync(path.join(tmp, file), await t.png);
      let i = 0; prims.forEach((p, k) => { uvs.set(p, t.uv.slice(i, i += sets[k].length)); });
      tables.set(m, file);
      console.log(`  ${m.getName()}: 색 오차 최대 ${t.error.toFixed(1)}/255`);
    }

    const matPath = (m) => `/${id}/Materials/${ident(m.getName())}`;
    const materials = root.listMaterials().map((m) => {
      const e = m.getEmissiveFactor(), k = m.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1, coat = m.getExtension('KHR_materials_clearcoat'), p = matPath(m), tex = tables.get(m);
      return `def Material "${ident(m.getName())}" {
  token outputs:surface.connect = <${p}/Surface.outputs:surface>
  def Shader "Surface" {
    uniform token info:id = "UsdPreviewSurface"
    color3f inputs:diffuseColor${tex ? `.connect = <${p}/Color.outputs:rgb>` : ` = ${tup(m.getBaseColorFactor().slice(0, 3))}`}
    color3f inputs:emissiveColor = ${tup(e.map((x) => x * k))}
    float inputs:metallic = ${num(m.getMetallicFactor())}
    float inputs:roughness = ${num(m.getRoughnessFactor())}
    float inputs:clearcoat = ${num(coat?.getClearcoatFactor() ?? 0)}
    float inputs:clearcoatRoughness = ${num(coat?.getClearcoatRoughnessFactor() ?? 0)}
    token outputs:surface
  }${tex ? `
  def Shader "UV" {
    uniform token info:id = "UsdPrimvarReader_float2"
    string inputs:varname = "st"
    float2 outputs:result
  }
  def Shader "Color" {
    uniform token info:id = "UsdUVTexture"
    asset inputs:file = @${tex}@
    token inputs:sourceColorSpace = "sRGB"
    token inputs:wrapS = "clamp"
    token inputs:wrapT = "clamp"
    float2 inputs:st.connect = <${p}/UV.outputs:result>
    float3 outputs:rgb
  }` : ''}
}`;
    });

    const tracks = new Map(); let end = 0;
    for (const anim of root.listAnimations()) for (const c of anim.listChannels()) {
      const s = c.getSampler();
      if (s.getInterpolation() !== 'LINEAR') throw new Error(`${id}: ${s.getInterpolation()} 보간은 지원하지 않는다`);
      const times = elements(s.getInput()).map((t) => t[0]), values = elements(s.getOutput());
      end = Math.max(end, times.at(-1));
      tracks.set(c.getTargetNode(), { ...tracks.get(c.getTargetNode()), [c.getTargetPath()]: times.map((t, i) => [t * FPS, values[i]]) });
    }
    const op = (type, name, rest, keys, f) => `${type} xformOp:${name} = ${f(rest)}` + (keys ? `\n${type} xformOp:${name}.timeSamples = {\n${keys.map(([t, v]) => `  ${num(t)}: ${f(v)},`).join('\n')}\n}` : '');
    const xform = (n) => { const t = tracks.get(n) ?? {}; return [
      op('double3', 'translate', n.getTranslation(), t.translation, tup), op('quatf', 'orient', n.getRotation(), t.rotation, quat), op('float3', 'scale', n.getScale(), t.scale, tup),
      'uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:orient", "xformOp:scale"]'].join('\n'); };
    const geometry = (p, i) => {
      const P = elements(p.getAttribute('POSITION')), N = elements(p.getAttribute('NORMAL')).map((n) => { const l = Math.hypot(...n) || 1; return n.map((x) => x / l); }), I = Array.from(p.getIndices().getArray()), uv = uvs.get(p);
      const ext = [Math.min, Math.max].map((f) => tup([0, 1, 2].map((k) => P.reduce((s, q) => f(s, q[k]), P[0][k]))));
      return `def Mesh "Geometry${i}" (prepend apiSchemas = ["MaterialBindingAPI"]) {
  uniform token subdivisionScheme = "none"
  uniform bool doubleSided = ${p.getMaterial().getDoubleSided() ? 1 : 0}
  float3[] extent = [${ext.join(', ')}]
  int[] faceVertexCounts = [${Array(I.length / 3).fill(3).join(',')}]
  int[] faceVertexIndices = [${I.join(',')}]
  point3f[] points = [${P.map(tup).join(',')}]
  normal3f[] normals = [${N.map(tup).join(',')}] (interpolation = "vertex")
${uv ? `  texCoord2f[] primvars:st = [${uv.map(tup).join(',')}] (interpolation = "vertex")\n` : ''}  rel material:binding = <${matPath(p.getMaterial())}>
}`;
    };
    let unnamed = 0;
    const node = (n) => `def Xform "${ident(n.getName() || `Node${unnamed++}`)}" {\n${xform(n)}\n${(n.getMesh()?.listPrimitives() ?? []).map(geometry).join('\n')}\n${n.listChildren().map(node).join('\n')}\n}`;

    const usda = path.join(tmp, `${id}.usda`), usdc = path.join(tmp, `${id}.usdc`), out = path.join(OUT, `${id}.usdz`);
    // 1단위 = 10cm. AR 훑어보기에서 손바닥만 한 크기로 놓인다
    fs.writeFileSync(usda, `#usda 1.0
(
  defaultPrim = "${id}"
  metersPerUnit = 0.1
  upAxis = "Y"
  startTimeCode = 0
  endTimeCode = ${num(end * FPS)}
  timeCodesPerSecond = ${FPS}
  framesPerSecond = ${FPS}
)
def Xform "${id}" (kind = "component") {
def Scope "Materials" {
${materials.join('\n')}
}
${root.listScenes()[0].listChildren().map(node).join('\n')}
}
`);
    execFileSync('usdcat', [usda, '-o', usdc]);
    fs.mkdirSync(OUT, { recursive: true }); fs.rmSync(out, { force: true });
    execFileSync('usdzip', [out, path.basename(usdc), ...tables.values()], { cwd: tmp });
    console.log(`${id}: ${out} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
for (const id of args) await convert(id);
