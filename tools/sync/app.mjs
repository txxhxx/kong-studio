// 앱(KeyKong)의 테마 값을 읽는다. 앱의 Shared 코드를 임시 폴더에 복사해 Mac에서 도는 프로그램으로 컴파일하고 실행한다.
// 앱 저장소는 읽기만 하고, 시뮬레이터는 쓰지 않는다. 코드가 그대로면 지난 결과를 다시 쓴다.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HERE = import.meta.dirname;
const CACHE = path.join(os.homedir(), 'Library/Caches/kong-sync');

export function readApp(repo) {
  const shared = path.join(repo, 'Shared');
  if (!fs.existsSync(shared)) throw new Error(`앱 저장소를 찾지 못했어요: ${repo}\n--app <경로>로 알려 주세요.`);
  const sources = Object.fromEntries(fs.readdirSync(shared, { recursive: true }).filter((f) => f.endsWith('.swift')).sort()
    .map((f) => [path.basename(f), fs.readFileSync(path.join(shared, f), 'utf8')]));
  if (!sources['SoundEngine.swift']) throw new Error('앱에서 SoundEngine.swift를 찾지 못했어요. tools/sync/app.mjs를 앱 구조에 맞게 고쳐 주세요.');
  sources['SoundEngine.swift'] += fs.readFileSync(path.join(HERE, 'SoundDump.swift'), 'utf8');
  sources['main.swift'] = fs.readFileSync(path.join(HERE, 'main.swift'), 'utf8');
  const geometry = path.join(HERE, 'geometry.json');

  const hash = createHash('sha256').update(JSON.stringify(sources)).update(fs.readFileSync(geometry)).digest('hex').slice(0, 16);
  const cached = path.join(CACHE, `${hash}.json`);
  if (fs.existsSync(cached)) return JSON.parse(fs.readFileSync(cached, 'utf8'));

  console.error('앱 코드가 바뀌어 다시 읽는 중… (15초쯤)');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kong-sync-'));
  try {
    const files = Object.entries(sources).map(([name, text]) => { const f = path.join(dir, name); fs.writeFileSync(f, text); return f; });
    const ios = execFileSync('xcrun', ['--sdk', 'macosx', '--show-sdk-path'], { encoding: 'utf8' }).trim() + '/System/iOSSupport';
    const exe = path.join(dir, 'dump');
    // 언어 설정은 KeyKong.xcodeproj와 같다
    execFileSync('xcrun', ['--sdk', 'macosx', 'swiftc', '-suppress-warnings', '-swift-version', '5', '-default-isolation', 'MainActor',
      ...['MemberImportVisibility', 'NonisolatedNonsendingByDefault', 'InferIsolatedConformances'].flatMap((f) => ['-enable-upcoming-feature', f]),
      '-target', `${process.arch === 'arm64' ? 'arm64' : 'x86_64'}-apple-ios18.0-macabi`,
      '-Fsystem', `${ios}/System/Library/Frameworks`, '-I', `${ios}/usr/lib/swift`, '-L', `${ios}/usr/lib/swift`,
      ...files, '-o', exe], { stdio: ['ignore', 'ignore', 'pipe'] });
    const out = execFileSync(exe, [geometry], { encoding: 'utf8', maxBuffer: 64e6 });
    const data = JSON.parse(out);
    fs.rmSync(CACHE, { recursive: true, force: true });
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(cached, out);
    return data;
  } catch (e) {
    throw new Error(`앱 코드를 읽지 못했어요.\n${String(e.stderr || e.message).split('\n').filter((l) => /error/.test(l)).slice(0, 5).join('\n') || e.message}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
