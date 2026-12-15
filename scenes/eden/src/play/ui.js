/**
 * Story UI for the episode player (DOM only):
 *  - top left: chapter badge and the current goal ("hint")
 *  - speech balloons in the tactics-RPG manner: the other speaker top right,
 *    the heroine bottom left, each with a painted portrait overlapping the
 *    balloon corner, the name small beside it, and a tail that points at the
 *    speaker on the map. Answers are a numbered list inside her balloon.
 *  - narration: a dark band at the bottom
 *  - end card in the middle when the episode is over
 * Click / tap / Space / Enter advances; arrow keys, number keys or the mouse
 * pick a choice. M toggles sound.
 */
export function createPlayUI(root) {
  const slot = (side) => `
    <div class="bal-slot ${side}" hidden>
      <div class="bal"><div class="in">
        <div class="line"></div>
        <div class="prompt" hidden></div>
        <ol class="opts" hidden></ol>
        <div class="foot"><span class="ref"></span><span class="next" aria-hidden="true">▼</span></div>
      </div></div>
      <div class="tail"><i></i></div>
      <div class="cont" aria-hidden="true"><i></i></div>
      <div class="face"><img class="pimg" alt=""></div>
      <div class="name"></div>
    </div>`;
  root.insertAdjacentHTML('beforeend', `
    <div class="hud">
      <div class="badge"><span class="book"></span><span class="place"></span></div>
      <div class="hint" hidden></div>
    </div>
    <div class="talk follow next-b" role="dialog" aria-live="polite">${slot('top')}${slot('bottom')}
      <div class="narr" hidden><div class="line"></div><div class="foot"><span class="ref"></span><span class="next">▼</span></div></div>
    </div>
    <canvas class="pcanvas" width="48" height="48" hidden></canvas>
    <div class="endcard" hidden><div class="t"></div><div class="s">다시 하려면 새로고침</div></div>`);
  const $ = (s) => root.querySelector(s);
  const slotEl = (n) => ({ n, line: n.querySelector('.line'), prompt: n.querySelector('.prompt'), opts: n.querySelector('.opts'),
    ref: n.querySelector('.ref'), next: n.querySelector('.next'), bal: n.querySelector('.bal'), tail: n.querySelector('.tail'),
    face: n.querySelector('.face'), pimg: n.querySelector('.pimg'), name: n.querySelector('.name') });
  const talk = $('.talk');
  const slots = { top: slotEl($('.bal-slot.top')), bottom: slotEl($('.bal-slot.bottom')) };
  const narrN = $('.narr');
  const narr = { n: narrN, line: narrN.querySelector('.line'), ref: narrN.querySelector('.ref'), next: narrN.querySelector('.next') };
  const el = { book: $('.book'), place: $('.place'), hint: $('.hint'), end: $('.endcard'), endT: $('.endcard .t'), portraitCanvas: $('.pcanvas') };

  const CPS = 26; // typed characters per second
  const PAUSE = { ',': 0.18, '.': 0.32, '?': 0.36, '!': 0.36, '…': 0.4, '\n': 0.3 };
  let mode = null; // 'say' | 'choose' | 'busy' | 'end'
  let full = '', times = [], start = 0, done = false, resolve = null, hot = 0, nOpts = 0, portraitFn = null;
  let options = [], cur = null, anchorFn = null, avoidFn = () => 0;
  const who = { top: undefined, bottom: undefined };
  const now = () => performance.now() / 1000;
  const sfx = createBlips();

  function play(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }

  // Slightly ragged balloon outline, like a brush-inked panel.
  function ragged(seed) {
    let r = seed;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280 - 0.5);
    const pts = [];
    const edge = (fx, fy, n, j) => { for (let i = 0; i < n; i++) pts.push(fx(i / n, rnd() * j)); };
    edge((t, d) => `${(t * 100).toFixed(2)}% ${(d * 3 + 1).toFixed(2)}%`, 0, 14, 1.4);
    edge((t, d) => `${(99 + d * 1.2).toFixed(2)}% ${(t * 100).toFixed(2)}%`, 0, 5, 1);
    edge((t, d) => `${(100 - t * 100).toFixed(2)}% ${(99 + d * 3).toFixed(2)}%`, 0, 14, 1.4);
    edge((t, d) => `${(1 + d * 1.2).toFixed(2)}% ${(100 - t * 100).toFixed(2)}%`, 0, 5, 1);
    return `polygon(${pts.join(',')})`;
  }
  slots.top.bal.style.clipPath = ragged(7); slots.top.bal.querySelector('.in').style.clipPath = ragged(19);
  slots.bottom.bal.style.clipPath = ragged(31); slots.bottom.bal.querySelector('.in').style.clipPath = ragged(43);

  function hideSlot(k) { slots[k].n.hidden = true; slots[k].placed = false; who[k] = undefined; }
  function placeTail(s, relayout = false) {
    if (!anchorFn || s.n.hidden) return;
    const a = anchorFn();
    if (!a) return;
    if (talk.classList.contains('follow')) { if (relayout || !s.placed) { follow(s, a); s.placed = true; } }
    else if (s.n.style.left) Object.assign(s.n.style, { left: '', top: '', right: '', bottom: '' });
    const r = s.bal.getBoundingClientRect();
    const x = Math.max(r.left + 40, Math.min(r.right - 60, a.x));
    s.tail.style.left = `${x - s.n.getBoundingClientRect().left}px`;
  }

  // 'follow' layout: the balloon goes near its speaker, but into empty
  // background where it hides as little of the map as possible, never over the
  // other balloon or the speaker. The tail flips to point at the speaker.
  function follow(s, a) {
    const top = s === slots.top, other = slots[top ? 'bottom' : 'top'];
    const W = innerWidth, H = innerHeight, m = 12;
    const bw = s.bal.offsetWidth, bh = s.bal.offsetHeight, face = s.face.offsetWidth - 18;
    const oR = other.n.hidden ? null : other.n.getBoundingClientRect();
    const hit = (r, q) => q && !(r.right < q.left || r.left > q.right || r.bottom < q.top || r.top > q.bottom);
    let best = null;
    for (let y = m + 24; y <= H - m - bh - 24; y += 16) {
      for (let x = m; x <= W - m - bw; x += 24) {
        // whole block incl. portrait (portrait right for others, left for her)
        const r = { left: top ? x : x - face, right: top ? x + bw + face : x + bw, top: y - 30, bottom: y + bh + 34 };
        if (r.left < m || r.right > W - m) continue;
        if (hit(r, oR)) continue;
        const above = y + bh < a.y; // balloon above the head -> tail down
        const below = y > a.fy;     // below the feet -> tail up
        if (!above && !below) continue;
        const ty = above ? y + bh + 26 : y - 26; // tail tip
        const tx = Math.max(x + 40, Math.min(x + bw - 60, a.x));
        const dist = Math.hypot(tx - a.x, ty - (above ? a.y : a.fy));
        const cover = avoidFn({ left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top });
        const score = cover * 900 + dist * 0.8 + (above === top ? 0 : 40);
        if (!best || score < best.score) best = { score, x, y, above };
      }
    }
    if (!best) return;
    Object.assign(s.n.style, { left: `${best.x}px`, top: `${best.y}px`, right: 'auto', bottom: 'auto' });
    s.n.classList.toggle('tail-up', !best.above);
    s.n.classList.toggle('tail-down', best.above);
  }

  // side: 'top' | 'bottom'; no name = narration band
  function openBox({ name, side, onPortrait, anchor }) {
    talk.hidden = false; talk.classList.remove('closing');
    anchorFn = anchor ?? null;
    if (!name) {
      hideSlot('top'); hideSlot('bottom');
      if (narr.n.hidden) { narr.n.hidden = false; play(narr.n, 'opening'); }
      cur = narr; portraitFn = null;
      return;
    }
    narr.n.hidden = true;
    const s = slots[side];
    for (const k of ['top', 'bottom']) slots[k].n.classList.toggle('dim', k !== side);
    if (s.n.hidden || who[side] !== name) {
      s.n.hidden = false;
      s.name.textContent = name;
      play(s.bal, 'pop'); play(s.tail, 'pop'); play(s.face, 'enter');
      who[side] = name;
    }
    cur = s;
    portraitFn = onPortrait;
    onPortrait?.();
    placeTail(s, true);
  }
  function finish(value) { const r = resolve; resolve = null; mode = null; r?.(value); }
  function advance() {
    if (mode === 'say') {
      if (!done) { start = -1e9; return; }
      sfx.next(); finish();
    } else if (mode === 'choose') {
      const pick = hot, opt = options[pick], li = cur.opts.children[pick];
      mode = 'busy';
      if (opt && !opt.correct) {
        sfx.wrong(); li.classList.add('wrong'); play(cur.n, 'shake');
        setTimeout(() => finish(pick), 560);
      } else {
        sfx.ok(); play(li, 'picked');
        setTimeout(() => finish(pick), 400);
      }
    }
  }
  function highlight(i, quiet) {
    const was = hot;
    hot = (i + nOpts) % nOpts;
    [...cur.opts.children].forEach((li, k) => li.classList.toggle('hot', k === hot));
    if (!quiet && hot !== was) sfx.move();
  }

  talk.addEventListener('click', (e) => {
    if (mode === 'choose') {
      const li = e.target.closest('li');
      if (li) { highlight([...cur.opts.children].indexOf(li)); advance(); }
      return;
    }
    advance();
  });
  talk.addEventListener('pointermove', (e) => {
    if (mode !== 'choose') return;
    const li = e.target.closest('li');
    if (li) highlight([...cur.opts.children].indexOf(li));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') { sfx.toggle(); return; }
    if (!mode) return;
    if (mode === 'choose') {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { highlight(hot + (e.key === 'ArrowUp' ? -1 : 1)); e.preventDefault(); }
      const d = Number(e.key);
      if (d >= 1 && d <= nOpts) { highlight(d - 1); advance(); return; }
    }
    if (e.key === 'Enter' || e.key === ' ') { advance(); e.preventDefault(); }
  });
  window.addEventListener('resize', () => cur && cur !== narr && placeTail(cur, true));

  return {
    el,
    setChapter(book, place) { el.book.textContent = book; el.place.textContent = place; },
    setHint(text) { el.hint.hidden = !text; el.hint.textContent = text ?? ''; },
    say({ name, text, ref, onPortrait, side = 'top', anchor }) {
      openBox({ name, side, onPortrait, anchor });
      cur.line.hidden = false;
      if (cur.prompt) { cur.prompt.hidden = true; cur.opts.hidden = true; }
      cur.ref.textContent = ref ?? '';
      full = text; times = []; let t = 0.15;
      for (const ch of text) { times.push(t); t += 1 / CPS + (PAUSE[ch] ?? 0); }
      start = now(); done = false; mode = 'say';
      cur.line.textContent = '';
      sfx.voice(name);
      return new Promise((r) => { resolve = r; });
    },
    choose({ prompt, options: opts, speaker, onPortrait, side = 'bottom', anchor }) {
      openBox({ name: speaker?.name, side, onPortrait, anchor });
      cur.line.hidden = true; cur.prompt.hidden = !prompt; cur.opts.hidden = false;
      cur.prompt.textContent = prompt ?? '';
      cur.opts.innerHTML = opts.map((o, i) => `<li style="animation-delay:${0.08 + i * 0.09}s"><span class="t">${i + 1}. ${o.text}</span>${o.ref ? `<span class="r">${o.ref}</span>` : ''}</li>`).join('');
      cur.ref.textContent = '';
      options = opts; nOpts = opts.length; hot = 0; highlight(0, true);
      cur.next.style.visibility = 'hidden';
      mode = 'choose';
      return new Promise((r) => { resolve = r; });
    },
    endCard(text) {
      talk.hidden = true;
      el.end.hidden = false; el.endT.textContent = text;
      mode = 'end';
      return new Promise(() => {});
    },
    /** Painted portrait for the balloon being opened; null = live render canvas. */
    portraitImage(url) {
      if (!cur || cur === narr) return;
      if (url) {
        if (cur.pimg.getAttribute('src') !== url) cur.pimg.src = url;
        cur.pimg.hidden = false; el.portraitCanvas.hidden = true;
      } else {
        cur.pimg.hidden = true; cur.face.appendChild(el.portraitCanvas); el.portraitCanvas.hidden = false;
      }
    },
    hideDialogue() {
      portraitFn = null; anchorFn = null;
      play(talk, 'closing');
      setTimeout(() => {
        if (mode) return; // a new line started meanwhile
        talk.classList.remove('closing');
        hideSlot('top'); hideSlot('bottom'); narr.n.hidden = true;
      }, 170);
    },
    toggleSound() { return sfx.toggle(); },
    /** fn(rect) -> 0..1, how much of that screen rectangle covers the map */
    setAvoid(fn) { avoidFn = fn; },
    tick(t) {
      if (mode === 'say') {
        const e = now() - start;
        let n = start < 0 ? times.length : 0;
        while (n < times.length && times[n] <= e) n++;
        if (cur.line.textContent.length !== n) {
          const was = cur.line.textContent.length;
          cur.line.textContent = full.slice(0, n);
          if (n > was && /\S/.test(full[n - 1]) && n % 2 === 0) sfx.blip();
        }
        done = n >= full.length;
        cur.next.style.visibility = done ? 'visible' : 'hidden';
        cur.n.classList.toggle('ready', done);
      } else if (cur) cur.n.classList.remove('ready');
      if (cur && cur !== narr && Math.floor(t * 10) !== Math.floor((t - 1 / 60) * 10)) placeTail(cur);
      if (portraitFn && Math.floor(t * 8) !== Math.floor((t - 1 / 60) * 8)) portraitFn();
    },
  };
}

/**
 * Tiny WebAudio blips for the text window (no files): a soft square-wave tick
 * per couple of letters, pitched per speaker, plus cursor / confirm / wrong.
 * Starts only after a user gesture (browser rule); M toggles sound.
 */
function createBlips() {
  let ctx = null, on = true, pitch = 520, wave = 'square';
  const VOICES = { '뱀': [300, 'sawtooth'], '하와': [620, 'square'], '아담': [440, 'square'] };
  function tone(f, dur, vol = 0.035, type = wave, slide = 0) {
    if (!on) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch { /* no audio: stay silent */ }
  }
  return {
    voice(name) { [pitch, wave] = VOICES[name] ?? [520, 'triangle']; },
    blip() { tone(pitch * (0.96 + Math.random() * 0.08), 0.035, 0.03); },
    next() { tone(880, 0.05, 0.03, 'square'); },
    move() { tone(990, 0.03, 0.025, 'square'); },
    ok() { tone(660, 0.07, 0.04, 'square'); setTimeout(() => tone(990, 0.1, 0.04, 'square'), 70); },
    wrong() { tone(180, 0.25, 0.05, 'sawtooth', -60); },
    toggle() { on = !on; return on; },
  };
}

export const PLAY_CSS = `
  .hud { position: fixed; left: 14px; top: 14px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; pointer-events: none; z-index: 3; }
  .badge, .hint { background: rgba(28,26,23,0.88); color: #f7f3e8; border: 2px solid #a8781e;
    box-shadow: 0 0 0 2px #1c1a17, 3px 3px 0 2px rgba(0,0,0,0.25); padding: 6px 12px; font-size: 16px; }
  .badge .book { color: #f2cf55; margin-right: 10px; }
  .hint { font-size: 14px; color: #ebe3cf; }
  .hint::before { content: '▶ '; color: #f2cf55; }
  .endcard[hidden], .hint[hidden], .talk[hidden], .talk [hidden], .pcanvas[hidden] { display: none !important; }

  /* ---- speech balloons ---- */
  .talk { position: fixed; inset: 0; z-index: 3; pointer-events: none; }
  .bal-slot { position: absolute; width: min(46vw, 566px); pointer-events: auto; cursor: pointer; }
  .bal-slot.top { right: calc(24px + 150px); top: 26px; }
  .bal-slot.bottom { left: calc(24px + 150px); bottom: 26px; }
  .bal-slot.dim .bal, .bal-slot.dim .tail { filter: brightness(0.82); }
  .bal { background: #2a2521; padding: 3px; width: min(46vw, 560px); }
  .bal .in { min-height: 92px; padding: 18px 30px 12px; box-sizing: border-box; color: #2b2620;
    background:
      radial-gradient(circle at 20% 30%, rgba(255,255,255,0.35), transparent 45%),
      radial-gradient(circle at 80% 80%, rgba(120,110,95,0.18), transparent 50%),
      repeating-linear-gradient(17deg, rgba(0,0,0,0.025) 0 2px, transparent 2px 5px),
      #d8d4cb; }
  .bal .line { font-size: 21px; line-height: 1.7; white-space: pre-wrap; word-break: keep-all; min-height: 3.2em; }
  .bal .prompt { font-size: 14px; color: #6d6558; margin-bottom: 4px; }
  .bal .opts { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
  .bal .opts li { font-size: 19px; line-height: 1.5; padding: 3px 10px 3px 40px; position: relative; word-break: keep-all; animation: optin 0.2s steps(3) both; }
  .bal .opts li .r { display: block; color: #7a7264; font-size: 13px; margin-left: 1.4em; }
  .bal .opts li.hot { background: linear-gradient(90deg, rgba(240,205,90,0.0), rgba(240,205,90,0.55) 12%, rgba(240,205,90,0.55) 88%, rgba(240,205,90,0)); }
  .bal .opts li.hot::before { content: ''; position: absolute; left: 4px; top: 10px; width: 30px; height: 12px;
    background: no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 12'%3E%3Cpath d='M1 6 Q9 0 29 5 L22 6 L29 7 Q9 12 1 6Z' fill='%2394bfe0' stroke='%23304860' stroke-width='1'/%3E%3Cpath d='M4 6 L27 6' stroke='%23304860' stroke-width='0.8'/%3E%3C/svg%3E");
    animation: nudge 0.6s steps(2) infinite; }
  .bal .opts li.picked { animation: picked 0.4s steps(2) 2; }
  .bal .opts li.wrong { background: rgba(196,80,60,0.3); }
  .bal .foot { display: flex; justify-content: space-between; align-items: flex-end; min-height: 16px; }
  .bal .ref { color: #7a7264; font-size: 13px; }
  .bal .next { color: #6a5a3a; font-size: 13px; animation: blink 0.9s steps(2) infinite; }
  /* tail: dark triangle with a paper triangle inside, pointing at the speaker */
  .tail { position: absolute; width: 28px; height: 30px; margin-left: -14px; left: 50%; }
  .tail, .tail i { clip-path: polygon(0 0, 100% 0, 30% 100%); }
  .tail { background: #2a2521; }
  .tail i { position: absolute; left: 4px; top: 0; width: 18px; height: 22px; background: #d8d4cb; }
  .bal-slot.top .tail, .bal-slot.tail-down .tail { top: calc(100% - 4px); bottom: auto; transform: none; }
  .bal-slot.bottom .tail, .bal-slot.tail-up .tail { top: auto; bottom: calc(100% - 4px); transform: scaleY(-1); }
  .bal-slot.tail-down .tail { top: calc(100% - 4px); bottom: auto; transform: none; }
  /* portrait overlaps the balloon corner; name small beside it */
  .face { position: absolute; width: 168px; height: 168px; }
  .bal-slot.top .face { right: -150px; top: -14px; }
  .bal-slot.bottom .face { left: -150px; bottom: -14px; }
  .face .pimg, .face canvas { width: 100%; height: 100%; display: block; object-fit: cover; image-rendering: auto;
    clip-path: polygon(3% 2%, 97% 0, 100% 96%, 2% 100%); filter: drop-shadow(2px 3px 0 rgba(0,0,0,0.35)); }
  .face canvas { image-rendering: pixelated; }
  .bal-slot .name { position: absolute; color: #f4efe2; font-size: 16px; letter-spacing: 0.08em; text-shadow: 0 0 3px #000, 1px 1px 0 #000, -1px -1px 0 #000; white-space: nowrap; }
  .bal-slot.top .name { right: -150px; top: 158px; width: 168px; text-align: right; }
  .bal-slot.bottom .name { left: -150px; bottom: -32px; width: 168px; text-align: right; }

  /* "next" marker variants: default ▼ inside the balloon;
     .next-b = gold arrow bobbing on the balloon's lower-right corner;
     .next-c = small spinning gem at the bottom centre */
  .cont { position: absolute; display: none; pointer-events: none; }
  .talk.next-b .bal .next, .talk.next-c .bal .next { display: none; }
  .talk.next-b .bal-slot.ready .cont, .talk.next-c .bal-slot.ready .cont { display: block; }
  .talk.next-b .cont { right: 18px; bottom: -10px; width: 20px; height: 16px; background: #2a2521;
    clip-path: polygon(0 0, 100% 0, 50% 100%); animation: bob 0.7s steps(2) infinite; }
  .talk.next-b .cont i { position: absolute; left: 4px; top: 2px; width: 12px; height: 9px; background: #e8b730; clip-path: polygon(0 0, 100% 0, 50% 100%); }
  .talk.next-c .cont { left: 50%; bottom: -9px; width: 16px; height: 16px; margin-left: -8px; background: #2a2521; transform: rotate(45deg); animation: gem 1.2s steps(6) infinite; }
  .talk.next-c .cont i { position: absolute; inset: 3px; background: linear-gradient(135deg, #fff2b0, #e0a823 60%, #9c6a12); }
  @keyframes bob { 50% { transform: translateY(4px); } }
  @keyframes gem { from { transform: rotate(45deg) scaleX(1); } 50% { transform: rotate(45deg) scaleX(0.3); } to { transform: rotate(45deg) scaleX(1); } }

  /* narration band */
  .narr { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); width: min(90vw, 860px); pointer-events: auto; cursor: pointer;
    background: linear-gradient(180deg, rgba(22,20,18,0.9), rgba(12,11,10,0.9)); border-top: 2px solid #8a6a32; border-bottom: 2px solid #8a6a32;
    padding: 16px 28px 10px; box-sizing: border-box; color: #ebe3cf; text-align: center; }
  .narr .line { font-size: 19px; line-height: 1.7; white-space: pre-wrap; word-break: keep-all; min-height: 1.7em; }
  .narr .foot { display: flex; justify-content: space-between; font-size: 13px; color: #a59d8c; }
  .narr .next { color: #f2cf55; animation: blink 0.9s steps(2) infinite; }

  /* motion: short stepped moves, like sprite-era UI */
  .bal.pop { animation: balpop 0.2s steps(4) both; }
  .tail.pop { animation: tailpop 0.24s steps(3) both; }
  .bal-slot.top .bal.pop { transform-origin: 70% 100%; }
  .bal-slot.bottom .bal.pop { transform-origin: 30% 0; }
  .bal-slot.top .face.enter { animation: inR 0.24s steps(4) both; }
  .bal-slot.bottom .face.enter { animation: inL 0.24s steps(4) both; }
  .narr.opening { animation: narrin 0.2s steps(4) both; }
  .talk.closing .bal-slot, .talk.closing .narr { animation: fadeout 0.16s steps(3) both; }
  .bal-slot.shake { animation: shake 0.42s steps(6); }
  @keyframes balpop { from { transform: scale(0.2); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes tailpop { 0%, 40% { opacity: 0; } to { opacity: 1; } }
  @keyframes inR { from { transform: translateX(40px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes inL { from { transform: translateX(-40px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes narrin { from { transform: translateX(-50%) scaleY(0.1); opacity: 0; } to { transform: translateX(-50%); opacity: 1; } }
  @keyframes fadeout { to { opacity: 0; } }
  @keyframes shake { 0%,100% { transform: none; } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(2px); } }
  @keyframes optin { from { transform: translateX(-10px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes picked { 50% { background: rgba(240,205,90,0.9); } }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes nudge { 50% { transform: translateX(3px); } }

  .endcard { position: fixed; left: 50%; top: 45%; transform: translate(-50%, -50%); z-index: 5; text-align: center;
    background: rgba(20,22,38,0.95); border: 3px solid #d6a62e; box-shadow: 0 0 0 3px #1c1a17, 4px 5px 0 3px rgba(0,0,0,0.25);
    padding: 22px 34px; color: #f7f3e8; }
  .endcard .t { font-size: 22px; color: #f2cf55; white-space: pre-line; line-height: 1.6; }
  .endcard .s { margin-top: 12px; font-size: 13px; color: #9a958a; }
  @media (max-width: 760px) {
    .bal-slot { width: calc(100vw - 120px); }
    .bal-slot.top { right: 104px; top: 70px; } .bal-slot.bottom { left: 104px; bottom: 30px; }
    .face { width: 96px; height: 96px; }
    .bal-slot.top .face { right: -96px; } .bal-slot.bottom .face { left: -96px; }
    .bal-slot.bottom .name { left: -96px; width: 96px; }
    .bal .line, .bal .opts li { font-size: 15px; } .bal .in { padding: 12px 16px 8px; }
  }
`;
