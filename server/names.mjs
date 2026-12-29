// POST /api/names — 테마의 언어별 이름을 themes/<id>.json에 적는다.
// 파일을 고치는 일이라 로컬 서버(server.mjs)에만 있다. api/에 두지 않아 배포판에는 올라가지 않는다.
// 요청: { id, names: { ko, en, ja, … } }. ko와 en은 character.name·en, 나머지는 character.names에 적고, 비우면 지운다.
import fs from 'node:fs';
import path from 'node:path';
import { foreign } from './key.mjs';

const DIR = path.join(import.meta.dirname, '..', 'themes');
// 화면의 LANGS(studio/index.html)와 같은 목록
const EXTRA = ['ja', 'zh-Hans', 'zh-Hant', 'es', 'fr', 'de', 'pt-BR'];
const bad = (status, message) => Response.json({ message }, { status });

/** JSON 글에서 character 묶음만 다시 쓴다. 나머지 줄은 손으로 맞춘 모양 그대로 둔다. */
export function setNames(text, names) {
  const { character } = JSON.parse(text);
  const next = { ...character, name: names.ko, en: names.en };
  const extra = Object.fromEntries(EXTRA.filter((k) => names[k]).map((k) => [k, names[k]]));
  delete next.names;
  // 묶음이 한 줄인 파일(밍)은 한 줄로, 여러 줄인 파일은 항목마다 한 줄로 쓴다
  const block = /^  "character": \{(?:\n[\s\S]*?\n  \}|.*\})/m;
  const found = text.match(block)?.[0];
  if (!found) throw new Error('character 묶음을 찾지 못했어요.');
  const flat = (o) => `{ ${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')} }`;
  const entries = Object.entries(next).flatMap(([k, v]) => (k === 'en' && Object.keys(extra).length ? [[k, v], ['names', extra]] : [[k, v]]));
  const pairs = entries.map(([k, v]) => `${JSON.stringify(k)}: ${k === 'names' ? flat(v) : JSON.stringify(v)}`);
  const body = found.includes('\n') ? `{\n    ${pairs.join(',\n    ')}\n  }` : `{ ${pairs.join(', ')} }`;
  const out = text.replace(block, () => `  "character": ${body}`);
  JSON.parse(out);
  return { text: out, character: JSON.parse(out).character };
}

export async function POST(request) {
  // 다른 사이트가 보낸 요청과, 다른 주소 이름으로 이 서버를 부르는 요청(DNS 리바인딩)은 받지 않는다
  const host = (request.headers.get('host') || '').replace(/:\d+$/, '');
  if (foreign(request) || !['localhost', '127.0.0.1'].includes(host)) return bad(403, '스튜디오 화면에서 보낸 요청만 받아요.');
  let body;
  try { body = await request.json(); } catch { return bad(400, '요청 형식이 맞지 않아요.'); }
  const { id, names } = body ?? {};
  if (typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !names || typeof names !== 'object') return bad(400, '요청 형식이 맞지 않아요.');
  const clean = {};
  for (const lang of ['ko', 'en', ...EXTRA]) {
    const v = names[lang] ?? '';
    if (typeof v !== 'string' || v.trim().length > 30) return bad(400, '이름은 30자까지 쓸 수 있어요.');
    clean[lang] = v.trim();
  }
  if (!clean.ko || !clean.en) return bad(400, '한국어와 영어 이름은 꼭 있어야 해요.');
  const file = path.join(DIR, `${id}.json`);
  if (!fs.existsSync(file)) return bad(404, '이 테마는 이름을 적을 JSON 파일이 없어요.');
  try {
    const { text, character } = setNames(fs.readFileSync(file, 'utf8'), clean);
    fs.writeFileSync(file, text);
    return Response.json({ character });
  } catch (e) {
    console.error('[names]', e);
    return bad(500, `themes/${id}.json을 고치지 못했어요: ${e.message}`);
  }
}
