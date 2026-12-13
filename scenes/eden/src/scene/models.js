import { createModelPlacer } from './models-core.js';

/**
 * Free background models (Polyfork, CC BY 4.0, credits in assets/models/CREDITS.md),
 * embedded in the bundle so the page stays one offline file.
 *
 * placeModel(key, opts) returns a Group right away and fills it once the GLB
 * has parsed, so scene layout code stays synchronous. ready() resolves when
 * every requested model is in.
 */
import appleTree from '../../assets/models/apple-tree-ef0ba0.glb';
import palmTree from '../../assets/models/palm-tree-a307da.glb';
import roundBush from '../../assets/models/round-bush-cd2ac0.glb';
import myrtleBush from '../../assets/models/myrtle-bush-de6abf.glb';
import fernPlant from '../../assets/models/fern-plant-1559b8.glb';
import treeFern from '../../assets/models/tree-fern-78320e.glb';
import lotus from '../../assets/models/lotus-flower-cluster-bc129a.glb';
import wildflower from '../../assets/models/wildflower-68d3a1.glb';
import cattail from '../../assets/models/cattail-reed-6abbb3.glb';
import mediumRock from '../../assets/models/medium-rock-e08405.glb';
import boulder from '../../assets/models/large-boulder-a29b99.glb';
import riverStones from '../../assets/models/river-stone-cluster-0b55bc.glb';
import sheepGlb from '../../assets/models/sheep-base.glb';
import lionGlb from '../../assets/models/lion-base.glb';
import deerGlb from '../../assets/models/forest-deer-fe648d.glb';
import rabbitGlb from '../../assets/models/forest-rabbit-ea2da0.glb';
import foxGlb from '../../assets/models/red-fox-5c3bc0.glb';

const SRC = {
  appleTree, palmTree, roundBush, myrtleBush, fernPlant, treeFern, lotus, wildflower,
  cattail, mediumRock, boulder, riverStones, sheep: sheepGlb, lion: lionGlb, deer: deerGlb, rabbit: rabbitGlb, fox: foxGlb,
};

export const { placeModel, poseClip, ready } = createModelPlacer(SRC);
