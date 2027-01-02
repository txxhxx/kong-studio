// 테마 묶음(값 JSON + 코드 JS + 에셋)이 규격 v1에 맞는지 본다. 테마 코드는 실행하지 않는다.
// 값의 형식은 schema/theme.v1.json, 여기서는 파일끼리 맞는지와 에셋을 본다. 효과 시간·조각 수·명암비는 스튜디오의 자동 검사가 잰다.
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import { check } from './check.mjs';
import { merge } from './themes.mjs';

const schema = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../schema/theme.v1.json'), 'utf8'));
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true, strictTypes: false, strictRequired: false });
const validFull = ajv.compile(schema);
const validNameOnly = ajv.compile({ $ref: 'theme.v1.json#/$defs/nameOnly' });

export const LIMITS = { json: 100_000, code: 80_000, image: 8_000_000, sound: 1_000_000, files: 40, total: 20_000_000 };
const mb = (n) => `${(n / 1e6).toFixed(1)}MB`;

const TYPE_KO = { string: '글', number: '숫자', array: '목록', object: '묶음', boolean: 'true/false' };
function say(e) {
  const at = e.instancePath.slice(1).replaceAll('/', '.') || '맨 위', p = e.params;
  switch (e.keyword) {
    case 'required': return `${at}: ${p.missingProperty} 항목이 없음`;
    case 'dependentRequired': return `${at}: ${p.property}에는 ${p.missingProperty}도 있어야 함`;
    case 'additionalProperties': return `${at}: 모르는 항목 ${p.additionalProperty}${at === '맨 위' ? ' (이 테마만 쓰는 값은 ext에 넣기)' : ''}`;
    case 'type': return `${at}: ${[p.type].flat().map((t) => TYPE_KO[t] ?? t).join(' 또는 ')}이어야 함`;
    case 'const': return `${at}: ${JSON.stringify(p.allowedValue)}이어야 함`;
    case 'enum': return `${at}: ${p.allowedValues.join(', ')} 중 하나여야 함`;
    case 'minimum': case 'maximum': return `${at}: ${p.comparison} ${p.limit}이어야 함`;
    case 'minItems': return `${at}: ${p.limit}개 이상이어야 함`;
    case 'maxItems': return `${at}: ${p.limit}개까지`;
    case 'maxLength': return `${at}: ${p.limit}자까지`;
    case 'anyOf': return `${at}: fill과 text, dome과 text, brick 중 하나가 있어야 함`; // 키 면에만 쓴다
    case 'oneOf': return `${at}: wave, noise, sample, use 중 하나만 있어야 함`; // 소리에만 쓴다
    case 'pattern': return p.pattern.startsWith('^#') ? `${at}: 색은 #rrggbb 또는 #rrggbbaa` : p.pattern.startsWith('^assets/') ? `${at}: assets/<id>/<파일> 경로여야 함 (소문자·숫자·하이픈, ${p.pattern.includes('wav') ? 'wav' : 'png·jpg·webp'})` : `${at}: 쓸 수 없는 글자가 있거나 비어 있음`;
    default: return `${at}: ${e.message}`;
  }
}
// anyOf·oneOf의 갈래마다 나오는 '항목 없음'은 묶은 말 하나로 충분하다
const problems = (valid, v) => (valid(v) ? [] : [...new Set(valid.errors.filter((e) => !/\/(?:anyOf|oneOf)\/\d+\//.test(e.schemaPath) && e.keyword !== 'propertyNames').map(say))]);

// 형식이 맞는 값에서, 스키마로 적을 수 없는 관계를 본다
function relations(v) {
  const out = [];
  const ranges = (x, at) => {
    if (Array.isArray(x) && x.length === 2 && x.every((n) => typeof n === 'number') && x[0] > x[1]) out.push(`${at}: [최소, 최대] 순서가 바뀜`);
    else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) ranges(y, `${at}.${k}`);
  };
  const { engine, ...sounds } = v.sounds;
  ranges(v.effects, 'effects'); ranges(sounds, 'sounds');
  for (const [kind, list] of Object.entries(sounds)) if (Array.isArray(list)) for (const x of list) {
    if (x?.use && !Object.hasOwn(sounds.parts ?? {}, x.use)) out.push(`sounds.${kind}: parts에 없는 묶음 ${x.use}`);
  }
  for (const [part, list] of Object.entries(sounds.parts ?? {})) if (list.some((x) => x.use)) out.push(`sounds.parts.${part}: 묶음 안에서 다른 묶음(use)은 부를 수 없음`);
  const names = [...Object.values(v.keys).map((k) => k.brick), ...(v.letters ?? []).flat()].filter(Boolean);
  for (const n of new Set(names)) if (!Object.hasOwn(v.bricks ?? {}, n)) out.push(`bricks에 없는 색: ${n}`);
  return out;
}

function values(v, nameOnly) {
  if (nameOnly) return problems(validNameOnly, v);
  const out = problems(validFull, v);
  if (out.length) return out;
  out.push(...relations(v));
  const ios = v.overrides?.ios;
  if (ios) {
    const { overrides, ...both } = merge(v, ios);
    if (ios.effects === null) both.effects = v.effects; // 앱 코드의 전용 효과를 쓴다는 뜻
    const bad = problems(validFull, both);
    out.push(...(bad.length ? bad : relations(both).filter((x) => !out.includes(x))).map((x) => `overrides.ios를 합친 값 — ${x}`));
  }
  return out;
}

const MAGIC = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  wav: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE',
};
function files(id, assets) {
  const out = [], bytes = (a) => a.data?.length ?? a.size, total = assets.reduce((n, a) => n + bytes(a), 0);
  if (assets.length > LIMITS.files) out.push(`에셋이 ${assets.length}개 (${LIMITS.files}개까지)`);
  if (total > LIMITS.total) out.push(`에셋을 모두 더해 ${mb(total)} (${mb(LIMITS.total)}까지)`);
  for (const a of assets) {
    const { path: p, data } = a;
    const ext = /^assets\/([a-z0-9-]+)\/[a-z0-9][a-z0-9-]*\.(png|jpg|webp|wav)$/.exec(p);
    if (!ext || ext[1] !== id) { out.push(`${p}: assets/${id}/ 아래의 png·jpg·webp·wav만 쓸 수 있음 (이름은 소문자·숫자·하이픈)`); continue; }
    const max = ext[2] === 'wav' ? LIMITS.sound : LIMITS.image;
    if (bytes(a) > max) out.push(`${p}: ${mb(bytes(a))} (${mb(max)}까지)`);
    if (data && !MAGIC[ext[2]](data)) out.push(`${p}: 내용이 ${ext[2]} 파일이 아님`);
  }
  return out;
}

// 줄 주석의 //는 따옴표나 주소(http://) 뒤가 아닐 때만 지운다 (studio/memory.js와 같다)
const uncomment = (code) => code.replace(/\/\*[\s\S]*?\*\/|(^|[^:'"`])\/\/.*$/gm, '$1');
function script(id, code) {
  const out = check(code, { globals: false }), text = uncomment(code);
  const named = /KKThemes\s*\.\s*register\s*\(\s*\{\s*id\s*:\s*['"]([^'"]*)['"]/.exec(text)?.[1];
  if (named !== id) out.push(`KKThemes.register의 첫 항목은 id: '${id}'이어야 함${named == null ? '' : ` (지금 ${named})`}`);
  if (/\bassets\//.test(text)) out.push(`에셋 경로를 직접 적음. KKThemes.asset('${id}', '파일명')으로 바꾸기`);
  return out;
}
// 값과 코드가 쓰는 파일이 모두 있는지. 이름을 실행 중에 만드는 것(`…${n}.wav`)은 여기서 알 수 없다
function used(id, v, code, assets) {
  const out = [], have = new Set(assets.map((a) => a.path)), want = new Set(JSON.stringify(v).match(/assets\/[^"]+/g) ?? []);
  for (const [, theme, , file] of uncomment(code).matchAll(/KKThemes\s*\.\s*asset\(\s*['"]([^'"]*)['"]\s*,\s*(['"])([^'"]*)\2/g)) want.add(`assets/${theme}/${file}`);
  for (const p of want) {
    if (!p.startsWith(`assets/${id}/`)) out.push(`다른 테마의 에셋을 씀: ${p}`);
    else if (!have.has(p)) out.push(`없는 파일을 씀: ${p}`);
  }
  if (v.character.art !== `assets/${id}/${id}.png`) out.push(`character.art는 assets/${id}/${id}.png이어야 함`);
  return out;
}

/** json과 code는 파일의 글, assets는 [{ path: 'assets/<id>/…', data: Buffer }]. 이미 확인해 저장한 파일은 data 대신 size만 준다. nameOnly는 앱이 원본인 테마(bomb)에만 쓴다.
 *  돌려주는 값: { errors: [글], warnings: [글], values } */
export function checkPackage({ id, json, code, assets, nameOnly = false }) {
  const errors = [], warnings = [];
  if (Buffer.byteLength(json) > LIMITS.json) errors.push(`JSON이 너무 큼 (${LIMITS.json / 1000}KB까지)`);
  if (Buffer.byteLength(code) > LIMITS.code) errors.push(`JS가 너무 큼 (${LIMITS.code / 1000}KB까지)`);
  if (errors.length) return { errors, warnings };
  let v;
  try { v = JSON.parse(json); } catch (e) { return { errors: [`JSON을 읽지 못함: ${e.message}`], warnings }; }
  const shape = values(v, nameOnly);
  errors.push(...shape.map((x) => `JSON ${x}`));
  if (typeof v?.id === 'string' && v.id !== id) errors.push(`JSON id가 파일 이름과 다름: ${v.id}`);
  errors.push(...script(id, code).map((x) => `JS ${x}`), ...files(id, assets));
  if (!shape.length) {
    errors.push(...used(id, v, code, assets));
    for (const k of ['material', 'prompt']) if (!v.character[k]) warnings.push(`character.${k}가 비어 있음 (마스코트를 다시 만들 때 필요)`);
  }
  return { errors, warnings, values: v };
}

/** 저장소의 themes/<id>.*와 assets/<id>/를 묶음으로 읽는다 */
export function readPackage(root, id) {
  const dir = path.join(root, 'assets', id), text = (ext) => fs.readFileSync(path.join(root, 'themes', id + ext), 'utf8');
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !f.startsWith('.')).sort() : [];
  return { id, json: text('.json'), code: text('.js'), assets: names.map((f) => ({ path: `assets/${id}/${f}`, data: fs.readFileSync(path.join(dir, f)) })) };
}

/** 저장소의 테마를 검사한다. 앱이 원본인 테마는 themes/app-map.json으로 안다 */
export function checkRepo(root, ids) {
  const map = JSON.parse(fs.readFileSync(path.join(root, 'themes/app-map.json'), 'utf8'));
  const fromApp = new Set(map.filter((m) => m.source === 'app').map((m) => m.theme));
  return ids.map((id) => {
    try { return { id, ...checkPackage({ ...readPackage(root, id), nameOnly: fromApp.has(id) }) }; }
    catch (e) { return { id, errors: [e.code === 'ENOENT' ? `파일이 없음: ${path.relative(root, e.path)}` : e.message], warnings: [] }; }
  });
}
