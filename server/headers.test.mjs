// 격리 미리보기의 울타리가 빠지거나 느슨해지지 않았는지 본다: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PREVIEW_CSP } from './headers.mjs';

const read = (f) => fs.readFileSync(path.join(import.meta.dirname, '..', f), 'utf8');

test('배포판과 로컬 서버가 같은 CSP를 보내고, 화면 안에도 같은 규칙이 있다', () => {
  const rule = JSON.parse(read('vercel.json')).headers.find((h) => h.source === '/preview.html');
  assert.equal(rule.headers.find((h) => h.key === 'Content-Security-Policy').value, PREVIEW_CSP);
  const inside = PREVIEW_CSP.split('; ').filter((d) => !/^(sandbox|frame-ancestors)/.test(d)).join('; ');
  assert.ok(read('studio/preview.html').includes(`content="${inside}"`));
});

test('출처를 되돌리거나 우리 서버에 닿게 하는 값이 없다', () => {
  assert.match(PREVIEW_CSP, /(^|; )sandbox allow-scripts$/);
  assert.match(PREVIEW_CSP, /^default-src 'none'/);
  assert.match(PREVIEW_CSP, /connect-src data: blob:;/);
  assert.match(read('studio/preview-host.js'), /setAttribute\('sandbox', 'allow-scripts'\)/);
});

test('미리보기를 여는 화면은 iframe이 다른 사이트로 옮겨 가지 못하게 한다', () => {
  for (const f of ['studio/index.html', 'studio/themes.html', 'studio/work.html']) {
    const html = read(f);
    assert.ok(html.includes('preview-host.js'), f);
    assert.match(html, /http-equiv="Content-Security-Policy" content="[^"]*frame-src 'self'[;"]/, f);
  }
});

test('스튜디오 화면은 받은 코드를 직접 실행하지 않는다', () => {
  for (const f of ['studio/index.html', 'studio/themes.js', 'studio/work.js', 'studio/parts.js', 'studio/preview-host.js']) assert.doesNotMatch(read(f), /new Function|\beval\(/, f);
});
