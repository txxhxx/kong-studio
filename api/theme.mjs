// POST /api/theme — 테마 설명을 받아 Claude API로 테마 파일 하나를 만든다. 화면의 API 버튼에서 넣은 키가 있어야 한다.
// 요청: { description, taken: [id] }  또는 고칠 때 { description, code, problems: [글] }
//       성형은 { edit: { part, request, history: [글], theme: 지금 값 JSON } } → done에 { reply, patch }
// 응답: 한 줄에 JSON 하나씩 { type: 'progress', chars } … { type: 'done', code, problems } | { type: 'error', message }
import Anthropic from '@anthropic-ai/sdk';
import { client, foreign, ownKey } from '../server/key.mjs';
import { editSystemPrompt, editUserPrompt, systemPrompt, userPrompt } from '../server/prompt.mjs';
import { check, unwrap } from '../server/check.mjs';

const MODEL = process.env.KONG_MODEL || 'claude-sonnet-5-6';
const NO_KEY = 'API 키가 없거나 맞지 않아요. 화면 오른쪽 위의 API 버튼을 눌러 키를 넣어 주세요.';
const bad = (status, message) => Response.json({ type: 'error', message }, { status });
const texts = (v, n, len) => Array.isArray(v) && v.length <= n && v.every((x) => typeof x === 'string' && x.length <= len);

const str = (v, len) => typeof v === 'string' && v.length <= len;

function parse(b) {
  if (b?.edit) {
    const e = b.edit;
    if (!str(e.request, 500) || !e.request.trim()) return '어떻게 고칠지 적어 주세요.';
    return str(e.part, 20) && str(e.theme, 90000) && texts(e.history, 6, 500) ? null : '요청 형식이 맞지 않아요.';
  }
  if (!b || typeof b.description !== 'string' || !b.description.trim()) return '어떤 테마인지 설명을 적어 주세요.';
  if (b.description.length > 2000) return '설명은 2,000자까지 쓸 수 있어요.';
  if (b.code == null) return texts(b.taken ?? [], 500, 60) ? null : '요청 형식이 맞지 않아요.';
  return typeof b.code === 'string' && b.code.length <= 80000 && texts(b.problems, 40, 1000) && b.problems.length ? null : '요청 형식이 맞지 않아요.';
}

// patch의 글에 바깥 주소를 부를 수 있는 것이 있는지. css는 주소를 역슬래시로 숨길 수 있어서 역슬래시도 막는다
export function outside(v) {
  if (typeof v === 'string') {
    return /\\|@import|image-set\(|url\(\s*(?!["']?(?:data:|#))|\bhttps?:(?!\/\/www\.w3\.org\/)|(?:^|[\s"'(=])\/\/(?!www\.w3\.org\/)[^\s/]/i.test(v);
  }
  return !!v && typeof v === 'object' && Object.entries(v).some(([k, x]) => outside(k) || outside(x));
}

// 답에서 JSON만 꺼내 확인한다
function editResult(text) {
  try {
    const { reply, patch = {} } = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (typeof reply !== 'string' || !patch || typeof patch !== 'object') return null;
    if (outside(patch)) return null;
    return { reply, patch };
  } catch { return null; }
}

function explain(e) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return NO_KEY;
  if (e instanceof Anthropic.RateLimitError) return '요청이 많거나 사용 한도에 닿았어요. 잠시 뒤 다시 시도하고, 계속되면 Claude Console의 한도를 확인해 주세요.';
  if (e instanceof Anthropic.APIConnectionError) return 'Claude API에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  if (e instanceof Anthropic.APIError && (e.status === 402 || /credit balance/i.test(e.message))) return 'API 크레딧이 부족해요. Claude Console에서 충전해 주세요.';
  if (e instanceof Anthropic.APIError && e.status >= 500) return 'Claude API가 붐비고 있어요. 잠시 뒤 다시 시도해 주세요.';
  return '테마를 만들지 못했어요. 서버 기록을 확인해 주세요.';
}

export async function POST(request) {
  if (foreign(request)) return bad(403, '스튜디오 화면에서 보낸 요청만 받아요.');
  const key = ownKey(request);
  if (!key) return bad(401, NO_KEY);
  let body;
  try { body = await request.json(); } catch { return bad(400, '요청 형식이 맞지 않아요.'); }
  const wrong = parse(body);
  if (wrong) return bad(400, wrong);

  const stop = new AbortController();
  request.signal?.addEventListener('abort', () => stop.abort());
  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(ctrl) {
      const send = (o) => { if (!stop.signal.aborted) ctrl.enqueue(enc.encode(JSON.stringify(o) + '\n')); };
      let chars = 0;
      const beat = setInterval(() => send({ type: 'progress', chars }), 2000); // 생각하는 동안에도 연결이 끊기지 않게
      try {
        send({ type: 'progress', chars });
        const stream = client(key).beta.messages.stream({
          model: MODEL,
          max_tokens: body.edit ? 16000 : 32000,
          thinking: { type: 'adaptive' },
          output_config: { effort: body.edit ? 'low' : 'medium' },
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          system: [{ type: 'text', text: body.edit ? editSystemPrompt() : systemPrompt(), cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: body.edit ? editUserPrompt(body.edit) : userPrompt({ taken: [], ...body }) }],
        }, { signal: stop.signal });
        stream.on('text', (t) => { chars += t.length; });
        const msg = await stream.finalMessage();
        const u = msg.usage;
        console.log(`[theme] ${msg.model} ${msg.stop_reason} 입력 ${u.input_tokens} 캐시쓰기 ${u.cache_creation_input_tokens ?? 0} 캐시읽기 ${u.cache_read_input_tokens ?? 0} 출력 ${u.output_tokens}`);
        if (msg.stop_reason === 'refusal') send({ type: 'error', message: '이 설명으로는 만들 수 없어요. 설명을 바꿔 다시 시도해 주세요.' });
        else if (msg.stop_reason !== 'end_turn') send({ type: 'error', message: '답이 너무 길어져 중간에 끊겼어요. 요청을 조금 단순하게 바꿔 주세요.' });
        else if (body.edit) {
          const r = editResult(msg.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
          send(r ? { type: 'done', ...r } : { type: 'error', message: 'AI의 답을 읽지 못했어요. 다시 시도해 주세요.' });
        } else {
          const code = unwrap(msg.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
          send({ type: 'done', code, problems: check(code) });
        }
      } catch (e) {
        if (!stop.signal.aborted) { console.error('[theme]', e); send({ type: 'error', message: explain(e) }); }
      } finally {
        clearInterval(beat);
        if (!stop.signal.aborted) ctrl.close();
      }
    },
    cancel() { stop.abort(); },
  });
  return new Response(out, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } });
}
