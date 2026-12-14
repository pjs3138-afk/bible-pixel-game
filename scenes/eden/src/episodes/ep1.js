import { createEpisodePlayer } from '../play/engine.js';
import { createModelPlacer } from '../scene/models-core.js';
import { makeSerpent } from '../scene/cast.js';
import adamSheet from '../../assets/sprites/adam-td.png';
import appleTree from '../../assets/models/apple-tree-ef0ba0.glb';
import palmTree from '../../assets/models/palm-tree-a307da.glb';
import fernPlant from '../../assets/models/fern-plant-1559b8.glb';
import roundBush from '../../assets/models/round-bush-cd2ac0.glb';
import mediumRock from '../../assets/models/medium-rock-e08405.glb';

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
const PROPS = [
  // [row, col, height, model]
  [0, 0, 2.4, 'palmTree'], [1, 9, 2.2, 'palmTree'],
  [5, 2, 0.5, 'fernPlant'], [0, 4, 0.5, 'roundBush'], [2, 9, 0.4, 'roundBush'], [5, 5, 0.45, 'fernPlant'],
  [5, 8, 0.3, 'mediumRock'],
];

function decorate({ THREE, scene, tiles, look, at, put }) {
  const { placeModel, ready } = createModelPlacer({ appleTree, palmTree, fernPlant, roundBush, mediumRock });
  const treeSpot = at(...TREE[0]);
  const tree = put(placeModel('appleTree', { height: 2.6 }), treeSpot, 0.6);
  for (const [r, c, h, k] of PROPS) put(placeModel(k, { height: h }), at(r, c, k === 'palmTree' ? 0 : 0.1, k === 'palmTree' ? 0 : -0.1), r + c);

  // Serpent coiled at the foot of the tree on its screen-right side (the player
  // arrives on the left, so neither hides the other), head raised toward the player.
  const serpent = makeSerpent(look, { length: 2.4, radius: 0.07 });
  serpent.scale.setScalar(1.8);
  put(serpent, [treeSpot[0] + 0.3, treeSpot[1] + 0.3], -Math.PI / 4);
  return {
    ready: ready(),
    spots: { serpent: [serpent, tree] },
    // Click targets: the serpent or the tree itself.
    portraitTarget(who, out) { serpent.userData.head.getWorldPosition(out); out.y += 0.05; },
    arrowAnchor(id, out) { serpent.userData.head.getWorldPosition(out); out.y += 0.35; },
    update(t) {
      // Slow breathing sway of the raised head.
      serpent.userData.lay(serpent.userData.coil(0.9 + Math.sin(t * 1.6) * 0.04), Math.max(0, Math.sin(t * 2.3)) * 0.8);
    },
  };
}

createEpisodePlayer({
  chapter: { book: '창세기 3장', place: '에덴동산' },
  map: { levels, types, step: 0.5 },
  blocked: [...TREE, ...PROPS.map(([r, c]) => [r, c])],
  player: { sheet: adamSheet, aspect: 29 / 52, start: [3, 1], yaw: Math.PI * 0.75 },
  speakers: {
    serpent: { name: '뱀', portrait: 'serpent' },
    player: { name: '하와', portrait: 'player' },
  },
  decorate,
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
      stand: [[3, 6], [4, 7]], // left of the tree, the serpent is on the right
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
