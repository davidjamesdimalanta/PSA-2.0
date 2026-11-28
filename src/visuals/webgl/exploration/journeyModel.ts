import * as THREE from "three";
import { createWorkshop, ink } from "./journeyPrimitives";
import { createRig, createLab, createLogistics } from "./siteAssemblies";
import { phase, type Vector3 } from "./journeyPath";
export type JourneyAppearance = {
  pointSize: number;
  pointCount: number;
  terrainColor: string;
  accentColor: string;
};
export function buildJourney(config: JourneyAppearance) {
  const root = new THREE.Group(),
    w = createWorkshop(config.pointSize, config.pointCount);
  const { group, box, line, cylinder } = w;
  // One compact exploration site; three substantial working areas share an access loop.
  const terrain = group(root);
  for (let z = -28; z <= 27; z += 3) {
    const pts: Vector3[] = [];
    for (let x = -28; x <= 29; x += 1)
      pts.push([
        x,
        -0.24 + Math.max(0, Math.abs(x) - 22) * 0.14 * Math.sin(z * 0.18) ** 2,
        z,
      ]);
    line(terrain, pts, config.terrainColor);
  }
  terrain.traverse((o) => {
    if (o instanceof THREE.Line)
      (o.material as THREE.LineBasicMaterial).opacity = 0.12;
  });
  for (const offset of [-1, 1])
    line(
      root,
      [
        [-23 + offset, 0.02, -13],
        [-17 + offset, 0.02, 1],
        [0 + offset, 0.02, 2],
        [17 + offset, 0.02, 0],
        [19 + offset, 0.02, 12],
        [16 + offset, 0.02, 20],
        [-8 + offset, 0.02, 20],
        [-18 + offset, 0.02, 8],
      ],
      ink.dim,
    );
  const rig = createRig(w, root),
    lab = createLab(w, root),
    logistics = createLogistics(w, root);
  for (const [x, z, width, length] of [
    [-11, -6, 11, 12],
    [10, -7, 12, 10],
    [4, 12, 14, 10],
  ]) {
    line(
      root,
      [
        [x - width / 2, 0.01, z - length / 2],
        [x + width / 2, 0.01, z - length / 2],
        [x + width / 2, 0.01, z + length / 2],
        [x - width / 2, 0.01, z + length / 2],
        [x - width / 2, 0.01, z - length / 2],
      ],
      ink.dim,
    );
  }
  // A marked core carrier ties the three facilities to the same campaign.
  const carrier = group(root);
  box(carrier, [1.4, 0.12, 0.8], [0, 0, 0], ink.teal);
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 6; i++)
      cylinder(
        carrier,
        0.055,
        0.19,
        [-0.57 + i * 0.23, 0.12, -0.25 + r * 0.24],
        ink.steel,
        [0, 0, Math.PI / 2],
      );
  w.mark(carrier, [0, 0.15, 0.42], 0.5);
  // Field utilities: tanks, generator enclosure, pallet stacks and site bollards.
  const utilities = group(root);
  box(utilities, [2, 1.4, 1.3], [-17, 0.8, -8]);
  for (let z = -8.5; z < -7.5; z += 0.12)
    box(utilities, [0.03, 0.8, 0.035], [-15.98, 0.85, z]);
  for (let i = 0; i < 3; i++) {
    cylinder(utilities, 0.35, 0.85, [-3 + i * 0.9, 0.5, 18], ink.dim);
    w.ring(utilities, 0.36, [-3 + i * 0.9, 0.85, 18], ink.steel, [
      Math.PI / 2,
      0,
      0,
    ]);
  }
  for (const [x, z] of [
    [4, -2],
    [15, -2],
    [-3, 17],
    [11, 17],
  ]) {
    cylinder(utilities, 0.07, 0.8, [x, 0.5, z]);
    cylinder(utilities, 0.13, 0.12, [x, 0.15, z], ink.dim);
  }
  const boundary = line(
    root,
    [
      [-23, 0.04, -15],
      [19, 0.04, -15],
      [19, 0.04, 20],
      [-23, 0.04, 20],
      [-23, 0.04, -15],
    ],
    config.accentColor,
  );
  w.bake(root);
  function update(p: number, _camera: THREE.Camera, _connections: boolean) {
    rig.mast.rotation.x = -0.12 * (1 - phase(p, 0.55, 1));
    rig.head.position.y = 4.8 - 0.65 * phase(p, 0.95, 1.35);
    rig.rod.position.y = -0.2 * phase(p, 1, 1.4);
    carrier.position.set(-8.1, 1.35, -5.5);
    carrier.visible = p > 1.5;
    carrier.rotation.y = 0;
    lab.samples.scale.y = 0.7 + 0.3 * phase(p, 2.5, 3);
    logistics.forklift.position.z = 2;
    boundary.visible = _connections && (p < 0.5 || p >= 2.5);
    root.updateMatrixWorld(true);
    return {
      rig: rig.g.position.toArray(),
      tray: carrier.position.toArray(),
      trayRotation: 0,
      mast: rig.mast.rotation.x,
      core: phase(p, 0.9, 1.35),
      samples: p > 1.5,
      dispatched: p > 2.5,
      report: p > 2.5,
    };
  }
  return { root, update, display: w.display, dispose: w.dispose };
}
