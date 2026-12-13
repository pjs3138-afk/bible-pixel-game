/**
 * Eden palette: 64 sRGB entries. The pixel preset snaps every final pixel to
 * one of these; the toon presets use the same family as authored base colours.
 * Keep the length at exactly 64: post.js declares vec3[64].
 */
export const PALETTE_HEX = [
  // paper and ink
  '#ffffff', '#f7f3e8', '#ebe3cf', '#1c1a17', '#2e2a25', '#3f3a33',
  // stone
  '#5b5852', '#7a766d', '#9a958a', '#bdb7a9', '#d8d2c2',
  // soil and bark
  '#3b2a1d', '#533a26', '#6e4e33', '#8a6543', '#a98159', '#c9a37a',
  // garden greens, dark to light
  '#1d3a24', '#24492a', '#2d5a30', '#386b35', '#457d3a', '#548f40',
  '#66a147', '#7bb352', '#93c461', '#add374', '#c8e290', '#8f8a3f',
  '#1f4a3e', '#2c6150',
  // river
  '#1d4f6e', '#24648a', '#2f7ea3', '#4199bb', '#5bb3cf', '#80cbe0',
  '#aee0ec', '#d8f2f7',
  // skin
  '#f2d2b0', '#e3b78f', '#cf9a70', '#b47b52', '#8e5a38',
  // hair
  '#2a1d16', '#4a3020', '#7a4f2c', '#b08040',
  // fruit
  '#7d1d22', '#a8282c', '#d23f3a', '#ef6b57',
  // gold (tree of life)
  '#a8781e', '#d6a62e', '#f2cf55', '#fbe9a0',
  // blossom
  '#e86f9a', '#f5a8c4', '#8f5fb8', '#b896d8',
  // accents (two olive entries carry fig-leaf clothing in GPT-sourced sprites)
  '#c46a2c', '#e89a48', '#6b6a2e', '#f4efe4',
];
if (PALETTE_HEX.length !== 64) throw new Error(`palette must have 64 entries, has ${PALETTE_HEX.length}`);

export const PALETTE_RGB = PALETTE_HEX.map((hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
});

/** Named colours. Materials sample these, nothing else. */
export const C = {
  paper: 0xf7f3e8, ink: 0x2e2a25,
  stoneDark: 0x5b5852, stone: 0x7a766d, stoneLight: 0x9a958a, stonePale: 0xbdb7a9,
  soilDark: 0x3b2a1d, soil: 0x533a26, bark: 0x6e4e33, barkLight: 0x8a6543, sand: 0xa98159, sandLight: 0xc9a37a,
  leafDeep: 0x1d3a24, leafDark: 0x24492a, leaf: 0x2d5a30, leafMid: 0x386b35, grassDark: 0x457d3a,
  grass: 0x548f40, grassMid: 0x66a147, grassLight: 0x7bb352, sprout: 0x93c461, lime: 0xadd374, limePale: 0xc8e290,
  palmDark: 0x1f4a3e, palm: 0x2c6150,
  waterDeep: 0x1d4f6e, water: 0x24648a, waterMid: 0x2f7ea3, waterLight: 0x4199bb, foam: 0xaee0ec,
  skin: 0xe3b78f, skinShade: 0xcf9a70, skinDark: 0xb47b52,
  hairDark: 0x2a1d16, hair: 0x4a3020, hairWarm: 0x7a4f2c,
  fruitDark: 0x7d1d22, fruit: 0xa8282c, fruitBright: 0xd23f3a,
  goldDark: 0xa8781e, gold: 0xd6a62e, goldBright: 0xf2cf55, goldPale: 0xfbe9a0,
  pink: 0xe86f9a, pinkPale: 0xf5a8c4, violet: 0x8f5fb8, lilac: 0xb896d8,
  oliveDark: 0x6b6a2e, olive: 0x8f8a3f,
  orange: 0xc46a2c, amber: 0xe89a48, wool: 0xf4efe4, woolShade: 0xd8d2c2, eye: 0x1c1a17,
};
