import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

/** GLB placer over a table of embedded model bytes (see models.js for the Eden table). */
export function createModelPlacer(SRC) {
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
function placeModel(key, { height = 1, yaw = 0, tint = null } = {}) {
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
function poseClip(holder, name, time) {
  const { mixer, clips } = holder.userData;
  if (!mixer || !clips[name]) return;
  for (const [n, a] of Object.entries(clips)) {
    if (n === name) { a.play(); a.enabled = true; a.setEffectiveWeight(1); } else a.enabled = false;
  }
  mixer.setTime(time % clips[name].getClip().duration);
}

const ready = () => Promise.all(pending);
return { placeModel, poseClip, ready };
}
