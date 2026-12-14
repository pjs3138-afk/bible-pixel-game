import { createEpisodePlayer } from '../play/engine.js';
import eveSheet from '../../assets/sprites/eve-5walk.png';
import adamSheet from '../../assets/sprites/adam-5walk.png';
import serpentSheet from '../../assets/sprites/serpent-2.png';
import mapImage from '../../assets/maps/ep1-map.png';
import adamFace from '../../assets/portraits/adam.jpg';
import eveFace from '../../assets/portraits/eve.jpg';
import serpentFace from '../../assets/portraits/serpent.jpg';

/**
 * Episode 1 (Genesis 3:1-7), first beat: walk to the tree in the middle of the
 * garden, the serpent speaks, answer with what God actually said (2:16-17).
 * Everything here is data for the shared episode player (play/engine.js);
 * a new episode copies this file and swaps map, sprites, spots and lines.
 */
// 10 x 6 (series rule). JS's sketch (2026-12-14): the start by the water, the
// walk along the middle and the event by the tree are all one level (1); only
// the back edge rises, with a high corner behind the tree.
const levels = [
  [2, 2, 2, 2, 3, 3, 3, 3, 3, 3],
  [1, 1, 1, 1, 2, 2, 2, 3, 3, 3],
  [1, 1, 1, 1, 1, 1, 1, 2, 2, 2],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];
const types = [
  'ggGggggGgg',
  'gggggggggg',
  'gggggdgggg',
  'wggddddggG',
  'wgggggggGg',
  'wggggggggg',
].map((r) => r.split(''));

// Tree of knowledge at the right end of the flat walk, in front of the high corner.
const TREE = [[3, 7]];
// The painted map (GPT, aligned to the ?guide=1 render) carries the trees and
// plants. Its back terraces do not match the block heights exactly, so only
// the flat level-1 ground is walkable.
const HIGH = [];
levels.forEach((row, r) => row.forEach((lv, c) => { if (lv >= 2) HIGH.push([r, c]); }));

createEpisodePlayer({
  chapter: { book: '창세기 3장', place: '에덴동산' },
  map: { levels, types, step: 0.5 },
  // Camera-space rectangle of the 1536 x 1024 guide render the map was painted over.
  backdrop: { src: mapImage, spriteScale: 1, frame: { halfW: 8.55, top: 6.156, bottom: -6.954 } },
  blocked: [...TREE, ...HIGH],
  player: { sheet: eveSheet, frames: 5, rows: 3, walkRows: [1, 0, 2, 0], aspect: 38 / 55, height: 1.24, start: [3, 1], yaw: -Math.PI / 4 + 0.9 },
  npcs: [
    { id: 'adam', sheet: adamSheet, frames: 5, rows: 3, walkRows: [1, 0, 2, 0], aspect: 32 / 55, height: 1.3, tile: [4, 1], yaw: -Math.PI / 4 + 0.9 },
    // Coiled at the front right of the tree, facing left toward whoever comes along the path.
    { id: 'serpent', sheet: serpentSheet, frames: 2, aspect: 45 / 50, height: 1.2, shade: false, tile: [4, 8], offset: [-0.1, -0.3], fixedFrame: 0, mirror: true, shadow: 0.28 },
  ],
  speakers: {
    serpent: { name: '뱀', img: serpentFace },
    player: { name: '하와', img: eveFace },
    adam: { name: '아담', img: adamFace },
  },
  decorate: () => ({ ready: Promise.resolve() }),
  // Layout guide for the painted map (?guide=1): start, flat walk, tree tile.
  guide: { start: [3, 1], tree: TREE, walk: [[3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [2, 6], [4, 6], [4, 7], [2, 7], [4, 8], [3, 8]] },
  intro: [
    { text: '그런데 뱀은 여호와 하나님이 지으신 들짐승 중에 가장 간교하니라', ref: '창세기 3:1' },
    { hint: '동산 중앙의 나무로 가 보세요 (칸을 누르면 이동)' },
  ],
  spots: [
    {
      id: 'serpent',
      tiles: TREE,
      stand: [[4, 7], [3, 6]], // left of the tree, the serpent is on the right
      script: [
        { who: 'serpent', text: '하나님이 참으로 너희에게 동산 모든 나무의 열매를 먹지 말라 하시더냐?', ref: '창세기 3:1' },
        {
          choice: {
            who: 'player',
            prompt: '하나님은 실제로 뭐라고 말씀하셨을까?',
            options: [
              {
                text: '동산 각종 나무의 열매는 임의로 먹되, 선악을 알게 하는 나무의 열매는 먹지 말라.',
                ref: '창세기 2:16-17',
                correct: true,
                reply: [
                  { text: '맞아요! 하나님은 모든 나무를 금하지 않으셨어요. 단 한 나무만 먹지 말라고 하셨지요.', ref: '창세기 2:16-17' },
                ],
              },
              {
                text: '동산의 어떤 나무 열매도 먹으면 안 돼.',
                reply: [
                  { text: '그건 뱀이 바꿔 놓은 말이에요. 하나님이 정말 하신 말씀을 다시 떠올려 볼까요?' },
                ],
              },
            ],
          },
        },
        { who: 'serpent', text: '너희가 결코 죽지 아니하리라', ref: '창세기 3:4' },
        { text: '뱀은 하나님의 말씀을 비틀어 거짓말을 했어요.' },
      ],
      after: [
        { hint: '' },
        { end: '에피소드 틀 시연 끝\n다음 장면: 창세기 3:6' },
      ],
    },
  ],
});
