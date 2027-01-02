// 테마 코드에서 항목의 자리를 찾아 /* @part … */ 로 표시한다. 주석만 더하고 코드는 바꾸지 않는다.
//   node tools/mark-parts.mjs <파일.js>   표시한 코드를 화면에 내보낸다 (파일은 고치지 않는다)
// 코드를 실행하지 않는다. 문법만 보려고 vm.Script로 읽기만 한다. 한 줄에 여러 항목이 있으면 찾지 못하고 공통에 남는다.
import fs from 'node:fs';
import vm from 'node:vm';
import { blocks } from '../studio/parts.js';

const MEMBERS = [
  [/^(tap2|tap3|word)\s*[(:]/, (m) => `typing:${m[1]}`], [/^send\s*[(:]/, () => 'enter:send'], [/^sound\s*[(:]/, () => 'sound:sound'],
  [/^'--kk-board-image'\s*:/, () => 'board:image'], [/^(legends|keyStyle|glass|callout|press|noPress|extraCss)\s*:/, (m) => `keycap:${m[1]}`],
];
const parses = (text) => { try { new vm.Script(text); return true; } catch { return false; } };

export function markParts(code) {
  if (blocks(code).size) return code; // 이미 표시한 코드
  const lines = code.split('\n'), out = [], used = new Set();
  const begin = lines.findIndex((l) => /KKThemes\s*\.\s*register/.test(l));
  for (let i = 0; i < lines.length; i++) {
    const hit = i > begin && begin >= 0 && MEMBERS.map(([re, name]) => { const m = re.exec(lines[i].trimStart()); return m && name(m); }).find(Boolean);
    let end = -1;
    // 객체의 항목 하나로 읽힐 때까지 줄을 늘린다
    if (hit && !used.has(hit)) for (let j = i; j < Math.min(lines.length, i + 400); j++) if (parses(`({${lines.slice(i, j + 1).join('\n')}\n})`)) { end = j; break; }
    if (end < 0) { out.push(lines[i]); continue; }
    const pad = /^\s*/.exec(lines[i])[0];
    used.add(hit);
    out.push(`${pad}/* @part ${hit} */`, ...lines.slice(i, end + 1), `${pad}/* @end */`);
    i = end;
  }
  const marked = out.join('\n');
  if (!parses(marked)) return code;
  blocks(marked);
  return marked;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) process.stdout.write(markParts(fs.readFileSync(process.argv[2], 'utf8')));
