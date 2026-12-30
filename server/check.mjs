// 만들어진 테마 파일을 실행하지 않고 보는 검사. 서버에는 사용자들의 API 키가 지나가므로 여기서 테마 코드를 절대 실행하지 않는다.
// 형식(lint)과 시간·조각·키 움직임은 브라우저가 스튜디오의 자동 검사로 잰다.
import vm from 'node:vm';

const GLOBALS = [
  [/\b(?:window|document|globalThis|self|top|parent|navigator|location|localStorage|sessionStorage|indexedDB)(?:\??\.[A-Za-z_$]|\[)/, '브라우저 전역 객체 접근'],
];
const BANNED = [
  [/\b(?:fetch|eval|Function|importScripts|require|import)\s*\(/, '네트워크나 동적 코드 실행'],
  [/\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|Worker|SharedWorker)\b/, '네트워크나 작업자 사용'],
  [/\.\s*constructor\b|\[\s*['"`]constructor/, 'constructor 접근'],
  [/<\s*\/?\s*(?:script|iframe|object|embed|foreignObject)\b/i, '스크립트나 외부 문서 태그'],
  [/<[a-z$][^>]*\son[a-z]+\s*=/i, 'HTML 이벤트 속성'],
  [/javascript:/i, 'javascript: 주소'],
  [/@import\b/i, '외부 스타일시트'],
  [/(?:https?:)?\/\/(?!www\.w3\.org\/)[a-z0-9-]+\.[a-z]{2,}/i, '외부 주소'],
];

// globals: 손으로 만든 테마는 canvas를 만들거나 화면 배율을 읽느라 document·window를 쓰므로, 그때만 false로 부른다
export function check(code, { globals = true } = {}) {
  const out = [];
  try { new vm.Script(code, { filename: 'theme.js' }); } catch (e) { out.push(`문법 오류: ${e.message}`); }
  const calls = code.match(/\bKKThemes\s*\.\s*register\s*\(/g) || [];
  if (calls.length !== 1) out.push(`KKThemes.register({...})를 한 번만 불러야 함 (지금 ${calls.length}번)`);
  for (const [re, what] of globals ? [...GLOBALS, ...BANNED] : BANNED) if (re.test(code)) out.push(`테마 파일에서 쓸 수 없음: ${what}`);
  return out;
}

// 답에서 파일 내용만 꺼낸다 (코드 블록으로 감싸 왔으면 벗긴다)
export function unwrap(text) {
  const m = /```(?:js|javascript)?[ \t]*\n([\s\S]*?)\n```/.exec(text);
  return (m ? m[1] : text).trim() + '\n';
}
