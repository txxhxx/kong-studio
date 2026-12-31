// 규격 검사가 잘못된 묶음을 걸러내는지: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { checkPackage, checkRepo, readPackage } from './package.mjs';
import { themeIds } from './themes.mjs';

const ROOT = path.join(import.meta.dirname, '..');
const pack = (id = 'daisy') => readPackage(ROOT, id);
// 값을 고친 묶음의 위반
const after = (edit, id) => { const p = pack(id), v = JSON.parse(p.json); edit(v); return checkPackage({ ...p, json: JSON.stringify(v) }).errors.join('\n'); };
const code = (js) => checkPackage({ ...pack(), code: js }).errors.join('\n');

test('저장소의 테마는 모두 통과한다', () => {
  for (const r of checkRepo(ROOT, themeIds(path.join(ROOT, 'themes')))) assert.deepEqual(r.errors, [], r.id);
});

test('새 테마의 틀은 통과한다', () => {
  const dir = path.join(ROOT, '.claude/skills/keykong-theme'), read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const art = { path: 'assets/my-theme/my-theme.png', data: pack().assets[0].data };
  assert.deepEqual(checkPackage({ id: 'my-theme', json: read('theme.template.json'), code: read('theme.template.js'), assets: [art] }).errors, []);
  // 제작자 안내(studio/guide.js)는 id만 바꿔서 준다
  const start = (f) => read(f).replaceAll('my-theme', 'lemon-tea');
  assert.deepEqual(checkPackage({ id: 'lemon-tea', json: start('theme.template.json'), code: start('theme.template.js'), assets: [{ ...art, path: 'assets/lemon-tea/lemon-tea.png' }] }).errors, []);
});

test('값의 형식', () => {
  assert.match(after((v) => { delete v.schemaVersion; }), /schemaVersion 항목이 없음/);
  assert.match(after((v) => { v.schemaVersion = 2; }), /schemaVersion: 1이어야 함/);
  assert.match(after((v) => { v.petals = 3; }), /모르는 항목 petals.*ext/);
  assert.match(after((v) => { v.colors.board = 'red'; }), /colors\.board: 색은 #rrggbb/);
  assert.match(after((v) => { v.keys.key.fill[0] = 'red'; }), /keys\.key\.fill\.0: 색은 #rrggbb/);
  assert.match(after((v) => { delete v.keys.ret.text; }), /keys\.ret: fill과 text/);
  assert.match(after((v) => { v.effects.tap.dur = '500'; }), /effects\.tap\.dur: 숫자 또는 목록/);
  assert.match(after((v) => { v.effects.tap.dur = [1]; }), /effects\.tap\.dur: 2개 이상/);
  assert.match(after((v) => { delete v.sounds.letter[0].dur; }), /sounds\.letter\.0: wave에는 dur도/);
  assert.equal(after((v) => { v.ext = { anything: [1, 'a'] }; }), '');
  // 이름만 있는 JSON은 앱이 원본인 테마에만 쓴다
  assert.match(checkPackage(pack('bomb')).errors.join('\n'), /colors 항목이 없음/);
});

test('값끼리의 관계', () => {
  assert.match(after((v) => { v.effects.tap.dur = [550, 460]; }), /순서가 바뀜/);
  assert.match(after((v) => { v.sounds.letter = [{ use: 'nope' }]; }), /parts에 없는 묶음 nope/);
  assert.match(after((v) => { v.keys.key.brick = 'pink'; }, 'lego'), /bricks에 없는 색: pink/);
  assert.match(after((v) => { v.overrides.ios.colors = { board: 'x' }; }), /overrides\.ios를 합친 값.*colors\.board/);
});

test('에셋', () => {
  const p = pack(), [art] = p.assets, errors = (assets) => checkPackage({ ...p, assets }).errors.join('\n');
  assert.match(errors([]), /없는 파일을 씀: assets\/daisy\/daisy\.png/);
  assert.match(errors([{ ...art, data: Buffer.from('<svg onload=alert(1)>') }]), /내용이 png 파일이 아님/);
  for (const bad of ['assets/daisy/a.svg', 'assets/daisy/../lego/a.png', 'assets/lego/a.png', 'assets/daisy/A b.png']) assert.match(errors([art, { ...art, path: bad }]), /아래의 png·jpg·webp·wav만/);
  assert.match(errors([{ ...art, data: Buffer.concat([art.data, Buffer.alloc(8e6)]) }]), /8\.0MB까지/);
  assert.match(after((v) => { v.sounds.letter = [{ sample: 'assets/lego/x.wav', vol: 1 }]; }), /다른 테마의 에셋/);
});

test('코드', () => {
  const ok = pack().code;
  assert.match(code(ok.replace("id: 'daisy'", "id: 'lego'")), /id: 'daisy'이어야 함 \(지금 lego\)/);
  assert.match(code(`${ok}\nconst a = 'assets/daisy/daisy.png';`), /에셋 경로를 직접 적음/);
  assert.match(code(`${ok}\nKKThemes.asset('daisy', 'none.webp');`), /없는 파일을 씀: assets\/daisy\/none\.webp/);
  assert.match(code(`${ok}\nfetch('/api/key');`), /네트워크/);
  assert.match(code(`${ok}\n(`), /문법 오류/);
  assert.equal(code(`${ok}\n// assets/daisy/daisy.png 설명`), '');
});

test('KKThemes.asset은 알려 준 주소로 바꾼다', () => {
  const sb = vm.createContext({ document: { createElement: () => ({}), head: { appendChild() {} } }, console });
  sb.window = sb;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'studio/_core.js'), 'utf8'), sb);
  assert.equal(sb.KKThemes.asset('daisy', 'daisy.png'), 'assets/daisy/daisy.png');
  sb.KKThemes.mapAssets({ 'assets/daisy/daisy.png': 'blob:x' });
  assert.equal(sb.KKThemes.asset('daisy', 'daisy.png'), 'blob:x');
  assert.equal(sb.KKThemes.resolve('blob:x'), 'blob:x');
  sb.KKThemes.define(JSON.parse(pack().json));
  vm.runInContext(pack().code, sb);
  assert.equal(sb.KKThemes.get('daisy').character.art, 'blob:x');
});
