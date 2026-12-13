import * as THREE from 'three';
import { C } from '../core/palette.js';
import { buildPerson, setPose } from './peopleModel.js';
import { STAND } from './poses.js';

/**
 * The Eden cast, all authored: Adam, Eve, the serpent and the cherub at the
 * east gate. People reuse the clothed rig with bare skin and add leaf garments
 * (Genesis 3:7) as separate leaf geometry on the pelvis/torso joints.
 */
function sh(m) { m.castShadow = true; m.receiveShadow = true; return m; }

function rigMats(look, skin) {
  const S = (h) => look.mat(h);
  return { cloth: {}, skin: S(skin), leather: S(C.leafDark), eye: S(C.eye), mouth: S(C.fruitDark), bone: S(C.wool) };
}

/** A ring of overlapping fig leaves hanging from the waist. */
function leafSkirt(look, parent, { y = 0.04, len = 0.34, r = 0.19, n = 14, flare = 0.22 } = {}) {
  const mats = [look.mat(C.leafMid), look.mat(C.grassDark), look.mat(C.leaf)];
  const vein = look.mat(C.lime, { outline: false });
  const g = new THREE.Group();
  g.position.y = y;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const leaf = new THREE.Group();
    leaf.rotation.y = a;
    const blade = sh(new THREE.Mesh(new THREE.BoxGeometry(0.11, len, 0.018), mats[i % 3]));
    blade.position.set(0, -len / 2, r);
    blade.rotation.x = flare;
    const tip = sh(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.018), mats[(i + 1) % 3]));
    tip.position.set(0, -len - 0.01, r + Math.sin(flare) * len * 0.5);
    tip.rotation.set(flare, 0, Math.PI / 4);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, len * 0.85, 0.022), vein);
    rib.position.copy(blade.position);
    rib.rotation.x = flare;
    leaf.add(blade, tip, rib);
    g.add(leaf);
  }
  // Waist cord of twisted vine.
  const cord = sh(new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.018, 5, 18), look.mat(C.bark)));
  cord.rotation.x = Math.PI / 2;
  cord.scale.set(1, 0.86, 1);
  g.add(cord);
  g.scale.set(1, 1, 0.86);
  parent.add(g);
  return g;
}

export function makeAdam(look) {
  const p = buildPerson(rigMats(look, C.skinShade), {
    skin: look.mat(C.skinShade), hair: look.mat(C.hair), top: look.mat(C.skinShade), bottom: look.mat(C.skinShade),
    shoe: look.mat(C.skinDark), sleeve: 'none', hairStyle: 'short',
  });
  leafSkirt(look, p.joints.pelvis, { len: 0.36 });
  // Short beard: jaw block and chin.
  const beard = look.mat(C.hair);
  const head = p.joints.head;
  const b1 = sh(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.06), beard)); b1.position.set(0, 0.035, 0.07); head.add(b1);
  const b2 = sh(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), beard)); b2.position.set(0, 0.005, 0.085); head.add(b2);
  setPose(p, STAND);
  p.name = '아담';
  return p;
}

export function makeEve(look) {
  const p = buildPerson(rigMats(look, C.skin), {
    skin: look.mat(C.skin), hair: look.mat(C.hairWarm), top: look.mat(C.leafMid), bottom: look.mat(C.skin),
    shoe: look.mat(C.skinShade), sleeve: 'none', hairStyle: 'long',
  });
  leafSkirt(look, p.joints.pelvis, { len: 0.44, flare: 0.26, n: 16 });
  // Leaf wrap over the tunic: crossing leaves at the chest.
  const torso = p.joints.torso;
  const leafA = look.mat(C.grassDark), leafB = look.mat(C.leaf);
  for (const [s, m] of [[-1, leafA], [1, leafB]]) {
    const w = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.02), m));
    w.position.set(s * 0.05, 0.34, 0.145);
    w.rotation.z = s * 0.45;
    torso.add(w);
  }
  // Long hair falling down the back, with a flower over one ear.
  const hair = look.mat(C.hairWarm);
  const head = p.joints.head;
  const back = sh(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.07), hair));
  back.position.set(0, -0.06, -0.09);
  head.add(back);
  const tipH = sh(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), hair));
  tipH.position.set(0, -0.26, -0.1);
  head.add(tipH);
  const flower = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), look.mat(C.pinkPale)));
  flower.position.set(0.1, 0.15, 0.03);
  head.add(flower);
  setPose(p, STAND);
  p.name = '하와';
  return p;
}

/**
 * The serpent: a banded body sampled along a spline (coils on the ground or
 * round a branch), a wedge head with gold eyes and a forked tongue. Before
 * the curse (Genesis 3:14) it is drawn upright and handsome, not as a monster.
 * body(t) lets the caller re-pose the spline every frame.
 */
export function makeSerpent(look, { length = 2.4, radius = 0.06 } = {}) {
  const g = new THREE.Group();
  const bands = [look.mat(C.palm), look.mat(C.palmDark), look.mat(C.goldDark)];
  const belly = look.mat(C.goldPale);
  const n = 34;
  const segs = [];
  const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < n; i++) {
    const m = sh(new THREE.Mesh(geo, i % 5 === 2 ? bands[2] : bands[i % 2]));
    g.add(m);
    segs.push(m);
  }
  const head = new THREE.Group();
  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), bands[0]));
  skull.scale.set(radius * 1.45, radius * 1.0, radius * 2.1);
  head.add(skull);
  const jaw = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), belly));
  jaw.scale.set(radius * 1.15, radius * 0.5, radius * 1.7);
  jaw.position.set(0, -radius * 0.45, radius * 0.2);
  head.add(jaw);
  const eyeM = look.mat(C.goldBright, { emissive: C.goldDark, emissiveIntensity: 0.4 });
  const pupil = look.mat(C.eye);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.38, 8, 6), eyeM);
    e.position.set(s * radius * 0.95, radius * 0.4, radius * 0.7);
    head.add(e);
    const pu = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.12, radius * 0.5, radius * 0.1), pupil);
    pu.position.set(s * radius * 1.27, radius * 0.4, radius * 0.75);
    head.add(pu);
    const brow = sh(new THREE.Mesh(new THREE.BoxGeometry(radius * 0.7, radius * 0.18, radius * 0.6), bands[1]));
    brow.position.set(s * radius * 0.8, radius * 0.78, radius * 0.6);
    brow.rotation.z = -s * 0.3;
    head.add(brow);
  }
  const tongue = new THREE.Group();
  tongue.position.set(0, -radius * 0.25, radius * 2.0);
  const tm = look.mat(C.fruitBright, { outline: false });
  const t0 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.18, radius * 0.1, radius * 1.4), tm); t0.position.z = radius * 0.7; tongue.add(t0);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.14, radius * 0.1, radius * 0.6), tm); f.position.set(s * radius * 0.16, 0, radius * 1.55); f.rotation.y = s * 0.5; tongue.add(f); }
  head.add(tongue);
  g.add(head);
  const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
  /** Lay the body on a curve (head at u=1). */
  function lay(curve, tongueOut = 0) {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      curve.getPointAt(u, tmp);
      const taper = Math.min(1, 0.25 + u * 1.6) * (u > 0.93 ? 0.85 : 1);
      const r = radius * taper;
      segs[i].position.copy(tmp);
      segs[i].scale.setScalar(r * 1.25);
    }
    curve.getPointAt(1, tmp);
    curve.getTangentAt(1, tan);
    head.position.copy(tmp).addScaledVector(tan, radius * 1.2);
    head.lookAt(tmp.clone().addScaledVector(tan, 2));
    tongue.scale.z = 0.05 + tongueOut;
    tongue.visible = tongueOut > 0.05;
  }
  const coil = (lift = 0.9) => new THREE.CatmullRomCurve3([
    [0.35, 0.06, 0.0], [0.2, 0.06, 0.3], [-0.2, 0.07, 0.25], [-0.3, 0.07, -0.1], [0.0, 0.08, -0.3], [0.25, 0.12, -0.12],
    [0.12, 0.3 * lift, 0.05], [0.02, 0.6 * lift, 0.08], [0.0, 0.82 * lift, 0.2], [0.0, 0.85 * lift, 0.36],
  ].map((p) => new THREE.Vector3(...p)));
  lay(coil(), 0.6);
  g.userData = { lay, coil, head, segs };
  g.name = '뱀';
  return g;
}

/**
 * Cherub at the east gate (Genesis 3:24): a robed figure with two layered
 * wings and a flaming sword. The flame is a stack of palette-coloured blades.
 */
export function makeCherub(look) {
  const robe = look.mat(C.wool), robeS = look.mat(C.woolShade), gold = look.mat(C.gold);
  const p = buildPerson(rigMats(look, C.skin), {
    skin: look.mat(C.skin), hair: look.mat(C.goldBright), top: robe, bottom: robe, shoe: gold, sleeve: 'long', hairStyle: 'short',
  });
  // Long robe skirt to the ankles, gold hem and sash.
  const pel = p.joints.pelvis;
  const skirt = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.78, 14, 1, true), robe));
  skirt.position.y = -0.38; skirt.material.side = THREE.DoubleSide;
  pel.add(skirt);
  const hem = sh(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 4, 16), gold)); hem.rotation.x = Math.PI / 2; hem.position.y = -0.76; pel.add(hem);
  const sash = sh(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 4, 16), gold)); sash.rotation.x = Math.PI / 2; sash.position.y = 0.05; sash.scale.set(1, 0.85, 1); pel.add(sash);
  // Wings: three feather tiers per side, rooted at the shoulder blades.
  const torso = p.joints.torso;
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.09, 0.42, -0.12);
    torso.add(w);
    for (let tier = 0; tier < 3; tier++) {
      for (let k = 0; k < 5; k++) {
        const len = 0.34 + tier * 0.16 - k * 0.03;
        const f = sh(new THREE.Mesh(new THREE.BoxGeometry(0.07, len, 0.025), tier === 2 ? robeS : robe));
        f.position.set(s * (0.1 + k * 0.1), 0.1 - tier * 0.06 + k * 0.05 - len * 0.35, -0.03 - tier * 0.012);
        f.rotation.z = s * (0.5 + k * 0.17);
        w.add(f);
      }
    }
    w.rotation.y = s * -0.35;
    wings.push(w);
  }
  // Flaming sword in the right hand.
  const sword = new THREE.Group();
  const hilt = sh(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.035), look.mat(C.goldDark)));
  const guard = sh(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.04), gold)); guard.position.y = 0.08;
  const blade = sh(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.018), look.mat(C.goldPale, { emissive: C.amber, emissiveIntensity: 0.6 })));
  blade.position.y = 0.47;
  sword.add(hilt, guard, blade);
  const flames = [];
  const fm = [look.mat(C.orange, { emissive: C.orange, emissiveIntensity: 0.8, outline: false }), look.mat(C.amber, { emissive: C.amber, emissiveIntensity: 0.9, outline: false }), look.mat(C.goldBright, { emissive: C.goldBright, emissiveIntensity: 1, outline: false })];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.05 - (i % 3) * 0.01, 0.16, 4), fm[i % 3]);
    f.position.set(((i % 2) - 0.5) * 0.06, 0.2 + i * 0.075, 0);
    sword.add(f);
    flames.push(f);
  }
  sword.position.set(0, -0.13, 0.03);
  sword.rotation.x = Math.PI / 2 * 0.0;
  p.joints.wristR.add(sword);
  setPose(p, { ...STAND, shoulderR: [-1.25, 0, 0.15], elbowR: [-0.55, 0, 0], wristR: [-0.25, 0, 0] });
  p.userData = { wings, flames, sword };
  p.name = '그룹(케루빔)';
  return p;
}

/** Flicker the cherub's flames as a pure function of t. */
export function flickerCherub(p, t) {
  p.userData.flames.forEach((f, i) => {
    const k = 0.7 + 0.45 * Math.abs(Math.sin(t * 9 + i * 1.7));
    f.scale.set(k, 0.8 + 0.5 * Math.abs(Math.sin(t * 7 + i)), k);
  });
  p.userData.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.05 * Math.sin(t * 1.4); });
}

/**
 * Chibi proportions for the map (about 2.5 heads tall, like tactics-RPG unit
 * sprites): big head, short torso and legs. Joint groups are scaled, so poses
 * and walk cycles still apply unchanged. Returns the new standing height.
 */
export function chibify(p, { head = 1.9, torso = 0.78, legs = 0.62 } = {}) {
  const J = p.joints;
  J.head.scale.multiplyScalar(head);
  J.torso.scale.set(J.torso.scale.x * 1.05, J.torso.scale.y * torso, J.torso.scale.z * 1.05);
  // Counter-scale the head so the torso squash does not flatten it.
  J.head.scale.y /= torso;
  for (const k of ['hipL', 'hipR']) J[k].scale.multiplyScalar(legs);
  J.pelvis.position.y *= legs;
  return J.pelvis.position.y;
}
