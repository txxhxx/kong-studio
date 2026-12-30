/* 홍보 탭. 고른 SNS에 올렸을 때의 화면을 지금 테마로 보여 주고, 저장한다.
   KKPromo.mount(el, { theme(), caption(sns, id), ratio(), film(o) }) → { show(), hide() }
   - 게시물은 홈 화면 타이핑 영상(film.js)과 마스코트 이미지(poster) 두 장. 틱톡은 영상만
   - 영상은 홈 화면 그대로 쓴다. 인스타그램만 4:5로 잘리므로, 잘리지 않게 이미지와 같은 바탕색 판에 놓은 것을 쓴다
   - ratio()는 홈 화면의 가로÷세로, film(o)은 KKFilm.make에 홈 화면을 채워 부르는 것
   - 화면 캡처는 같은 HTML과 CSS를 SVG(foreignObject)로 옮겨 찍는다. 그래서 화면의 모양은 모두 CSS 안에 있어야 한다
   - 숫자는 막 올린 글처럼 0으로 둔다 */
(function () {
const W = 390, H = 844; // SNS 화면의 크기 (iPhone)
const ACCOUNT = { id: 'keykong', name: 'KeyKong' }; // 화면에 보일 계정
const PAPER = '#f5eee7', INK = '#2e2823', SIZE = { width: 1080, height: 1350 }; // 마스코트 이미지의 바탕, 글자, 크기
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 아이콘 ---------- */
const ic = (body, w = 1.8) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const solid = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
const P = {
  heart: '<path d="M12 20.3 4.300 12.700a4.900 4.900 0 0 1 0-7 4.900 4.900 0 0 1 7 0l.7.8.7-.8a4.900 4.900 0 0 1 7 0 4.900 4.900 0 0 1 0 7z"/>',
  chat: '<path d="M20.500 11.700a8.500 8.500 0 1 0-3.700 7l3.700 1.300-1.100-3.900a8.400 8.400 0 0 0 1.100-4.400z"/>',
  repost: '<path d="M4 9.500 7 6.500l3 3M7 7v8.500a2 2 0 0 0 2 2h4M20 14.500l-3 3-3-3M17 17V8.500a2 2 0 0 0-2-2h-4"/>',
  send: '<path d="M21 3.500 10.500 14M21 3.500l-6.500 17-4-6.500L4 10z"/>',
  save: '<path d="M6 3.500h12v17l-6-5-6 5z"/>',
  back: '<path d="M15 4.500 7.500 12l7.500 7.500"/>',
  home: '<path d="M4 10.500 12 4l8 6.500V20h-5.500v-5.500h-5V20H4z"/>',
  search: '<circle cx="11" cy="11" r="6.800"/><path d="m16 16 4.500 4.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.500-6 7.500-6s6.900 2 7.500 6"/>',
  users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.5-3.600 3-5.300 6.500-5.300s6 1.700 6.500 5.300M15.500 5.200a3.500 3.500 0 0 1 0 6.600M18 14.700c2 .7 3.200 2.300 3.500 4.800"/>',
  inbox: '<path d="M4 5h16v12h-5.500L12 19.500 9.500 17H4zM8.500 11h7"/>',
  reels: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="m10.300 9 4.700 3-4.700 3z"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
  mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  share: '<path d="M12 14.500v-11M8 7.200l4-3.700 4 3.700M5 13v5.500a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13"/>',
  forward: '<path d="M13.500 5 21 11.500 13.500 18v-4c-5 0-8 1.300-10 4.500.4-5.500 3.700-9 10-9.500z"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',
  next: '<path d="m9 4.500 7.500 7.500L9 19.500"/>',
  up: '<path d="M12 4 4.500 12H9v7.500h6V12h4.500z"/>',
  down: '<path d="M12 20 4.500 12H9V4.500h6V12h4.500z"/>',
};
const dots = solid('<circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/>');
const LOGO = {
  instagram: ic('<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.800" cy="7.200" r=".6" fill="currentColor"/>', 2),
  tiktok: solid('<path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>'),
  x: solid('<path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>'),
  threads: solid('<path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/>'),
  reddit: ic('<ellipse cx="12" cy="14" rx="8" ry="6"/><path d="m12 8 1.200-4.500 4 1M9 16.300c1.800 1.300 4.200 1.300 6 0M4.600 11.200a2 2 0 1 1 2.300-2M19.400 11.200a2 2 0 1 0-2.300-2"/><circle cx="18.300" cy="4.800" r="1.200"/><circle cx="9" cy="13" r=".7" fill="currentColor"/><circle cx="15" cy="13" r=".7" fill="currentColor"/>', 1.7),
};
const NAME = { instagram: '인스타그램', tiktok: '틱톡', x: 'X', threads: '스레드', reddit: '레딧' };

/* ---------- SNS 화면 ---------- */
const CSS = `
.sns{position:relative;box-sizing:border-box;width:${W}px;height:${H}px;overflow:hidden;display:flex;flex-direction:column;background:#fff;color:#0f1012;font:400 14px/1.4 -apple-system,system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;text-align:left;letter-spacing:0;-webkit-font-smoothing:antialiased}
.sns *{box-sizing:border-box;margin:0;padding:0}
.sns svg{display:block;width:24px;height:24px;flex:none}
.sns img{display:block;object-fit:cover}
.sns b{font-weight:600}
.sns .st{flex:none;height:50px;padding:12px 28px 0 38px;display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:600}
.sns .st svg{width:70px;height:14px}
.sns .hd{flex:none;height:46px;padding:0 14px;display:grid;grid-template-columns:60px 1fr 60px;align-items:center;text-align:center;font-size:16px;font-weight:700;line-height:1.25}
.sns .hd small{display:block;font-size:11px;font-weight:500;color:#73777f}
.sns .hd>:last-child{justify-self:end}
.sns .av{border-radius:50%;flex:none}
.sns .who{display:flex;align-items:center;gap:10px;padding:8px 14px}
.sns .who>:last-child{margin-left:auto}
.sns .cap{white-space:pre-wrap;overflow-wrap:anywhere;outline:0;cursor:text}
.sns .row{display:flex;align-items:center}
.sns .dim{color:#73777f}
.sns .nav{flex:none;margin-top:auto;height:78px;padding:12px 24px 0;display:flex;justify-content:space-between;align-items:flex-start;border-top:1px solid #0000001a;background:inherit}
.sns .body{flex:1;min-height:0;overflow:hidden}
.sns .tag{color:#00376b}
.sns .vid{position:relative;flex:none;overflow:hidden;background:#e9e6e2;color:#4d4a46}
.sns .vid>video,.sns .vid>img{display:block;width:100%;height:100%;object-fit:cover}
.sns .wait{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;padding:8px;font-size:13px;text-align:center}
.sns .snd{position:absolute;right:10px;bottom:10px;width:30px;height:30px;padding:7px;border:0;border-radius:50%;background:#000000a6;color:#fff}
.sns .snd svg{width:16px;height:16px}
.sns .car{position:relative}
.sns .track{display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory}
.sns .track>*{flex:none;scroll-snap-align:center}
.sns .go{position:absolute;top:50%;width:30px;height:30px;margin-top:-15px;padding:7px;border:0;border-radius:50%;background:#ffffffe6;color:#0f1012;box-shadow:0 1px 4px #0004}
.sns .go[hidden]{display:none}
.sns .go svg{width:16px;height:16px}
.sns .go.prev{left:8px;transform:scaleX(-1)}
.sns .go.next{right:8px}
.sns .cnt{position:absolute;top:12px;right:12px;padding:4px 10px;border-radius:99px;background:#1a1a1ab8;color:#fff;font-size:12px}
.sns .dots{height:0;display:flex;justify-content:center;gap:4px}
.sns .dots i{width:6px;height:6px;margin-top:20px;border-radius:50%;background:#c9ccd1}
.sns .dots i.on{background:#0095f6}
.sns-instagram :is(.shot,.vid){width:390px;height:487.5px}
.sns-instagram .who{height:54px}
.sns-instagram .acts{gap:14px;padding:10px 14px 7px}
.sns-instagram .acts>:last-child{margin-left:auto}
.sns-instagram .txt{padding:0 14px;font-size:13.5px;line-height:1.38}
.sns-instagram .txt .dim{font-size:12px;margin-top:2px}
.sns-x .hd{text-align:left;grid-template-columns:44px 1fr 44px}
.sns-x .txt{padding:4px 16px 0;font-size:17px;line-height:1.4}
.sns-x .tag{color:#1d78c1}
.sns-x .grid{width:358px;height:201px;margin:12px 16px;display:grid;grid-template-columns:1fr 1fr;gap:2px;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #0000001f}
.sns-x .grid>*{width:178px;height:201px}
.sns-x .when{padding:0 16px 12px;font-size:15px}
.sns-x .acts{margin:0 16px;padding:11px 4px;justify-content:space-between;border:solid #0000001a;border-width:1px 0;color:#536471}
.sns-x .acts svg{width:21px;height:21px}
.sns-x .follow,.sns-reddit .follow{padding:6px 15px;border-radius:99px;background:#0f1419;color:#fff;font-size:13.5px;font-weight:700}
.sns-x .reply{gap:10px;padding:12px 16px;font-size:16px}
.sns-threads .post{display:grid;grid-template-columns:36px minmax(0,1fr);gap:0 12px;padding:10px 16px 14px;border-bottom:1px solid #0000001a;font-size:15px}
.sns-threads .car{margin:10px -16px 12px -64px}
.sns-threads .track{gap:8px;padding:0 16px 0 64px;scroll-padding:0 16px 0 64px}
.sns-threads .track>*{height:350px;border-radius:10px;scroll-snap-align:start}
.sns-threads .shot{width:280px}
.sns-threads .vid{width:calc(350px*var(--r))}
.sns-threads .acts{gap:20px;color:#424549}
.sns-threads .acts svg{width:20px;height:20px}
.sns-threads .tag{color:#0068b8}
.sns-threads .meta{gap:7px}
.sns-threads .meta svg{width:18px;height:18px;margin-left:auto;color:#73777f}
.sns-reddit .who{padding:8px 16px;font-size:13px;line-height:1.3}
.sns-reddit .txt{padding:4px 16px 12px;font-size:20px;line-height:1.32;font-weight:700}
.sns-reddit .track{gap:8px;padding:0 16px;scroll-padding:0 16px}
.sns-reddit .track>*{height:400px;border-radius:16px;scroll-snap-align:start}
.sns-reddit .shot{width:320px}
.sns-reddit .vid{width:calc(400px*var(--r))}
.sns-reddit .acts{gap:8px;padding:12px 16px}
.sns-reddit .pill{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:99px;background:#eaedef;font-size:13px;font-weight:600}
.sns-reddit .pill svg{width:18px;height:18px}
.sns-reddit .acts>:last-child{margin-left:auto}
.sns-reddit .join{flex:none;margin:auto 16px 30px;height:42px;padding:0 16px;display:flex;align-items:center;border-radius:99px;background:#eaedef;color:#5c6c74;font-size:14px}
.sns-reddit .none{padding:44px 16px;text-align:center;border-top:8px solid #f2f4f5}
.sns-tiktok{background:#000;color:#fff}
.sns-tiktok .vid{position:absolute;background:#17171a;color:#ffffffb3;left:0;top:0;width:390px;height:766px}
.sns-tiktok .veil{pointer-events:none;position:absolute;left:0;top:0;width:390px;height:766px;background:linear-gradient(#00000066,#0000 15%,#0000 72%,#000000a6)}
.sns-tiktok :is(.st,.top,.side,.txt,.nav){position:relative}
.sns-tiktok .snd{right:auto;bottom:auto;left:12px;top:104px;z-index:1}
.sns-tiktok .top{display:flex;justify-content:center;gap:20px;padding:8px 14px;font-size:16px;font-weight:600;color:#ffffffbf;text-shadow:0 1px 3px #0006}
.sns-tiktok .top b{color:#fff;font-weight:700;padding-bottom:5px;border-bottom:2px solid #fff}
.sns-tiktok .top svg{position:absolute;right:14px;top:8px;color:#fff}
.sns-tiktok .side{position:absolute;right:8px;bottom:94px;width:48px;display:grid;justify-items:center;gap:13px;font-size:12px;font-weight:600;text-align:center;text-shadow:0 1px 2px #0008}
.sns-tiktok .side svg{width:32px;height:32px;filter:drop-shadow(0 1px 2px #0006)}
.sns-tiktok .side .me{position:relative;margin-bottom:6px}
.sns-tiktok .side .me img{border:1.5px solid #fff}
.sns-tiktok .side .me i{position:absolute;left:14px;bottom:-9px;width:20px;height:20px;border-radius:50%;background:#fe2c55;padding:3px}
.sns-tiktok .side .me i svg{width:14px;height:14px;filter:none}
.sns-tiktok .side .disc{padding:9px;border-radius:50%;background:#222}
.sns-tiktok .txt{position:absolute;left:12px;right:74px;bottom:90px;font-size:14px;line-height:1.36;text-shadow:0 1px 3px #0009}
.sns-tiktok .txt>b{display:block;font-size:16px;margin-bottom:3px}
.sns-tiktok .tag{color:inherit;font-weight:600}
.sns-tiktok .nav{padding:8px 14px 0;border:0;background:#000;font-size:10px;color:#ffffffb3}
.sns-tiktok .nav>span{width:62px;display:grid;justify-items:center;gap:2px}
.sns-tiktok .nav>.on{color:#fff}
.sns-tiktok .nav .add{display:block;width:44px;height:29px;margin-top:3px;border-radius:9px;background:#fff;color:#000;box-shadow:-3px 0 0 #25f4ee,3px 0 0 #fe2c55;padding:3px 10px}
`;
const status = `<div class="st"><span>9:41</span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 14" fill="currentColor" aria-hidden="true"><rect y="8.500" width="3" height="4.500" rx="1"/><rect x="4.700" y="6" width="3" height="7" rx="1"/><rect x="9.400" y="3.500" width="3" height="9.500" rx="1"/><rect x="14.100" y="1" width="3" height="12" rx="1"/><path d="M31 13l2.600-3a4 4 0 0 0-5.200 0zM26.700 8a6.500 6.500 0 0 1 8.600 0l1.400-1.600a8.600 8.600 0 0 0-11.400 0zM23.800 4.800a11 11 0 0 1 14.400 0l1.300-1.600a13 13 0 0 0-17 0z"/><rect x="44.500" y="1.500" width="21" height="11" rx="3.300" fill="none" stroke="currentColor" stroke-opacity=".45"/><rect x="46" y="3" width="18" height="8" rx="2"/><path d="M67 5v4c1.600-.6 1.600-3.400 0-4z" opacity=".5"/></svg></div>`;
const avatar = (d, n) => `<img class="av" src="${d.avatar}" alt="" width="${n}" height="${n}" style="width:${n}px;height:${n}px">`;
// 바로 고칠 수 있는 문구. 해시태그는 SNS처럼 색을 넣는다
const cap = (d) => `<span class="cap" contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="게시글 문구" spellcheck="false">${esc(d.text).replace(/#[\p{L}\p{N}_]+/gu, '<span class="tag">$&</span>')}</span>`;
const shot = (d) => `<img class="shot" src="${d.image}" alt="마스코트 이미지">`;
const vid = '<div class="vid"><p class="wait"></p></div>'; // 영상이 다 만들어지면 putFilm이 채운다
const carousel = (d) => `<div class="car"><div class="track">${vid}${shot(d)}</div><button class="go prev" type="button" aria-label="이전" hidden>${ic(P.next, 2.4)}</button><button class="go next" type="button" aria-label="다음">${ic(P.next, 2.4)}</button></div>`;
const nav = (...icons) => `<div class="nav">${icons.join('')}</div>`;
const SCREENS = {
  instagram: (d) => `${status}<div class="hd"><span>${ic(P.back, 2)}</span><span><small>${ACCOUNT.id}</small>게시물</span><span></span></div>
    <div class="body"><div class="who">${avatar(d, 34)}<b>${ACCOUNT.id}</b><span>${dots}</span></div>${carousel(d).replace(/<\/div>$/, '<span class="cnt">1/2</span></div>')}<div class="dots"><i class="on"></i><i></i></div>
    <div class="row acts">${ic(P.heart)}${ic(P.chat)}${ic(P.repost)}${ic(P.send)}${ic(P.save)}</div>
    <div class="txt"><b>${ACCOUNT.id}</b> ${cap(d)}<p class="dim">방금 전</p></div></div>
    ${nav(solid(P.home), ic(P.search), ic(P.plus), ic(P.reels), avatar(d, 26))}`,
  tiktok: (d) => `${vid}<div class="veil"></div>${status}<div class="top"><span>팔로잉</span><b>추천</b>${ic(P.search, 2.2)}</div>
    <div class="side"><div class="me">${avatar(d, 48)}<i>${ic(P.plus, 3.5)}</i></div>${[P.heart, P.chat, P.save, P.forward].map((p) => `<div>${solid(p)}0</div>`).join('')}<div class="disc">${avatar(d, 26)}</div></div>
    <div class="txt"><b>${ACCOUNT.name}</b>${cap(d)}</div>
    <div class="nav"><span class="on">${solid(P.home)}홈</span><span>${ic(P.users)}친구</span><span><i class="add">${ic(P.plus, 3)}</i></span><span>${ic(P.inbox)}메시지함</span><span>${ic(P.user)}프로필</span></div>`,
  x: (d) => `${status}<div class="hd"><span>${ic(P.back, 2)}</span><span>게시하기</span><span></span></div>
    <div class="body"><div class="who">${avatar(d, 42)}<div><b>${ACCOUNT.name}</b><p class="dim">@${ACCOUNT.id}</p></div><span class="follow">팔로우</span></div>
    <div class="txt">${cap(d)}</div><div class="grid">${vid}${shot(d)}</div>
    <p class="when dim">${esc(d.when)}</p>
    <div class="row acts">${[P.chat, P.repost, P.heart, P.save, P.share].map((p) => ic(p)).join('')}</div>
    <div class="row reply dim">${avatar(d, 32)}답글 게시하기</div></div>
    ${nav(solid(P.home), ic(P.search), ic(P.users), ic(P.bell), ic(P.mail))}`,
  threads: (d) => `${status}<div class="hd"><span>${ic(P.back, 2)}</span><span>스레드</span><span>${ic(P.bell)}</span></div>
    <div class="body"><div class="post">${avatar(d, 36)}<div><div class="row meta"><b>${ACCOUNT.id}</b><span class="dim">방금</span>${dots}</div>${cap(d)}${carousel(d)}
    <div class="row acts">${[P.heart, P.chat, P.repost, P.send].map((p) => ic(p)).join('')}</div></div></div></div>
    ${nav(solid(P.home), ic(P.search), ic(P.plus), ic(P.heart), ic(P.user))}`,
  reddit: (d) => `${status}<div class="hd"><span>${ic(P.back, 2)}</span><span></span><span>${dots}</span></div>
    <div class="body"><div class="who">${avatar(d, 34)}<div><b>u/${ACCOUNT.id}</b><p class="dim">방금</p></div><span class="follow">팔로우</span></div>
    <div class="txt">${cap(d)}</div>${carousel(d)}
    <div class="row acts"><span class="pill">${ic(P.up)}투표${ic(P.down)}</span><span class="pill">${ic(P.chat)}0</span><span class="pill">${ic(P.forward)}공유</span></div>
    <p class="none dim">아직 댓글이 없어요</p></div><div class="join">대화에 참여하세요</div>`,
};

/* ---------- 마스코트 이미지: "Meet Mochi." 글자 아래쪽을 마스코트가 살짝 가린다 ---------- */
async function poster(t) {
  const { width: PW, height: PH } = SIZE, ch = t.character || {}, title = `Meet ${ch.en || ch.name || t.id}.`;
  const cv = Object.assign(document.createElement('canvas'), SIZE), g = cv.getContext('2d');
  const font = (n) => `800 ${n}px Fraunces, "Noto Sans KR", Georgia, serif`;
  await document.fonts.load(font(100), title).catch(() => {});
  g.fillStyle = PAPER; g.fillRect(0, 0, PW, PH);
  g.font = font(100);
  const size = Math.min(180, 88000 / g.measureText(title).width);
  g.font = font(size);
  const capH = g.measureText('M').actualBoundingBoxAscent;
  const art = await cutout(ch.art);
  const z = art ? Math.min(640 / art.width, 600 / art.height) : 0, w = art ? art.width * z : 0, h = art ? art.height * z : 0, over = art ? capH * 0.16 : 0;
  const top = (PH - (capH + h - over)) / 2, base = top + capH, y = base - over;
  g.fillStyle = INK; g.textAlign = 'center'; g.fillText(title, PW / 2, base);
  if (!art) return cv;
  g.save(); g.translate(PW / 2, y + h + 6); g.scale(w * 0.52, 34); // 바닥 그림자
  const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  s.addColorStop(0, '#2e282366'); s.addColorStop(0.5, '#2e282326'); s.addColorStop(1, '#2e282300');
  g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore();
  g.imageSmoothingQuality = 'high'; g.drawImage(art, (PW - w) / 2, y, w, h);
  return cv;
}
// 투명한 여백을 잘라 낸 마스코트. 일부 원본은 맨 가장자리에 찌꺼기 픽셀이 있어 4px은 버린다
async function cutout(src) {
  if (!src) return null;
  const img = new Image(); img.src = src;
  try { await img.decode(); } catch (e) { return null; }
  const e = 4, w = img.naturalWidth - e * 2, h = img.naturalHeight - e * 2, cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, -e, -e);
  const px = g.getImageData(0, 0, w, h).data;
  // 또렷한 픽셀이 몇 개 이상 있는 줄만 센다. 흩어진 점이나 옅은 그림자는 여백으로 본다
  const cols = new Uint32Array(w), rows = new Uint32Array(h), many = (n) => n >= 8;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 160) { cols[x]++; rows[y]++; }
  const x0 = cols.findIndex(many), x1 = cols.findLastIndex(many), y0 = rows.findIndex(many), y1 = rows.findLastIndex(many);
  if (x1 <= x0) return null;
  const out = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  out.getContext('2d').drawImage(cv, -x0, -y0);
  return out;
}

/* ---------- 화면을 그림으로 ---------- */
async function capture(node) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[contenteditable]').forEach((x) => x.removeAttribute('contenteditable'));
  copy.style.transform = 'none';
  // 영상은 지금 장면으로, 옆으로 넘긴 자리는 그만큼 옮겨서
  const films = copy.querySelectorAll('video');
  node.querySelectorAll('video').forEach((v, i) => {
    const cv = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight }), img = document.createElement('img');
    cv.getContext('2d').drawImage(v, 0, 0); img.src = cv.toDataURL('image/jpeg', 0.92); films[i].replaceWith(img);
  });
  const tracks = copy.querySelectorAll('.track');
  node.querySelectorAll('.track').forEach((t, i) => { tracks[i].style.overflow = 'visible'; [...tracks[i].children].forEach((x) => { x.style.transform = `translateX(${-t.scrollLeft}px)`; }); });
  copy.querySelectorAll('.go, .snd').forEach((x) => x.remove());
  const html = new XMLSerializer().serializeToString(copy);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}"><style>${CSS.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style><foreignObject width="${W}" height="${H}">${html}</foreignObject></svg>`);
  await img.decode();
  const cv = Object.assign(document.createElement('canvas'), { width: W * 3, height: H * 3 });
  cv.getContext('2d').drawImage(img, 0, 0);
  return cv;
}
const toBlob = (cv) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('그림을 만들지 못했어요'))), 'image/png'));
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- 탭 ---------- */
function mount(el, { theme, caption, ratio, film }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const chevron = ic('<path d="m7 10 5 5 5-5"/>', 2.2);
  el.innerHTML = `
    <div class="promo-bar"><div class="promo-pop"><button class="promo-pick" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="promo-sns"></button>
      <div class="promo-menu" id="promo-sns" role="menu" aria-label="SNS 고르기" hidden>${Object.keys(NAME).map((k) => `<button type="button" role="menuitemradio" tabindex="-1" data-sns="${k}">${LOGO[k]}<span>${NAME[k]}</span></button>`).join('')}</div></div></div>
    <div class="promo-stage"><div class="promo-view"></div></div>
    <p class="promo-msg" role="status"></p>
    <div class="promo-acts"><div class="promo-pop"><button class="btn promo-save" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="promo-files" disabled>${ic('<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 19.500h14"/>', 2)}저장</button>
      <div class="promo-menu up" id="promo-files" role="menu" aria-label="저장할 것" hidden>
        <button type="button" role="menuitem" tabindex="-1" data-save="video"><span>영상<small class="num"></small></span></button>
        <button type="button" role="menuitem" tabindex="-1" data-save="image"><span>마스코트 이미지<small class="num">${SIZE.width}×${SIZE.height}px</small></span></button>
        <button type="button" role="menuitem" tabindex="-1" data-save="screen"><span>공유 화면<small>SNS 화면까지 그대로</small></span></button>
        <button type="button" role="menuitem" tabindex="-1" data-save="text"><span>문구 복사</span></button></div></div>
      <button class="btn primary promo-up" type="button">${ic(P.share, 2)}업로드</button></div>`;
  const q = (s) => el.querySelector(s), view = q('.promo-view'), stage = q('.promo-stage'), pick = q('.promo-pick'), saveBtn = q('.promo-save');
  let sns = 'instagram', now = null, seq = 0, msgT = 0; // now: { id, sns, image }
  const edited = new Map(); // 고친 문구. 테마와 SNS마다 따로, 새로고침하면 사라진다
  const textOf = (id) => edited.get(`${id}/${sns}`) ?? caption(sns, id);
  function say(text) { clearTimeout(msgT); q('.promo-msg').textContent = text; if (text) msgT = setTimeout(() => { q('.promo-msg').textContent = ''; }, 4000); }

  /* 메뉴: 화살표로 옮기고, Esc나 바깥을 누르면 닫힌다 */
  const menus = [[pick, q('#promo-sns')], [saveBtn, q('#promo-files')]];
  function toggle(btn, menu, on, focus) {
    menu.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    if (on) (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button:not([hidden], :disabled)')).focus({ preventScroll: true });
    else if (focus) btn.focus({ preventScroll: true });
  }
  const closeAll = () => menus.forEach(([b, m]) => { if (!m.hidden) toggle(b, m, false); });
  menus.forEach(([btn, menu]) => {
    btn.addEventListener('click', () => { const on = menu.hidden; closeAll(); say(''); toggle(btn, menu, on); });
    menu.addEventListener('keydown', (e) => {
      const list = [...menu.querySelectorAll('button:not([hidden], :disabled)')], i = list.indexOf(document.activeElement);
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); list[(to + list.length) % list.length].focus(); }
      else if (e.key === 'Escape') { e.stopPropagation(); toggle(btn, menu, false, true); }
      else if (e.key === 'Tab') toggle(btn, menu, false, true);
    });
  });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.promo-pop')) closeAll(); });

  function fit() {
    const k = Math.min(stage.clientWidth / W, stage.clientHeight / H);
    if (!k) return;
    view.style.width = `${W * k}px`; view.style.height = `${H * k}px`;
    view.style.setProperty('--k', k);
  }
  new ResizeObserver(fit).observe(stage);

  // 프로필 사진: 테마 판 색 위의 마스코트
  async function face(t) {
    const cv = Object.assign(document.createElement('canvas'), { width: 144, height: 144 }), g = cv.getContext('2d');
    g.fillStyle = /#[0-9a-f]{6}/i.exec(t.style?.['--kk-board'])?.[0] || '#e4e4e7'; g.fillRect(0, 0, 144, 144);
    if (t.character?.art) {
      const img = new Image(); img.src = t.character.art;
      try { await img.decode(); const s = 124 / Math.max(img.width, img.height); g.drawImage(img, 72 - img.width * s / 2, 72 - img.height * s / 2, img.width * s, img.height * s); } catch (e) { /* 그림이 아직 없는 테마 */ }
    }
    return cv.toDataURL();
  }
  /* 영상: 한 번 만들면 테마와 화면 크기가 그대로인 동안 다시 쓴다 */
  let reel = null; // { key, id, stop, p(진행), error, raw, framed } raw·framed는 { blob, url, size }
  function dropReel() { if (!reel) return; reel.stop.abort(); [reel.raw, reel.framed].forEach((x) => x && URL.revokeObjectURL(x.url)); reel = null; }
  const clip = () => (sns === 'instagram' ? reel?.framed : reel?.raw);
  async function startReel(id) {
    const key = JSON.stringify([id, ratio(), KKThemes.valuesOf(id), KKThemes.editable(id), KKThemes.get(id)._css]); // editable: 성형으로 바꾼 값 (홈 배경 포함)
    if (reel?.key === key && !reel.error) return;
    dropReel();
    const my = reel = { key, id, stop: new AbortController(), p: 0 };
    try {
      const r = await film({ theme: id, frame: { ...SIZE, color: PAPER }, signal: my.stop.signal, onProgress: (p) => { my.p = p; if (reel === my) putFilm(); } });
      if (reel !== my) return;
      const file = (blob, w, h) => ({ blob, url: URL.createObjectURL(blob), size: `${w}×${h}px` });
      my.raw = file(r.blob, r.width, r.height); my.framed = file(r.framed, SIZE.width, SIZE.height);
    } catch (e) {
      if (reel !== my) return;
      console.error('[promo]', e);
      my.error = e.message?.startsWith('이 브라우저') ? e.message : '영상을 만들지 못했어요. SNS를 다시 골라 주세요.';
    }
    putFilm();
  }
  // 지금 화면의 영상 자리와 저장 메뉴를 영상의 상태에 맞춘다
  function putFilm() {
    const slot = view.querySelector('.vid'), c = clip();
    el.querySelectorAll('[data-save="video"], [data-save="screen"]').forEach((b) => { b.disabled = !c; });
    q('[data-save="video"] small').textContent = c ? c.size : reel?.error ? '만들지 못했어요' : '만드는 중';
    if (!slot || slot.querySelector('video')) return;
    if (!c) { slot.firstElementChild.textContent = reel?.error || `영상 만드는 중 ${Math.round((reel?.p || 0) * 100)}%`; return; }
    const v = Object.assign(document.createElement('video'), { src: c.url, muted: true, loop: true, playsInline: true, autoplay: true });
    v.setAttribute('aria-label', '홈 화면 타이핑 영상');
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'snd' });
    const mark = () => { b.innerHTML = ic(v.muted ? P.mute : P.sound, 2); b.setAttribute('aria-label', v.muted ? '소리 켜기' : '소리 끄기'); };
    b.addEventListener('click', () => { v.muted = !v.muted; mark(); });
    mark(); slot.replaceChildren(v, b);
    v.play().catch(() => {});
  }
  function wireTrack() {
    const track = view.querySelector('.track');
    if (!track) return;
    const [prev, next] = view.querySelectorAll('.go'), end = () => track.scrollWidth - track.clientWidth;
    const mark = () => {
      const i = track.scrollLeft > end() / 2 ? 1 : 0;
      prev.hidden = i === 0; next.hidden = i === 1;
      view.querySelectorAll('.dots i').forEach((x, n) => x.classList.toggle('on', n === i));
      const cnt = view.querySelector('.cnt'); if (cnt) cnt.textContent = `${i + 1}/2`;
    };
    const go = (x) => track.scrollTo({ left: x, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(0)); next.addEventListener('click', () => go(end()));
    track.addEventListener('scroll', mark, { passive: true });
  }

  async function render() {
    const my = ++seq, id = theme(), to = sns;
    pick.innerHTML = `${LOGO[to]}<span>${NAME[to]}</span>${chevron}`;
    pick.setAttribute('aria-label', `SNS 고르기: ${NAME[to]}`);
    el.querySelectorAll('[data-sns]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.sns === to)));
    now = null; saveBtn.disabled = true;
    try {
      const t = KKThemes.get(id), [avatarUrl, image] = await Promise.all([face(t), poster(t)]);
      if (my !== seq) return;
      const d = new Date();
      const data = {
        avatar: avatarUrl, image: image.toDataURL('image/jpeg', 0.92), text: textOf(id),
        when: `${d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} · ${d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}`,
      };
      view.innerHTML = `<div class="sns sns-${to}" style="--r:${ratio()}">${SCREENS[to](data)}</div>`;
      q('[data-save="image"]').hidden = to === 'tiktok';
      now = { id, sns: to, image }; saveBtn.disabled = false;
      fit(); wireTrack(); startReel(id); putFilm();
    } catch (e) {
      if (my !== seq) return;
      console.error('[promo]', e); view.replaceChildren(); say('공유 화면을 만들지 못했어요. SNS를 다시 골라 주세요.');
    }
  }

  view.addEventListener('input', (e) => { if (now && e.target.closest('.cap')) edited.set(`${now.id}/${now.sns}`, e.target.closest('.cap').innerText.replace(/\n$/, '')); });
  view.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.closest('.cap')) { e.stopPropagation(); e.target.closest('.cap').blur(); } });
  q('#promo-sns').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    sns = b.dataset.sns; say(''); toggle(pick, q('#promo-sns'), false, true); render();
  });
  q('#promo-files').addEventListener('click', async (e) => {
    const b = e.target.closest('button'), at = now;
    if (!b || !at) return;
    toggle(saveBtn, q('#promo-files'), false, true);
    const kind = b.dataset.save;
    try {
      if (kind === 'text') { await navigator.clipboard.writeText(textOf(at.id)); say('문구를 복사했어요'); return; }
      const name = `keykong-${at.id}-${at.sns}`;
      if (kind === 'video') download(clip().blob, `${name}.mp4`);
      else download(await toBlob(kind === 'image' ? at.image : await capture(view.firstElementChild)), `${name}${kind === 'screen' ? '-screen' : ''}.png`);
      say({ video: '영상을 저장했어요', image: '마스코트 이미지를 저장했어요', screen: '공유 화면을 저장했어요' }[kind]);
    } catch (err) {
      console.error('[promo]', err);
      say(kind === 'text' ? '복사하지 못했어요. 화면의 문구를 직접 골라 복사해 주세요.' : '저장하지 못했어요. 다시 시도해 주세요.');
    }
  });
  // 실제 업로드는 아직 없다. 붙일 때는 clip().blob, now.image(틱톡은 빼고), textOf(now.id)를 보내면 된다
  q('.promo-up').addEventListener('click', () => say('업로드는 아직 준비 중이에요. 지금은 저장해서 올려 주세요.'));

  return {
    show() { el.hidden = false; render(); },
    hide() { seq++; now = null; if (!reel?.raw) dropReel(); closeAll(); say(''); el.hidden = true; view.replaceChildren(); },
  };
}

window.KKPromo = { mount };
})();
