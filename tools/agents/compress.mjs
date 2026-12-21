// .glb 압축: 안 쓰는 데이터 제거 → 눈에 안 띄는 삼각형 정리 → 양자화 + meshopt
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { prune, dedup, weld, meshopt, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// 모양뿐 아니라 법선(광택)과 정점 색(음영, 무늬)의 오차도 함께 재며 줄인다
function simplifyPrimitive(prim, error) {
  const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), C = prim.getAttribute('COLOR_0'), I = prim.getIndices(), n = P.getCount();
  const size = 3 + (C ? 3 : 0), attrs = new Float32Array(n * size), pos = new Float32Array(n * 3), el = [];
  for (let i = 0; i < n; i++) {
    pos.set(P.getElement(i, el).slice(0, 3), i * 3); attrs.set(N.getElement(i, el).slice(0, 3), i * size);
    if (C) attrs.set(C.getElement(i, el).slice(0, 3), i * size + 3);
  }
  const weights = C ? [0.5, 0.5, 0.5, 1, 1, 1] : [0.5, 0.5, 0.5];
  // LockBorder: 구의 이음선이 벌어져 틈이 보이는 것을 막는다
  const [out] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I.getArray()), pos, 3, attrs, size, weights, null, 0, error, ['LockBorder']);
  if (out.length >= I.getCount()) return;
  prim.setIndices(I.clone().setArray(out)); compactPrimitive(prim);
}

// bake.mjs가 구운 이미지를 이름이 같은 재질에 붙인다
function applyBakes(doc, bakes) {
  const webp = doc.createExtension(EXTTextureWebP).setRequired(true);
  for (const b of bakes) {
    const m = doc.getRoot().listMaterials().find((x) => x.getName() === b.name), tex = (k) => doc.createTexture(`${b.name} ${k}`).setImage(b[k]).setMimeType('image/webp');
    if (b.normal) m.setNormalTexture(tex('normal'));
    m.setMetallicRoughnessTexture(tex('orm')).setBaseColorTexture(tex('color'));
  }
  if (!bakes.length) webp.dispose();
}

export async function compress(bytes, { error = 0.0012, bakes = [], raw = false } = {}) {
  const doc = await io.readBinary(bytes);
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  applyBakes(doc, bakes);
  if (raw) return { bytes: await io.writeBinary(doc) };
  const baked = new Set(bakes.map((b) => b.name));
  await doc.transform(prune({ keepAttributes: false }), dedup(), weld());
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const name = p.getMaterial()?.getName();
    if (name !== 'Puff Fur' && !baked.has(name)) simplifyPrimitive(p, error); // 털 가닥은 줄이면 숱이 빠진다
  }
  await doc.transform(prune({ keepAttributes: false }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeTexcoord: 14 }));
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices().getCount() / 3;
  return { bytes: await io.writeBinary(doc), tris };
}
