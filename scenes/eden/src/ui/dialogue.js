/**
 * Tactics-RPG style story UI: a chapter badge and step counter at the top, and
 * a framed dialogue window at the bottom with a portrait, speaker name, a
 * typewriter line and a blinking advance marker. DOM only; no Three.js here.
 */
export function createDialogueUI(root) {
  root.insertAdjacentHTML('beforeend', `
    <div class="hud-top">
      <div class="badge"><span class="book"></span><span class="place"></span></div>
      <div class="step">STEP <b class="n">1</b><span class="of">/ 6</span></div>
    </div>
    <div class="dlg" role="dialog" aria-live="polite">
      <div class="portrait"><canvas width="112" height="112"></canvas></div>
      <div class="body">
        <div class="who"></div>
        <div class="line"></div>
        <div class="ref"></div>
      </div>
      <div class="next" aria-hidden="true">▼</div>
    </div>
    <div class="choices" hidden><div class="prompt"></div><ol></ol></div>`);
  const $ = (s) => root.querySelector(s);
  const el = { book: $('.book'), place: $('.place'), n: $('.n'), of: $('.of'), dlg: $('.dlg'), who: $('.who'),
    line: $('.line'), ref: $('.ref'), portrait: $('.portrait'), canvas: $('.portrait canvas'), next: $('.next'),
    choices: $('.choices'), prompt: $('.choices .prompt'), list: $('.choices ol') };
  let full = '';
  return {
    el,
    setChapter(book, place) { el.book.textContent = book; el.place.textContent = place; },
    setStep(i, total) { el.n.textContent = String(i + 1); el.of.textContent = `/ ${total}`; },
    show(step) {
      full = step.text;
      el.who.textContent = step.speaker?.name ?? step.speaker ?? '';
      el.ref.textContent = step.ref ?? '';
      el.dlg.classList.toggle('narration', !step.speaker);
      el.portrait.hidden = !step.speaker;
    },
    /** Choice menu: highlight = index under the cursor, picked = confirmed index or -1. */
    choice(c, highlight, picked) {
      el.choices.hidden = !c;
      if (!c) return;
      if (el.list.dataset.key !== c.prompt) {
        el.prompt.textContent = c.prompt;
        el.list.innerHTML = c.options.map((o) => `<li>${o}</li>`).join('');
        el.list.dataset.key = c.prompt;
      }
      [...el.list.children].forEach((li, i) => {
        li.classList.toggle('hot', i === highlight && picked < 0);
        li.classList.toggle('right', picked >= 0 && i === picked && i === c.answer);
        li.classList.toggle('dim', picked >= 0 && i !== picked);
      });
    },
    /** Reveal the line up to `chars` characters; returns true when complete. */
    type(chars) {
      const n = Math.min(full.length, Math.floor(chars));
      el.line.textContent = full.slice(0, n);
      const done = n >= full.length;
      el.next.style.visibility = done ? 'visible' : 'hidden';
      return done;
    },
    length() { return full.length; },
  };
}

export const DIALOGUE_CSS = `
  .hud-top { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); width: min(94vw, 1100px);
    display: flex; justify-content: space-between; align-items: center; pointer-events: none; z-index: 3; }
  .badge, .step { background: rgba(28,26,23,0.86); color: #f7f3e8; border: 2px solid #a8781e;
    box-shadow: 0 0 0 2px #1c1a17, 3px 3px 0 2px rgba(0,0,0,0.25); padding: 6px 12px; }
  .badge .book { color: #f2cf55; margin-right: 10px; }
  .step b { color: #f2cf55; font-size: 22px; margin: 0 4px; }
  .step .of { color: #bdb7a9; }
  .dlg { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); width: min(94vw, 1100px);
    min-height: 132px; display: flex; gap: 16px; align-items: stretch; z-index: 3; cursor: pointer;
    background: linear-gradient(180deg, #2e2a25, #1c1a17);
    border: 3px solid #d6a62e; box-shadow: 0 0 0 3px #1c1a17, inset 0 0 0 2px #6e4e33, 4px 5px 0 3px rgba(0,0,0,0.25);
    padding: 12px 16px; color: #f7f3e8; }
  .dlg .portrait { flex: 0 0 112px; height: 112px; border: 3px solid #a8781e; box-shadow: 0 0 0 2px #1c1a17; background: #3f3a33; }
  .dlg .portrait canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
  .dlg .body { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .dlg .who { color: #f2cf55; font-size: 20px; letter-spacing: 0.04em; }
  .dlg .line { font-size: 20px; line-height: 1.55; white-space: pre-wrap; word-break: keep-all; min-height: 2.2em; }
  .dlg .ref { margin-top: auto; color: #bdb7a9; font-size: 14px; text-align: right; }
  .dlg.narration { font-style: normal; }
  .dlg.narration .line { color: #ebe3cf; }
  .dlg .next { position: absolute; right: 14px; bottom: 8px; color: #f2cf55; font-size: 14px; animation: blink 0.9s steps(2) infinite; }
  .choices { position: fixed; left: 50%; top: 42%; transform: translate(-50%, -50%); z-index: 4; width: min(88vw, 640px);
    background: rgba(28,26,23,0.94); border: 3px solid #d6a62e; box-shadow: 0 0 0 3px #1c1a17, 4px 5px 0 3px rgba(0,0,0,0.25);
    padding: 14px 18px 10px; color: #f7f3e8; }
  .choices .prompt { color: #f2cf55; font-size: 18px; margin-bottom: 10px; }
  .choices ol { margin: 0; padding: 0; list-style: none; counter-reset: c; }
  .choices li { counter-increment: c; font-size: 18px; line-height: 1.5; padding: 7px 10px 7px 34px; margin-top: 10px; position: relative; margin-bottom: 6px;
    border: 2px solid #5b5852; background: #2e2a25; word-break: keep-all; }
  .choices li::before { content: counter(c); position: absolute; left: 10px; color: #9a958a; }
  .choices li.hot { border-color: #f2cf55; background: #3f3a33; }
  .choices li.hot::before { content: '▶'; color: #f2cf55; }
  .choices li.right { border-color: #93c461; background: #24492a; }
  .choices li.right::after { content: '성경 말씀!'; position: absolute; right: 10px; top: -11px; color: #1c1a17; background: #93c461; font-size: 12px; line-height: 1; padding: 3px 6px; border: 2px solid #1c1a17; }
  .choices li.dim { opacity: 0.45; }
  @keyframes blink { 50% { opacity: 0; } }
  @media (max-width: 620px) {
    .dlg { min-height: 112px; gap: 10px; padding: 10px; }
    .dlg .portrait { flex-basis: 72px; height: 72px; }
    .dlg .who { font-size: 16px; } .dlg .line { font-size: 16px; }
    .badge, .step { font-size: 13px; }
  }
`;
