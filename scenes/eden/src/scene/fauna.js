import * as THREE from 'three';
import { C } from '../core/palette.js';

/**
 * Authored animals. Faces +Z, origin on the ground under the body centre.
 * Legs are pivot groups (joints.legs[i]) so a walk can swing them.
 */
function sh(m) { m.castShadow = true; m.receiveShadow = true; return m; }

export function sheep(look, opts = {}) {
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const wool = look.mat(C.wool), woolS = look.mat(C.woolShade), face = look.mat(opts.face ?? C.ink), eye = look.mat(C.paper, { outline: false });
  const body = new THREE.Group();
  body.position.y = 0.48 * s;
  g.add(body);
  // Wool: a core plus puffs along the back line, so the silhouette is lumpy.
  const core = sh(new THREE.Mesh(new THREE.SphereGeometry(0.27 * s, 14, 10), wool));
  core.scale.set(0.9, 0.82, 1.3);
  body.add(core);
  const puffs = [[0, 0.17, 0.18], [0.12, 0.13, -0.05], [-0.12, 0.13, -0.05], [0, 0.16, -0.22], [0.14, 0.03, 0.2], [-0.14, 0.03, 0.2], [0, 0.05, -0.33]];
  puffs.forEach(([x, y, z], i) => {
    const p = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 * s, 1), i % 2 ? woolS : wool));
    p.position.set(x * s, y * s, z * s);
    body.add(p);
  });
  // Head: dark face, ears, wool cap.
  const head = new THREE.Group();
  head.position.set(0, 0.12 * s, 0.38 * s);
  body.add(head);
  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 10, 8), face));
  skull.scale.set(0.85, 0.95, 1.25);
  skull.rotation.x = 0.5;
  head.add(skull);
  const cap = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(0.085 * s, 1), wool));
  cap.position.set(0, 0.07 * s, -0.03 * s);
  head.add(cap);
  for (const side of [-1, 1]) {
    const ear = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.03 * s, 0.05 * s), face));
    ear.position.set(side * 0.11 * s, 0.02 * s, -0.02 * s);
    ear.rotation.z = side * -0.4;
    head.add(ear);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 6, 5), eye);
    e.position.set(side * 0.055 * s, 0.03 * s, 0.07 * s);
    head.add(e);
  }
  const legs = [];
  for (const [x, z] of [[-0.11, 0.22], [0.11, 0.22], [-0.11, -0.22], [0.11, -0.22]]) {
    const hip = new THREE.Group();
    hip.position.set(x * s, -0.12 * s, z * s);
    body.add(hip);
    const leg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.032 * s, 0.026 * s, 0.38 * s, 6), face));
    leg.position.y = -0.17 * s;
    hip.add(leg);
    const hoof = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.034 * s, 0.05 * s, 6), look.mat(C.soilDark)));
    hoof.position.y = -0.36 * s;
    hip.add(hoof);
    legs.push(hip);
  }
  const tail = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 * s, 0), wool));
  tail.position.set(0, 0.05 * s, -0.4 * s);
  body.add(tail);
  g.userData.joints = { body, head, legs, tail };
  return g;
}
