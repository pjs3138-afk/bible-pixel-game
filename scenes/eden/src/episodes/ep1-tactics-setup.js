import { tacticsLook } from '../play/tactics.js';
// map v7 (JS GPT 2026-12-15, prompt ep1-map-prompt-v7-fine.md), fitted by tools/map_fit.py --down 2
import map from '../../assets/maps/ep1-map-v7-tactics.png';
import eveHi from '../../assets/sprites/eve-5walk-hi.png';
import adamHi from '../../assets/sprites/adam-5walk-hi.png';
import serpentHi from '../../assets/sprites/serpent-2-hi.png';

globalThis.__episodeOverride = tacticsLook({
  map,
  // sprites: the 2x sheets JS drew on 2026-12-15 (v6 prompts), cut by tools/sheet_3x5.py --height 110 and
  // tools/sprite_from_sheet.py --frames 2 --height 100; w x h = one frame in sheet pixels
  sheets: {
    player: { sheet: eveHi, w: 81, h: 110 },
    adam: { sheet: adamHi, w: 65, h: 110 },
    serpent: { sheet: serpentHi, w: 92, h: 104 },
  },
  // portraits: the original illustrations from ep1.js (JS 2026-12-15), not pixelated
  zoom: 1.4,
  // effects over the map picture (sample for JS 2026-12-15); fx: null turns them off, ?fx=0 in the URL too
  fx: { water: true, rays: true },
  // Episode flow text (JS sketch 2026-12-15). Verse: 개역개정 창세기 3:1. Explanation and lesson need JS's review.
  opening: {
    title: '뱀의 질문',
    verse: '그런데 뱀은 여호와 하나님이 지으신 들짐승 중에 가장 간교하니라 뱀이 여자에게 물어 이르되 하나님이 참으로 너희에게 동산 모든 나무의 열매를 먹지 말라 하시더냐',
    verseRef: '창세기 3:1',
    situation: '하나님은 에덴동산의 모든 나무 열매를 먹어도 된다고 하시고, 선악을 알게 하는 나무의 열매만 먹지 말라고 하셨어요(창 2:16-17). 어느 날 하와가 동산 중앙의 나무 곁으로 갔을 때, 들짐승 중에 가장 간교한 뱀이 말을 걸어왔어요.',
    stage: 'STAGE 1',
    goal: '동산 중앙의 나무로 가서 뱀의 질문에 답하세요',
  },
  lesson: {
    kicker: '창세기 3:1-4 돌아보기',
    title: '말씀을 정확히 기억하기',
    resultFirst: '하와는 하나님이 실제로 하신 말씀을 바로 떠올렸어요. 그러자 뱀은 "결코 죽지 아니하리라"(3:4)며 이번에는 말씀을 정면으로 부정했어요.',
    resultRetry: '{n}번째에 하나님이 실제로 하신 말씀을 찾았어요. 그러자 뱀은 "결코 죽지 아니하리라"(3:4)며 이번에는 말씀을 정면으로 부정했어요.',
    explain: '뱀은 "모든 나무"라는 말로 하나님의 넉넉한 허락은 감추고 금지만 크게 보이게 했어요. 하나님이 인색한 분인 것처럼 느끼게 해서 말씀을 의심하게 만든 거예요. 그다음에는 경고 자체를 거짓이라고 말했어요.',
    moral: '유혹은 하나님의 말씀을 살짝 비트는 데서 시작해요. 말씀을 정확히 알고 기억하면 거짓을 가려낼 수 있어요.',
    verse: '내가 주께 범죄하지 아니하려 하여 주의 말씀을 내 마음에 두었나이다',
    verseRef: '시편 119:11',
    next: '창세기 3:6',
  },
});
