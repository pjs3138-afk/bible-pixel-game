import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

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

const loader = new GLTFLoader();
const parsed = new Map();
const pending = [];
function load(key) {
  if (!parsed.has(key)) {
    const bytes = SRC[key];
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    parsed.set(key, loader.parseAsync(buf, ''));
  }
  return parsed.get(key);
}

/**
 * opts: height (world units, the model is scaled to it), yaw, tint (multiply
 * colour applied to the shared material, for nudging a kit toward the palette).
 * The returned group gets userData.mixer / userData.clips for rigged models.
 */
export function placeModel(key, { height = 1, yaw = 0, tint = null } = {}) {
  const holder = new THREE.Group();
  holder.rotation.y = yaw;
  const p = load(key).then((gltf) => {
    const rigged = gltf.animations.length > 0 && gltf.scene.getObjectByProperty('type', 'SkinnedMesh');
    const obj = rigged ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
    // Scale a wrapper, never the GLB root: roots can carry their own transform.
    const wrap = new THREE.Group();
    wrap.add(obj);
    wrap.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj, true);
    const s = height / Math.max(1e-3, box.max.y - box.min.y);
    wrap.scale.setScalar(s);
    wrap.position.y = -box.min.y * s;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.frustumCulled = false; // skinned bounds lag the pose
      if (tint) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(tint)); }
      o.material.metalness = 0; o.material.roughness = 1;
    });
    holder.add(wrap);
    if (gltf.animations.length) {
      const mixer = new THREE.AnimationMixer(obj);
      const clips = {};
      for (const c of gltf.animations) clips[c.name] = mixer.clipAction(c);
      holder.userData.mixer = mixer;
      holder.userData.clips = clips;
    }
  });
  pending.push(p);
  return holder;
}

/** Play one clip at an absolute time (deterministic for frozen QA frames). */
export function poseClip(holder, name, time) {
  const { mixer, clips } = holder.userData;
  if (!mixer || !clips[name]) return;
  for (const [n, a] of Object.entries(clips)) {
    if (n === name) { a.play(); a.enabled = true; a.setEffectiveWeight(1); } else a.enabled = false;
  }
  mixer.setTime(time % clips[name].getClip().duration);
}

export const ready = () => Promise.all(pending);
