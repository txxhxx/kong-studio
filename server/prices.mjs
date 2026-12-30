// POST /api/prices — 상점 탭에서 정한 테마의 가격을 themes/prices.json에 적는다.
// 파일을 고치는 일이라 names.mjs처럼 로컬 서버(server.mjs)에만 있다.
// 요청: { id, price }. price는 { free: true } 또는 { krw, usd, sale?: { krw, usd } } (sale은 할인가)
import fs from 'node:fs';
import path from 'node:path';
import { foreign } from './key.mjs';

const DIR = path.join(import.meta.dirname, '..', 'themes');
const FILE = path.join(DIR, 'prices.json');
const bad = (status, message) => Response.json({ message }, { status });

const krwOk = (n) => Number.isInteger(n) && n >= 100 && n <= 1000000 && n % 100 === 0;
const usdOk = (n) => typeof n === 'number' && n >= 0.01 && n <= 1000 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

/** 받은 값에서 아는 항목만 골라 { price } 또는 { problem }을 돌려준다 */
export function cleanPrice(p) {
  if (!p || typeof p !== 'object') return { problem: '요청 형식이 맞지 않아요.' };
  if (p.free === true) return { price: { free: true } };
  for (const x of p.sale == null ? [p] : [p, p.sale]) {
    if (!krwOk(x.krw)) return { problem: '원화 가격은 100원 단위로, 100원부터 1,000,000원까지 쓸 수 있어요.' };
    if (!usdOk(x.usd)) return { problem: '달러 가격은 $0.01부터 $1,000까지, 소수점 둘째 자리까지 쓸 수 있어요.' };
  }
  const price = { krw: p.krw, usd: p.usd };
  if (p.sale != null) {
    if (p.sale.krw >= p.krw || p.sale.usd >= p.usd) return { problem: '할인가는 정가보다 싸야 해요.' };
    price.sale = { krw: p.sale.krw, usd: p.sale.usd };
  }
  return { price };
}

const line = (v) => (v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(', ')} }` : JSON.stringify(v));
/** 테마 하나가 한 줄인 JSON */
export const format = (all) => `{\n${Object.keys(all).sort().map((id) => `  ${JSON.stringify(id)}: ${line(all[id])}`).join(',\n')}\n}\n`;

export async function POST(request) {
  // 다른 사이트가 보낸 요청과, 다른 주소 이름으로 이 서버를 부르는 요청(DNS 리바인딩)은 받지 않는다
  const host = (request.headers.get('host') || '').replace(/:\d+$/, '');
  if (foreign(request) || !['localhost', '127.0.0.1'].includes(host)) return bad(403, '스튜디오 화면에서 보낸 요청만 받아요.');
  let body;
  try { body = await request.json(); } catch { return bad(400, '요청 형식이 맞지 않아요.'); }
  const { id, price: raw } = body ?? {};
  if (typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return bad(400, '요청 형식이 맞지 않아요.');
  if (!fs.existsSync(path.join(DIR, `${id}.js`))) return bad(404, '아직 themes/에 파일이 없는 테마라 가격을 저장할 수 없어요.');
  const { price, problem } = cleanPrice(raw);
  if (problem) return bad(400, problem);
  try {
    const all = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
    all[id] = price;
    fs.writeFileSync(FILE, format(all));
    return Response.json({ price });
  } catch (e) {
    console.error('[prices]', e);
    return bad(500, `themes/prices.json을 고치지 못했어요: ${e.message}`);
  }
}
