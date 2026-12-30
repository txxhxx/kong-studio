/* KeyKong key sounds — one sound set per mascot theme, synthesised with WebAudio. A set may also play an audio file (`sample`).

   KKSound.play(theme, kind, key)   kind: 'letter' | 'space' | 'delete' | 'mod' | 'return'
   KKSound.enabled = true|false     follows the Key sounds toggle
   KKSound.onVoice = fn(o)          optional: called with every tone/noise voice (qa.html measures lengths)
   The sounds themselves are in each theme file (themes/<id>.json → sounds; _core.js turns them into calls to the functions here).

   Every sound is short (letters ≤ 90ms) so fast typing never smears, quiet (peaks around −12 dBFS),
   and varies its pitch a few percent per press so repetition doesn't grate.
   Nothing plays until the first key press, which is the gesture browsers require.
   On iPhone the ring/silent switch mutes these, like the system keyboard click.
*/
(function () {
  let ctx = null, master = null, noiseBuf = null, later = 0; // later: 영상에 넣을 소리를 만들 때 그 음의 시각(초)
  let enabled = true;
  const S = { get enabled() { return enabled; }, set enabled(on) { enabled = on; if (!on) hush(); } };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    wire(new AC());
    return true;
  }
  function wire(to) {
    ctx = to;
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.08;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const jitter = (f, amt = 0.04) => f * (1 + (Math.random() * 2 - 1) * amt);

  // A pitched voice with a fast attack and exponential decay. glide: end frequency.
  function tone({ type = 'sine', f, glide, t = 0, dur = 0.08, vol = 0.5, attack = 0.002 }) {
    const now = ctx.currentTime + later + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, now);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(master);
    o.start(now); o.stop(now + dur + 0.02);
  }
  // Filtered noise: clicks, clacks, thuds and sprays.
  function noise({ filter = 'bandpass', f = 2000, q = 1, t = 0, dur = 0.03, vol = 0.5, attack = 0.001, sweep, loop = false }) {
    const now = ctx.currentTime + later + t;
    const s = ctx.createBufferSource(), bq = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    s.loop = loop; // 0.5초짜리 잡음보다 길게 울릴 때
    s.playbackRate.value = jitter(1, 0.1);
    bq.type = filter; bq.frequency.setValueAtTime(f, now); bq.Q.value = q;
    if (sweep) bq.frequency.exponentialRampToValueAtTime(sweep, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(bq).connect(g).connect(master);
    s.start(now, Math.random() * 0.3); s.stop(now + dur + 0.02);
  }

  // 소리 파일: 길고 사실적인 소리에만 쓴다. 미리 읽어 두고, 다시 울리면 앞의 것은 짧게 줄여 겹치지 않게 한다
  const files = new Map(), playing = new Map(); // src → { buffer, ready }, src → 지금 울리는 소리의 gain
  function load(src) {
    if (!files.has(src)) {
      const f = { buffer: null };
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      f.ready = fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.arrayBuffer(); })
        .then((b) => new Promise((ok, no) => new Off(2, 1, 44100).decodeAudioData(b, ok, no)))
        .then((b) => { f.buffer = b; }, (e) => { files.delete(src); console.warn('[sound] 파일을 읽지 못함', e); });
      files.set(src, f);
    }
    return files.get(src);
  }
  function sample({ src, t = 0, vol = 0.5 }) {
    const { buffer } = load(src);
    if (!buffer) return; // 아직 다 읽지 못했으면 늦게 울리지 않고 건너뛴다
    const now = ctx.currentTime + later + t, s = ctx.createBufferSource(), g = ctx.createGain(), before = playing.get(src);
    if (before && before.context === ctx) before.gain.setTargetAtTime(0, now, 0.03);
    s.buffer = buffer; g.gain.value = vol;
    s.connect(g).connect(master); s.start(now);
    playing.set(src, g);
  }

  // 이어지는 소리(엔진): 음높이가 다른 루프를 겹쳐 두고, 부를 때마다 앞으로의 움직임을 새로 적는다. 다시 부르지 않으면 steps대로 잦아들어 end초 뒤에 멈춘다
  // layers [{ src, at }]: at은 그 파일의 높이(예: 회전수), 낮은 것부터. steps [{ t, at, vol, cut, tc }]: t초 뒤부터 tc의 빠르기로 그 높이·크기·밝기(Hz)에 다가간다
  const looping = new Map();
  function loop({ layers, from, steps, end }) {
    const now = ctx.currentTime + later, id = layers[0].src, files_ = layers.map((l) => load(l.src).buffer);
    if (files_.some((b) => !b)) return;
    // 이웃한 두 루프만 섞어 어느 높이에서도 크기가 고르게 한다
    const share = (i, at) => {
      const lo = layers[i - 1]?.at, me = layers[i].at, hi = layers[i + 1]?.at;
      const u = at < me ? (lo ? (at - lo) / (me - lo) : 1) : (hi ? (hi - at) / (hi - me) : 1);
      return Math.max(0, Math.min(1, u)); // 두 루프는 박자가 맞으므로 더해도 크기가 그대로다
    };
    let v = looping.get(id);
    if (!v || v.ctx !== ctx || v.until <= now) {
      if (!steps[0].vol) return; // 울리고 있지 않으면 끌 것도 없다
      const out = ctx.createGain(), lp = ctx.createBiquadFilter();
      out.gain.value = 0; lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.value = steps[0].cut;
      lp.connect(out).connect(master);
      v = { ctx, out, lp, parts: files_.map((buffer, i) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buffer; s.loop = true; s.playbackRate.value = from / layers[i].at; g.gain.value = share(i, from);
        s.connect(g).connect(lp); s.start(now);
        return { s, g };
      }) };
      looping.set(id, v);
    }
    const move = (param, value) => { param.cancelScheduledValues(now); for (const k of steps) param.setTargetAtTime(value(k), now + k.t, k.tc); };
    move(v.out.gain, (k) => k.vol); move(v.lp.frequency, (k) => k.cut);
    v.parts.forEach(({ s, g }, i) => { move(s.playbackRate, (k) => k.at / layers[i].at); move(g.gain, (k) => share(i, k.at)); s.stop(now + end); });
    v.until = now + end;
  }
  function hush() {
    for (const v of looping.values()) if (v.ctx === ctx && v.until > ctx.currentTime) {
      const now = ctx.currentTime;
      v.out.gain.cancelScheduledValues(now); v.out.gain.setTargetAtTime(0, now, 0.04);
      for (const { s } of v.parts) s.stop(now + 0.3);
    }
    looping.clear();
  }

  // Pentatonic steps for the melodic themes; the key decides the note, so a word plays a little tune.
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const noteOf = (key, base) => base * Math.pow(2, PENTA[(key || 'a').charCodeAt(0) % PENTA.length] / 12);

  // A theme's sound set reaches here as sound(s) => ({ letter, space, delete, mod, return }).
  // s = { tone, noise, sample, loop, load, now, jitter, noteOf } — the voices above. now() is the time of this sound in seconds.
  const VOICES = { tone: (o) => (S.onVoice && S.onVoice(o), tone(o)), noise: (o) => (S.onVoice && S.onVoice(o), noise(o)), sample: (o) => (S.onVoice && S.onVoice({ ...o, dur: files.get(o.src)?.buffer?.duration }), sample(o)), loop: (o) => (S.onVoice && S.onVoice({ ...o, dur: o.end }), loop(o)), load, now: () => ctx.currentTime + later, jitter, noteOf };
  const sets = {};
  function setOf(theme) {
    if (sets[theme]) return sets[theme];
    const t = window.KKThemes && KKThemes.get(theme);
    if (!t || typeof t.sound !== 'function') return null;
    return (sets[theme] = t.sound(VOICES));
  }
  S.prepare = (theme) => { hush(); setOf(theme); }; // 소리 파일을 쓰는 테마는 치기 전에 미리 읽는다
  S.reload = () => { for (const k in sets) delete sets[k]; };

  S.play = function (theme, kind, key) {
    if (!S.enabled) return;
    const set = setOf(theme);
    if (!set || !init()) return;
    (set[kind] || set.letter)(key);
  };
  // 영상에 넣을 소리: events [{ at(초), kind, key }]를 seconds 길이의 AudioBuffer로 한 번에 만든다 (film.js)
  S.render = async function (theme, events, seconds, rate) {
    const set = setOf(theme);
    await Promise.all([...files.values()].map((f) => f.ready));
    const live = [ctx, master, noiseBuf], off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
    hush(); // 화면에서 울리던 엔진은 멈춘다
    try {
      wire(off);
      if (set) for (const e of events) { later = e.at; (set[e.kind] || set.letter)(e.key); }
    } finally { later = 0; [ctx, master, noiseBuf] = live; looping.clear(); }
    return off.startRendering();
  };
  // Kind of sound for a key on the keyboard
  S.kindOf = function (k) {
    if (k === 'space' || k === 'delete' || k === 'return') return k;
    if (k === 'shift' || k === 'layer' || k === 'symbols' || k === 'numbers') return 'mod';
    return 'letter';
  };
  window.KKSound = S;
})();
