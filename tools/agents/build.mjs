// 캐릭터를 코드로 모델링해 .glb로 내보낸다.
//   npm run build               전체를 압축해 studio/agents/ 에 저장
//   node build.mjs dot gem      일부만
//   node build.mjs --raw        압축하지 않은 원본을 exports/agents/ 에 저장 (Blender 등에서 편집할 때)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import agents from './agents.mjs';
import keykong from './keykong.mjs';
import { compress } from './compress.mjs';
import { bake } from './bake.mjs';

// GLTFExporter가 쓰는 브라우저 API를 Node에서 대신한다
globalThis.FileReader ??= class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
};
const args = process.argv.slice(2), raw = args.includes('--raw'), only = args.filter((a) => a !== '--raw');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), raw ? '../../exports/agents' : '../../studio/agents');
fs.mkdirSync(OUT, { recursive: true });

let before = 0, after = 0;
const kb = (n) => `${Math.round(n / 1024)} KB`;
for (const [id, make] of Object.entries({ ...agents, ...keykong })) {
  if (only.length && !only.includes(id)) continue;
  const { root, clips, dur } = make();
  const bakes = await bake(root);
  const src = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true, animations: [new THREE.AnimationClip('Idle', dur, clips)] }));
  const { bytes, tris } = await compress(src, { bakes, raw });
  fs.writeFileSync(path.join(OUT, `${id}.glb`), bytes);
  before += src.length; after += bytes.length;
  console.log(id.padEnd(8), raw ? kb(bytes.length) : `${kb(src.length)} → ${kb(bytes.length)}, ${Math.round(tris).toLocaleString()} tris`);
}
console.log('합계', raw ? kb(after) : `${kb(before)} → ${kb(after)}`);
