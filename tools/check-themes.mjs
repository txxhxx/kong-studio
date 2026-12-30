// 테마 파일이 규격 v1(schema/theme.v1.json)에 맞는지 본다: npm run check  또는  node tools/check-themes.mjs <id> …
// 효과 시간·조각 수·명암비처럼 화면에서 재는 것은 콩 스튜디오의 "이 테마 자동 검사"로 확인한다.
import path from 'node:path';
import { checkRepo } from '../server/package.mjs';
import { themeIds } from '../server/themes.mjs';

const ROOT = path.join(import.meta.dirname, '..');
const ids = process.argv.length > 2 ? process.argv.slice(2) : themeIds(path.join(ROOT, 'themes'));
const results = checkRepo(ROOT, ids);
for (const { id, errors, warnings } of results) {
  console.log(`${errors.length ? '위반' : '통과'}  ${id}`);
  for (const x of errors) console.log(`  - ${x}`);
  for (const x of warnings) console.log(`  · 참고: ${x}`);
}
const bad = results.filter((r) => r.errors.length).length;
console.log(`\n테마 ${ids.length}종 중 ${ids.length - bad}종 통과`);
process.exitCode = bad ? 1 : 0;
