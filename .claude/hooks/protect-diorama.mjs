#!/usr/bin/env node
// PreToolUse hook: keep the vendored diorama skill (sloemo01/diorama, MIT) pristine.
// Edits to .claude/skills/diorama/ are not silently allowed: Claude Code asks the
// user first, so a deliberate upgrade still works but an accidental change does not.
import { readFileSync } from 'node:fs';

const PROTECTED = /(^|[\s\/\\=])\.claude[\/\\]skills[\/\\]diorama([\/\\]|$)/;
const REASON =
  '.claude/skills/diorama/ 는 외부에서 가져온 MIT 스킬(sloemo01/diorama v5.7.0) 원본입니다. ' +
  '원본을 그대로 두어야 새 버전으로 교체하기 쉽습니다. 장면 코드는 장면 폴더에 복사해서 고치세요. ' +
  '스킬 업그레이드처럼 의도한 변경일 때만 허용하세요.';

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // never break the session on malformed input
}

const tool = input.tool_name || '';
const ti = input.tool_input || {};
let hit = false;

if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
  hit = PROTECTED.test(ti.file_path || ti.notebook_path || '');
} else if (tool === 'Bash') {
  // Check each simple command on its own. Reading or running the skill's scripts is
  // fine, and so is copying templates OUT of it (cp/rsync: only the destination counts).
  const writes = /(\bsed\s+-i|\brm\b|\bmv\b|\btee\b|\btruncate\b|\bgit\s+(checkout|restore|rm|mv)\b|>>?|\bnpm\s+(i|install)\b|\bpatch\b)/;
  const segments = (ti.command || '').replace(/["']/g, '').split(/&&|\|\||;|\|/);
  hit = segments.some((seg) => {
    if (!PROTECTED.test(seg)) return false;
    const words = seg.trim().split(/\s+/);
    if (/^(cp|rsync)$/.test(words[0])) return PROTECTED.test(' ' + words[words.length - 1]);
    return writes.test(seg);
  });
}

if (hit) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: REASON,
      },
    })
  );
}
process.exit(0);
