---
name: ep-shot
description: Capture screenshots of an episode page (ep1.html, tactics play, diorama scene) at chosen moments and build a labelled before/after comparison image. Use when the user asks to see a scene, check a change, or compare two versions side by side.
argument-hint: "<page.html> [before.html] [cut description]"
---

# ep-shot: episode capture and comparison

Two Node scripts in `scripts/`, driven by headless Chromium. They replace the hand-run
"build, open, screenshot, paste side by side" loop behind the `*-compare.png` files.

## Requirements

- Node 18+ and `playwright-core` (or `playwright`) installed where Node can find it.
  In a scene folder: `npm i -D playwright-core`, then `npx playwright install chromium`
  once per machine. In Claude cloud sessions Playwright and Chromium are already installed.
- If Chromium lives somewhere unusual, set `CHROME_PATH`.

## 1. Capture: `scripts/shot.mjs`

```bash
node .claude/skills/ep-shot/scripts/shot.mjs <page.html|url> \
  --out shots/ --name ep1-v8 \
  --vp 1280x800:wide,390x844:phone \
  --steps "shot:title;key:Enter;wait:3;shot:start;walk:4,6;wait:4;shot:serpent"
```

- Waits for `window.__playReady` (episode pages), `window.__dioramaReady` or
  `window.__ready`, then `--wait` seconds (default 1.5).
- Steps, separated by `;`, run in order on every viewport:
  `wait:SEC`, `key:Enter`, `click:x,y`, `tile:x,y` (clicks a map tile via
  `window.__play.project`), `walk:x,y` (calls `window.__play.walkTo([x,y])`),
  `eval:JS`, `shot:label`.
- Files are named `<name>-<viewport tag>-<label>.png`.
- Exit code 1 means a page error, a `console.error`, or a failed step. Report those
  lines to the user; a clean run prints `"errors":0`.

Useful episode moments (ep1 to ep3 share the same engine): the title card appears on
load, `key:Enter` starts play, walking next to a `spots` entry opens its dialogue.
Read `window.__play.spots` to find tiles (`stand` tiles are where the player must be).

## 2. Compare: `scripts/compare.mjs`

```bash
node .claude/skills/ep-shot/scripts/compare.mjs out/ep1-v8-vs-v7.png \
  shots/ep1-v7-wide-start.png shots/ep1-v8-wide-start.png \
  --labels "이전(v7),변경(v8)" --title "ep1 시작 화면"

# pixel detail: crop the same box from each, enlarge without blurring
node .claude/skills/ep-shot/scripts/compare.mjs out/eve-zoom.png a.png b.png \
  --crop 500,300,200,150 --zoom 3 --labels "전,후"
```

`--cols N` wraps into rows. Judge pixel edges, outlines and dither on the zoomed
crop, never on the full frame.

## Workflow

1. Capture the old version and the new version with the same `--vp` and `--steps`,
   using different `--name` values. Keep scratch shots outside the repo (`/tmp` or a
   `shots/` folder; `shots/` is not ignored by git, so do not commit it).
2. Build one compare image per moment that matters, with Korean labels.
3. Look at the result yourself before sending it. Say what changed and anything that
   looks wrong.
4. Deliverables go to the project files folder, for example
   `/mnt/project-files/eden/play/<episode>-<topic>-compare.png`, following the
   existing naming there. Never overwrite an existing file in that folder without the
   user's go-ahead; pick a new suffix such as `-v2` instead.
