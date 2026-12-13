import * as THREE from 'three';
import { PixelPost } from './post.js';
import { createStrokedToon } from './stroked-toon.js';
import { createPixelStroke } from './pixel-stroke.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * One switch for the three render presets. Scene code asks look.mat(hex) for a
 * material and look.render(scene, camera) for a frame, and never touches the
 * post pipeline directly.
 */
export const PRESETS = ['pixel', 'stroked-toon', 'pixel-stroke'];

export function createLook(preset, renderer, opts = {}) {
  if (!PRESETS.includes(preset)) throw new Error(`unknown preset ${preset}`);
  if (preset === 'pixel') {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    // renderScale < 1 renders fewer, larger pixels (chunkier pixel-game read).
    const post = new PixelPost(renderer, 1600, opts.renderScale ?? 0.5);
    return {
      preset, post,
      camera: { fov: 20.5, azimuth: 45, elevation: 33 },
      mat(hex, o = {}) {
        return new THREE.MeshStandardMaterial({ color: hex, map: o.map ?? null, roughness: o.roughness ?? 0.88, metalness: 0,
          flatShading: o.flat ?? false, vertexColors: o.vertexColors ?? false,
          emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveIntensity ?? 1,
          transparent: o.transparent ?? false, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide });
      },
      lights(scene) { return pixelLights(renderer, scene); },
      setSize(w, h) { post.setSize(w, h); },
      render(scene, camera) { post.render(scene, camera); },
    };
  }
  const look = preset === 'stroked-toon'
    ? createStrokedToon(renderer)
    : createPixelStroke(renderer, { width: 320, height: 200 });
  return {
    preset, toonLook: look,
    camera: { fov: 26, azimuth: 38, elevation: 27.5 },
    mat(hex, o = {}) {
      const opts = { map: o.map ?? null, vertexColors: o.vertexColors ?? false, emissive: o.emissive ?? 0x000000,
        emissiveIntensity: o.emissiveIntensity ?? 1, transparent: o.transparent ?? false,
        opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide };
      return look.toon(hex, { outline: o.outline ?? true, ...opts });
    },
    lights(scene) { return toonLights(scene); },
    setSize(w, h) {
      if (preset === 'stroked-toon') {
        renderer.setSize(w, h, false);
      } else {
        renderer.setSize(w, h, false);
        // One target pixel per ~3 CSS pixels: chunky, but faces still read.
        look.setSize(Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(h / 3)));
      }
    },
    render(scene, camera) { look.render(scene, camera); },
  };
}

function sunRig(scene, key, hemiI, fillI) {
  const hemi = new THREE.HemisphereLight(0xe4f2ff, 0x5d6a44, hemiI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffeccc, key);
  sun.position.set(-11, 17, 13);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 4, far: 60 });
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.025;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xb8d4ea, fillI);
  fill.position.set(14, 10, -12);
  scene.add(fill);
  return { sun, hemi, fill };
}

function pixelLights(renderer, scene) {
  const rig = sunRig(scene, 3.3, 0.24, 0.46);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  scene.environment = pmrem.fromScene(env, 0.035).texture;
  scene.environmentIntensity = 0.18;
  pmrem.dispose();
  return rig;
}

function toonLights(scene) {
  return sunRig(scene, 2.55, 1.55, 0.72);
}
