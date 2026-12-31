// 콩 스튜디오를 정적 사이트로 만든다: node tools/build-web.mjs → dist/ (Vercel 빌드에서 쓴다)
// 주소는 server.mjs와 같다. studio/의 파일이 맨 위에, themes·assets·lottie는 그 이름의 폴더에 놓인다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { editSystemPrompt, systemPrompt } from '../server/prompt.mjs';
import { checkRepo } from '../server/package.mjs';
import { listJs, TEMPLATE_DIR, TEMPLATES, themeIds } from '../server/themes.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
// app-map.json은 앱의 상품 id가 든 내부 자료라 올리지 않는다
const filter = (f) => !path.basename(f).startsWith('.') && path.basename(f) !== 'app-map.json';

// 규격에 맞지 않는 테마가 있으면 배포하지 않는다 (npm run check와 같은 검사)
const themes = path.join(ROOT, 'themes'), ids = themeIds(themes);
const bad = checkRepo(ROOT, ids).flatMap((r) => r.errors.map((e) => `${r.id}: ${e}`));
if (bad.length) throw new Error(`규격에 맞지 않는 테마가 있어요\n${bad.join('\n')}`);

editSystemPrompt();
systemPrompt(); // 스킬 문서의 제목이 바뀌어 웹 버전 프롬프트를 못 만들면 배포 전에 여기서 멈춘다

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'studio'), OUT, { recursive: true, filter });
for (const dir of ['themes', 'assets', 'lottie']) fs.cpSync(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true, filter });
for (const f of TEMPLATES) fs.cpSync(path.join(ROOT, TEMPLATE_DIR, f), path.join(OUT, 'template', f)); // 제작자 안내(guide.html)의 시작 파일

// server.mjs가 요청 때마다 만드는 _list.js를 파일로 남긴다
fs.writeFileSync(path.join(OUT, 'themes', '_list.js'), listJs(themes));
console.log(`dist: 테마 ${ids.length}종`);
