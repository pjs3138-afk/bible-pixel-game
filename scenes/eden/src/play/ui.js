/**
 * Story UI for the episode player (DOM only):
 *  - top left: chapter badge and the current goal ("hint")
 *  - bottom: dialogue window. Text or choices on the left, portrait on the right
 *  - end card in the middle when the episode is over
 * Click / tap / Space / Enter advances; arrow keys or the mouse pick a choice.
 */
export function createPlayUI(root) {
  root.insertAdjacentHTML('beforeend', `
    <div class="hud">
      <div class="badge"><span class="book"></span><span class="place"></span></div>
      <div class="hint" hidden></div>
    </div>
    <div class="dlg" hidden role="dialog" aria-live="polite">
      <div class="body">
        <div class="who"></div>
        <div class="line"></div>
        <div class="prompt" hidden></div>
        <ol class="opts" hidden></ol>
        <div class="ref"></div>
      </div>
      <div class="portrait"><canvas width="48" height="48"></canvas><img class="pimg" alt="" hidden><div class="plate"></div></div>
      <div class="next" aria-hidden="true">▼</div>
    </div>
    <div class="endcard" hidden><div class="t"></div><div class="s">다시 하려면 새로고침</div></div>`);
  const $ = (s) => root.querySelector(s);
  const el = {
    book: $('.book'), place: $('.place'), hint: $('.hint'), dlg: $('.dlg'), who: $('.who'), line: $('.line'),
    prompt: $('.prompt'), opts: $('.opts'), ref: $('.ref'), portrait: $('.portrait'), portraitCanvas: $('.portrait canvas'),
    plate: $('.portrait .plate'), pimg: $('.portrait .pimg'), next: $('.next'), end: $('.endcard'), endT: $('.endcard .t'),
  };

  const CPS = 24; // typed characters per second
  let mode = null; // 'say' | 'choose' | 'end'
  let full = '', start = 0, done = false, resolve = null, hot = 0, nOpts = 0, portraitFn = null;
  const now = () => performance.now() / 1000;

  function openBox({ name, onPortrait }) {
    el.dlg.hidden = false;
    el.portrait.hidden = !onPortrait;
    el.plate.textContent = name ?? '';
    el.who.textContent = name ?? '';
    el.dlg.classList.toggle('narration', !name);
    portraitFn = onPortrait;
    onPortrait?.();
  }
  function finish(value) {
    const r = resolve; resolve = null; mode = null;
    r?.(value);
  }
  function advance() {
    if (mode === 'say') {
      if (!done) { start = -1e9; return; } // show the whole line first
      finish();
    } else if (mode === 'choose') {
      finish(hot);
    } else if (mode === 'end') {
      // stays
    }
  }
  function highlight(i) {
    hot = (i + nOpts) % nOpts;
    [...el.opts.children].forEach((li, k) => li.classList.toggle('hot', k === hot));
  }

  el.dlg.addEventListener('click', (e) => {
    if (mode === 'choose') {
      const li = e.target.closest('li');
      if (li) { highlight([...el.opts.children].indexOf(li)); advance(); }
      return;
    }
    advance();
  });
  el.opts.addEventListener('pointermove', (e) => {
    const li = e.target.closest('li');
    if (li) highlight([...el.opts.children].indexOf(li));
  });
  window.addEventListener('keydown', (e) => {
    if (!mode) return;
    if (mode === 'choose' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { highlight(hot + (e.key === 'ArrowUp' ? -1 : 1)); e.preventDefault(); }
    if (e.key === 'Enter' || e.key === ' ') { advance(); e.preventDefault(); }
  });

  return {
    el,
    setChapter(book, place) { el.book.textContent = book; el.place.textContent = place; },
    setHint(text) { el.hint.hidden = !text; el.hint.textContent = text ?? ''; },
    say({ name, text, ref, onPortrait }) {
      openBox({ name, onPortrait });
      el.line.hidden = false; el.prompt.hidden = true; el.opts.hidden = true;
      el.ref.textContent = ref ?? '';
      full = text; start = now(); done = false; mode = 'say';
      return new Promise((r) => { resolve = r; });
    },
    choose({ prompt, options, speaker, onPortrait }) {
      openBox({ name: speaker?.name, onPortrait });
      el.who.textContent = '';
      el.line.hidden = true; el.prompt.hidden = false; el.opts.hidden = false;
      el.prompt.textContent = prompt;
      el.opts.innerHTML = options.map((o) => `<li><span class="t">${o.text}</span>${o.ref ? `<span class="r">${o.ref}</span>` : ''}</li>`).join('');
      el.ref.textContent = '';
      nOpts = options.length; highlight(0);
      el.next.style.visibility = 'hidden';
      mode = 'choose';
      return new Promise((r) => { resolve = r; });
    },
    endCard(text) {
      el.dlg.hidden = true;
      el.end.hidden = false; el.endT.textContent = text;
      mode = 'end';
      return new Promise(() => {});
    },
    /** Show a painted portrait (url) instead of the live canvas; null switches back. */
    portraitImage(url) {
      el.pimg.hidden = !url; el.portraitCanvas.style.display = url ? 'none' : '';
      if (url && el.pimg.getAttribute('src') !== url) el.pimg.src = url;
    },
    hideDialogue() { el.dlg.hidden = true; portraitFn = null; },
    tick(t) {
      if (mode === 'say') {
        const n = Math.min(full.length, Math.floor((now() - start) * CPS));
        if (el.line.textContent.length !== n) el.line.textContent = full.slice(0, n);
        done = n >= full.length;
        el.next.style.visibility = done ? 'visible' : 'hidden';
      }
      // Portraits are live renders; refresh a few times a second.
      if (portraitFn && Math.floor(t * 8) !== Math.floor((t - 1 / 60) * 8)) portraitFn();
    },
  };
}

export const PLAY_CSS = `
  .hud { position: fixed; left: 14px; top: 14px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; pointer-events: none; z-index: 3; }
  .badge, .hint { background: rgba(28,26,23,0.88); color: #f7f3e8; border: 2px solid #a8781e;
    box-shadow: 0 0 0 2px #1c1a17, 3px 3px 0 2px rgba(0,0,0,0.25); padding: 6px 12px; font-size: 16px; }
  .badge .book { color: #f2cf55; margin-right: 10px; }
  .hint { font-size: 14px; color: #ebe3cf; }
  .hint::before { content: '▶ '; color: #f2cf55; }
  .dlg { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); width: min(94vw, 980px);
    min-height: 150px; display: flex; gap: 16px; align-items: stretch; z-index: 3; cursor: pointer; box-sizing: border-box;
    background: linear-gradient(180deg, rgba(38,44,70,0.96), rgba(20,22,38,0.96));
    border: 3px solid #d6a62e; box-shadow: 0 0 0 3px #1c1a17, inset 0 0 0 2px #6e4e33, 4px 5px 0 3px rgba(0,0,0,0.25);
    padding: 14px 18px; color: #f7f3e8; }
  .dlg[hidden], .endcard[hidden], .hint[hidden], .dlg [hidden] { display: none !important; }
  .dlg .body { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .dlg .who { color: #f2cf55; font-size: 20px; letter-spacing: 0.04em; min-height: 1em; }
  .dlg .line { font-size: 20px; line-height: 1.6; white-space: pre-wrap; word-break: keep-all; min-height: 2.2em; }
  .dlg.narration .line { color: #ebe3cf; }
  .dlg .ref { margin-top: auto; color: #bdb7a9; font-size: 14px; }
  .dlg .prompt { color: #f2cf55; font-size: 18px; }
  .dlg .opts { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
  .dlg .opts li { font-size: 17px; line-height: 1.45; padding: 7px 10px 7px 34px; position: relative; word-break: keep-all;
    border: 2px solid #4a4e68; background: rgba(255,255,255,0.04); }
  .dlg .opts li .r { display: block; color: #9a958a; font-size: 13px; }
  .dlg .opts li.hot { border-color: #f2cf55; background: rgba(242,207,85,0.12); }
  .dlg .opts li.hot::before { content: '☞'; position: absolute; left: 8px; top: 6px; color: #f2cf55; font-size: 18px; animation: nudge 0.6s steps(2) infinite; }
  .dlg .portrait { flex: 0 0 120px; display: flex; flex-direction: column; gap: 6px; }
  .dlg .portrait canvas { width: 120px; height: 120px; display: block; image-rendering: pixelated; border: 3px solid #a8781e; box-shadow: 0 0 0 2px #1c1a17; background: #3f3a33; box-sizing: border-box; }
  .dlg .portrait .pimg { width: 120px; height: 120px; display: block; image-rendering: pixelated; border: 3px solid #a8781e; box-shadow: 0 0 0 2px #1c1a17; box-sizing: border-box; object-fit: cover; }
  .dlg .portrait .plate { text-align: center; color: #f2cf55; font-size: 14px; }
  .dlg .next { position: absolute; right: 150px; bottom: 8px; color: #f2cf55; font-size: 14px; animation: blink 0.9s steps(2) infinite; }
  .dlg.narration .next { right: 14px; }
  .endcard { position: fixed; left: 50%; top: 45%; transform: translate(-50%, -50%); z-index: 5; text-align: center;
    background: rgba(20,22,38,0.95); border: 3px solid #d6a62e; box-shadow: 0 0 0 3px #1c1a17, 4px 5px 0 3px rgba(0,0,0,0.25);
    padding: 22px 34px; color: #f7f3e8; }
  .endcard .t { font-size: 22px; color: #f2cf55; white-space: pre-line; line-height: 1.6; }
  .endcard .s { margin-top: 12px; font-size: 13px; color: #9a958a; }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes nudge { 50% { transform: translateX(3px); } }
  @media (max-width: 620px) {
    .dlg { min-height: 120px; gap: 10px; padding: 10px; }
    .dlg .portrait { flex-basis: 76px; } .dlg .portrait canvas, .dlg .portrait .pimg { width: 76px; height: 76px; }
    .dlg .who, .dlg .line { font-size: 16px; } .dlg .opts li { font-size: 14px; }
    .dlg .next { right: 100px; }
  }
`;
