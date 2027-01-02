// 항목별 버전. 저장은 언제나 테마 전체의 새 버전 하나가 되고, 항목의 번호는 내용이 달라진 항목만 하나 올라간다.
// 그사이 다른 사람이 다른 항목을 고쳤으면 최신 버전 위에 합치고, 같은 항목을 고쳤으면 덮지 않고 알려 준다.
import { createHash } from 'node:crypto';
import { fingerprint, isPart, PART_IDS, partName, partObj, replace, split } from '../studio/parts.js';
import { Problem } from './supabase.mjs';

const hash = (part) => createHash('sha256').update(fingerprint(part)).digest('hex').slice(0, 16);
export function readParts(id, whole) {
  try { return split(id, whole); } catch (e) { throw new Problem(422, '항목으로 나누지 못해 저장하지 않았어요.', { errors: [e.message] }); }
}
/** 새 버전의 항목 번호. was는 바로 앞 버전의 { whole, parts }이고 첫 버전이면 null. 항목 번호가 없던 때의 버전은 모두 1번으로 본다 */
export function number(id, whole, was) {
  const now = readParts(id, whole), old = was && (was.parts ?? first(id, was.whole));
  return Object.fromEntries(PART_IDS.map((p) => { const h = hash(now[p]), o = old?.[p]; return [p, { n: !o ? 1 : o.hash === h ? o.n : o.n + 1, hash: h }]; }));
}
export function first(id, whole) {
  // 예전 버전은 @part 표시가 잘못됐을 수도 있다. 그때는 모두 달라진 것으로 본다
  let parts = null;
  try { parts = split(id, whole); } catch { /* hash를 비운다 */ }
  return Object.fromEntries(PART_IDS.map((p) => [p, { n: 1, hash: parts ? hash(parts[p]) : '' }]));
}

/** 최신 버전에 항목 하나를 얹은 묶음. seen은 고치기 시작할 때 본 그 항목의 번호 */
export function apply(id, latest, { part, seen, next }) {
  if (!isPart(part) || !Number.isInteger(seen)) throw new Problem(400, '요청 형식이 맞지 않아요.');
  const now = (latest.parts ?? first(id, latest.whole))[part].n;
  if (now !== seen) throw new Problem(409, `그사이 다른 사람이 ${partObj(part)} v${now}(으)로 고쳤어요. 새 내용을 받은 뒤 다시 저장해 주세요.`, { stale: true, part, now });
  let whole;
  try { whole = replace(id, latest.whole, part, next); } catch (e) { throw new Problem(422, '저장하지 않았어요. 아래를 고쳐 주세요.', { errors: [e.message] }); }
  if (hash(readParts(id, whole)[part]) === hash(readParts(id, latest.whole)[part])) throw new Problem(400, `${partName(part)}에 바뀐 것이 없어요.`);
  return whole;
}
