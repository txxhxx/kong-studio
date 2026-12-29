/* KeyKong key sounds — one sound set per mascot theme, synthesised with WebAudio (no audio files).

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
  let ctx = null, master = null, noiseBuf = null;
  const S = { enabled: true };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.08;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  const jitter = (f, amt = 0.04) => f * (1 + (Math.random() * 2 - 1) * amt);

  // A pitched voice with a fast attack and exponential decay. glide: end frequency.
  function tone({ type = 'sine', f, glide, t = 0, dur = 0.08, vol = 0.5, attack = 0.002 }) {
    const now = ctx.currentTime + t;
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
    const now = ctx.currentTime + t;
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

  // Pentatonic steps for the melodic themes; the key decides the note, so a word plays a little tune.
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const noteOf = (key, base) => base * Math.pow(2, PENTA[(key || 'a').charCodeAt(0) % PENTA.length] / 12);

  // A theme's sound set reaches here as sound(s) => ({ letter, space, delete, mod, return }).
  // s = { tone, noise, jitter, noteOf } — the synth voices above.
  const VOICES = { tone: (o) => (S.onVoice && S.onVoice(o), tone(o)), noise: (o) => (S.onVoice && S.onVoice(o), noise(o)), jitter, noteOf };
  const sets = {};
  function setOf(theme) {
    if (sets[theme]) return sets[theme];
    const t = window.KKThemes && KKThemes.get(theme);
    if (!t || typeof t.sound !== 'function') return null;
    return (sets[theme] = t.sound(VOICES));
  }
  S.reload = () => { for (const k in sets) delete sets[k]; };

  S.play = function (theme, kind, key) {
    if (!S.enabled) return;
    const set = setOf(theme);
    if (!set || !init()) return;
    (set[kind] || set.letter)(key);
  };
  // Kind of sound for a key on the keyboard
  S.kindOf = function (k) {
    if (k === 'space' || k === 'delete' || k === 'return') return k;
    if (k === 'shift' || k === 'layer' || k === 'symbols' || k === 'numbers') return 'mod';
    return 'letter';
  };
  window.KKSound = S;
})();
