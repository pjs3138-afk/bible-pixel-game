import * as THREE from 'three';

/**
 * A map unit drawn from a pixel turnaround sheet, the way tactics RPGs stand
 * 2D units on a 3D board. The sheet holds equal-width frames left to right:
 * front, three-quarter (facing screen right), side (facing screen right), back.
 * The quad turns about Y to face the camera; the frame comes from the angle
 * between where the unit faces and where the camera stands, mirrored for the
 * left-facing half. Draw the sheet at about one texel per board pixel so the
 * unit's pixels match the scene's.
 *
 * update(camera, { moving, phase }) must run every frame after the unit's
 * position and `yaw` are set.
 */
export function createSpriteActor(url, { frames = 4, height = 1.9, aspect = 23 / 50, shadow = 0.32, fixedFrame = null, mirror = false, rows = 1, walkRows = null, shade = true } = {}) {
  const group = new THREE.Group();
  const tex = new THREE.TextureLoader().load(url);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(1 / frames, 1 / rows);
  tex.offset.y = (rows - 1) / rows; // row 0 (standing) is the top row

  const w = height * aspect;
  const geo = new THREE.PlaneGeometry(w, height);
  geo.translate(0, height / 2, 0);
  // Normals tilted mostly up: the unit takes the same sun as the ground it
  // stands on instead of going dark whenever the camera looks into the light.
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.85, 0.53);
  // Lit like the board (sun, sky fill, tree shadows) so the unit does not read
  // as a sticker pasted over the render.
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  const quad = new THREE.Mesh(geo, mat);
  quad.receiveShadow = shade; // false: stays readable under tree shade
  group.add(quad);

  // Soft contact shadow so the flat unit sits on the tile.
  const sh = new THREE.Mesh(
    // Diamond (tile-shaped) so it reads as part of the isometric board.
    new THREE.CircleGeometry(shadow, 4).rotateZ(Math.PI / 4),
    new THREE.MeshBasicMaterial({ color: 0x1c1a17, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  group.add(sh);

  const actor = { group, quad, yaw: 0, frame: 0, mirrored: false };
  const v = new THREE.Vector3();
  actor.update = (camera, { moving = false, phase = 0 } = {}) => {
    group.getWorldPosition(v);
    const camAng = Math.atan2(camera.position.x - v.x, camera.position.z - v.z);
    quad.rotation.y = camAng;
    let rel = actor.yaw - camAng;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const a = Math.abs(rel) * (180 / Math.PI);
    let frame, mirrored;
    if (fixedFrame !== null) { frame = fixedFrame; mirrored = mirror; }
    else if (frames === 5) {
      // front, front 3/4, side, back 3/4, back (right-facing; left = mirrored)
      frame = a < 22.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : a < 157.5 ? 3 : 4;
      mirrored = rel < 0 && frame >= 1 && frame <= 3;
    } else {
      // 4-frame sheets have no back 3/4: walking diagonally away uses the side frame.
      frame = a < 22.5 ? 0 : a < 67.5 ? 1 : a < 157.5 ? 2 : 3;
      // Front and back read the same both ways; only 3/4 and side mirror.
      mirrored = rel < 0 && (frame === 1 || frame === 2);
    }
    actor.frame = frame; actor.mirrored = mirrored;
    tex.repeat.x = (mirrored ? -1 : 1) / frames;
    tex.offset.x = (mirrored ? frame + 1 : frame) / frames;
    if (walkRows) {
      // Sheet rows: 0 = standing, 1 / 2 = steps; walkRows is the cycle played while moving.
      const row = moving ? walkRows[Math.floor(phase / 2) % walkRows.length] : 0;
      tex.offset.y = (rows - 1 - row) / rows;
    } else {
      // No walk frames: a small two-beat dip keeps the feet on the ground
      // (a hop made the unit look like it floats).
      quad.scale.y = moving ? 1 - Math.abs(Math.sin(phase)) * 0.035 : 1;
    }
  };
  return actor;
}
