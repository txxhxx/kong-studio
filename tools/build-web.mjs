// 콩 스튜디오를 정적 사이트로 만든다: node tools/build-web.mjs → dist/ (Vercel 빌드에서 쓴다)
// 주소는 server.mjs와 같다. studio/의 파일이 맨 위에, themes·assets·lottie는 그 이름의 폴더에 놓인다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { systemPrompt } from '../server/prompt.mjs';
import { listJs, readValues, themeIds } from '../server/themes.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
// app-map.json은 앱의 상품 id가 든 내부 자료라 올리지 않는다
const filter = (f) => !path.basename(f).startsWith('.') && path.basename(f) !== 'app-map.json';

systemPrompt(); // 스킬 문서의 제목이 바뀌어 웹 버전 프롬프트를 못 만들면 배포 전에 여기서 멈춘다

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'studio'), OUT, { recursive: true, filter });
for (const dir of ['themes', 'assets', 'lottie']) fs.cpSync(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true, filter });

// 비밀번호 없이 링크 미리보기 크롤러에게 보여 줄 화면(middleware.js). index.html의 제목·설명·공유 태그만 옮긴다
const tags = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').split('</head>')[0].match(/^<title>.*<\/title>$|^<meta (?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*") .*>$/gm) || [];
for (const need of ['<title>', 'og:title', 'og:image"']) if (!tags.some((t) => t.includes(need))) throw new Error(`studio/index.html에 ${need} 태그가 없어요`);
fs.writeFileSync(path.join(OUT, 'og.html'), `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n${tags.join('\n')}\n</head>\n<body></body>\n</html>\n`);

// server.mjs가 요청 때마다 만드는 _list.js를 파일로 남긴다. 깨진 JSON이 있으면 여기서 멈춘다
const themes = path.join(ROOT, 'themes'), ids = themeIds(themes);
ids.forEach((id) => readValues(themes, id));
fs.writeFileSync(path.join(OUT, 'themes', '_list.js'), listJs(themes));
console.log(`dist: 테마 ${ids.length}종`);
