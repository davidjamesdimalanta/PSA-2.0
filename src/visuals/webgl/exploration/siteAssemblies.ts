import * as THREE from "three";
import { createWorkshop, ink } from "./journeyPrimitives";
import type { Vector3 } from "./journeyPath";
type Workshop = ReturnType<typeof createWorkshop>;

export function createRig(w: Workshop, parent: THREE.Group) {
  const { group, box, cylinder, beam, pipe, ring } = w,
    g = group(parent, [-11, 0, -6]);
  g.name = "drilling-rig";
  // Twin crawler assemblies: shoes, rollers, hubs, retaining rings and bolts.
  for (const x of [-1.35, 1.35]) {
    box(g, [0.7, 0.9, 4.7], [x, 0.65, 0], ink.dim);
    for (let z = -1.85; z <= 1.86; z += 0.62) {
      cylinder(g, 0.42, 0.74, [x, 0.65, z], ink.steel, [0, 0, Math.PI / 2]);
      cylinder(g, 0.18, 0.79, [x, 0.65, z], ink.dim, [0, 0, Math.PI / 2]);
      for (let k = 0; k < 6; k++) {
        let a = (k * Math.PI) / 3;
        cylinder(
          g,
          0.035,
          0.81,
          [x, 0.65 + Math.cos(a) * 0.28, z + Math.sin(a) * 0.28],
          ink.steel,
          [0, 0, Math.PI / 2],
        );
      }
    }
    for (let z = -2.25; z < 2.3; z += 0.19)
      for (const y of [0.17, 1.12])
        box(g, [0.85, 0.065, 0.15], [x, y, z], ink.steel);
  }
  box(g, [2.6, 0.26, 4.8], [0, 1.28, 0]);
  box(g, [2.2, 1.3, 1.6], [0, 2, 1.25]);
  box(g, [2.25, 0.11, 1.7], [0, 2.72, 1.25]);
  // Engine access panels, cooling louvres, exhaust and handrails.
  for (let z = 0.65; z < 1.9; z += 0.12)
    for (const x of [-1.12, 1.12])
      box(g, [0.04, 0.65, 0.035], [x, 2, z], ink.dim);
  for (const x of [-0.85, 0.85]) {
    box(g, [0.65, 0.88, 0.045], [x, 1.99, 2.07]);
    for (const y of [1.65, 2.3])
      for (const xx of [x - 0.24, x + 0.24])
        cylinder(g, 0.035, 0.05, [xx, y, 2.11], ink.steel, [Math.PI / 2, 0, 0]);
  }
  cylinder(g, 0.1, 1.7, [0.85, 3, 1.35]);
  cylinder(g, 0.17, 0.14, [0.85, 3.88, 1.35]);
  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.9, 1.9]) cylinder(g, 0.04, 1.1, [x, 1.95, z]);
    pipe(
      g,
      [
        [x, 2.5, -1.9],
        [x, 2.5, 1.9],
      ],
      0.04,
    );
  }
  for (let i = 0; i < 5; i++)
    box(g, [1.2, 0.06, 0.22], [0, 0.25 + i * 0.22, 2.8 - i * 0.14]);
  // Stabiliser arms and hydraulic jacks anchor the rig to the pad.
  for (const x of [-1, 1])
    for (const z of [-1.5, 1.5]) {
      beam(g, [x, 1.3, z], [x * 2.1, 0.8, z], 0.16);
      cylinder(g, 0.1, 0.8, [x * 2.1, 0.48, z]);
      cylinder(g, 0.28, 0.08, [x * 2.1, 0.06, z]);
      ring(g, 0.13, [x * 2.1, 0.8, z], ink.steel, [Math.PI / 2, 0, 0]);
    }
  const mast = group(g, [0, 1.4, -1.5]);
  for (const x of [-0.44, 0.44])
    for (const z of [-0.25, 0.25]) beam(mast, [x, 0, z], [x, 7.3, z], 0.1);
  for (let y = 0.2; y < 7.1; y += 0.55) {
    for (const z of [-0.25, 0.25]) {
      beam(mast, [-0.44, y, z], [0.44, y + 0.5, z], 0.035);
      beam(mast, [0.44, y, z], [-0.44, y + 0.5, z], 0.035);
    }
    box(mast, [1, 0.045, 0.6], [0, y, 0]);
  }
  for (const x of [-0.27, 0.27]) cylinder(mast, 0.045, 7, [x, 3.6, 0.39]);
  const head = group(mast, [0, 4.8, 0.5]);
  box(head, [0.9, 0.75, 0.6], [0, 0, 0]);
  cylinder(head, 0.3, 0.6, [0, -0.7, 0]);
  ring(head, 0.28, [0, -0.72, 0], ink.steel, [Math.PI / 2, 0, 0]);
  for (const x of [-0.28, 0.28])
    for (const y of [-0.25, 0.25])
      cylinder(head, 0.045, 0.04, [x, y, 0.32], ink.steel, [Math.PI / 2, 0, 0]);
  const rod = group(mast);
  cylinder(rod, 0.07, 6.3, [0, 3.2, 0.5], ink.orange);
  cylinder(rod, 0.17, 0.35, [0, 0.24, 0.5]);
  cylinder(mast, 0.35, 0.9, [0, 7.1, 0], ink.dim, [0, 0, Math.PI / 2]);
  pipe(
    g,
    [
      [0.7, 1.7, -0.8],
      [1.1, 2.8, -1.5],
      [0.85, 4.5, -1.7],
      [0.7, 5.6, -1.4],
    ],
    0.045,
  );
  pipe(
    g,
    [
      [-0.7, 1.5, -0.7],
      [-1, 2.8, -1.9],
      [-0.65, 4.4, -1.8],
    ],
    0.04,
  );
  // Angled control console, gauges and operating levers.
  box(g, [0.9, 0.16, 0.6], [1.6, 1.8, 0.2]);
  for (let i = 0; i < 4; i++) {
    cylinder(g, 0.08, 0.04, [1.3 + i * 0.18, 1.9, 0.12]);
    beam(g, [1.3 + i * 0.18, 1.9, 0.4], [1.3 + i * 0.18, 2.12, 0.3], 0.025);
  }
  for (let i = 0; i < 9; i++) {
    cylinder(g, 0.06, 3.6, [2.8, 0.3 + i * 0.12, 0], ink.steel, [
      Math.PI / 2,
      0,
      0,
    ]);
    ring(g, 0.075, [2.8, 0.3 + i * 0.12, 1.65]);
  }
  for (const z of [-1.3, 1.3]) box(g, [0.9, 0.45, 0.12], [2.8, 0.2, z]);
  cylinder(g, 0.85, 1.7, [-3.2, 0.9, 1.1], ink.dim);
  for (const y of [0.2, 1.5])
    ring(g, 0.86, [-3.2, y, 1.1], ink.steel, [Math.PI / 2, 0, 0]);
  pipe(
    g,
    [
      [-3.2, 0.2, 1.1],
      [-2.4, 0.08, 1],
      [-2, 0.08, -1.4],
      [0, 0.3, -1.5],
    ],
    0.07,
  );
  return { g, mast, head, rod };
}

function shell(
  w: Workshop,
  parent: THREE.Group,
  at: Vector3,
  width: number,
  length: number,
) {
  const { group, box, beam } = w,
    g = group(parent, at);
  box(g, [width, 0.2, length], [0, 0, 0], ink.dim);
  // Deliberate architectural section: rear wall and narrow roof strips; front and near side are cut open.
  box(g, [width, 4, 0.13], [0, 2, -length / 2], ink.dim);
  box(g, [0.13, 4, length], [-width / 2, 2, 0], ink.dim);
  for (let x = -width / 2; x <= width / 2; x += width / 4) {
    beam(g, [x, 0, -length / 2], [x, 4.2, -length / 2], 0.12);
    beam(g, [x, 4.2, -length / 2], [x, 4.2, length / 2], 0.09);
  }
  for (const z of [-length / 2, length / 2]) {
    for (const x of [-width / 2, width / 2])
      beam(g, [x, 0, z], [x, 4.2, z], 0.12);
    beam(g, [-width / 2, 4.2, z], [width / 2, 4.2, z], 0.12);
  }
  for (let x = -width / 2 + 0.3; x < width / 2; x += 0.22)
    box(g, [0.025, 3.8, 0.025], [x, 2, -length / 2 + 0.09], ink.dim);
  for (const x of [-width / 2 + 0.6, width / 2 - 0.6])
    box(g, [0.6, 0.08, length], [x, 4.22, 0], ink.dim);
  return g;
}
function bench(
  w: Workshop,
  p: THREE.Group,
  x: number,
  z: number,
  width = 3,
  length = 1,
) {
  const { box } = w;
  box(p, [width, 0.12, length], [x, 1.08, z]);
  for (const dx of [-width / 2 + 0.1, width / 2 - 0.1])
    for (const dz of [-length / 2 + 0.1, length / 2 - 0.1])
      box(p, [0.065, 1, 0.065], [x + dx, 0.5, z + dz]);
  box(p, [width - 0.2, 0.07, length - 0.2], [x, 0.32, z], ink.dim);
}
export function createLab(w: Workshop, parent: THREE.Group) {
  const { group, box, cylinder, pipe, ring } = w,
    g = shell(w, parent, [10, 0, -7], 11, 9);
  g.name = "assay-lab";
  bench(w, g, -3, -2, 3.4, 1.4);
  bench(w, g, 0.4, -2, 2.8, 1.4);
  bench(w, g, 3.4, -2, 2.6, 1.4);
  bench(w, g, 3, 1.7, 3.5, 1.4);
  // Fume hood: sash, work deck, extraction plenum, duct and exhaust fan.
  box(g, [2.8, 0.18, 1.4], [-3, 3.1, -2]);
  for (const x of [-4.3, -1.7]) box(g, [0.1, 1.9, 1.35], [x, 2.1, -2]);
  box(g, [2.65, 1.3, 0.04], [-3, 2.35, -1.32], ink.dim);
  box(g, [2.7, 0.07, 0.07], [-3, 1.7, -1.25]);
  pipe(
    g,
    [
      [-3, 3.25, -2],
      [-3, 3.8, -2],
      [-3, 3.8, -3.5],
      [-3, 5, -3.5],
    ],
    0.22,
  );
  for (let z = -3.4; z < -2; z += 0.3) ring(g, 0.235, [-3, 3.8, z]);
  cylinder(g, 0.44, 0.3, [-3, 4.9, -3.5]);
  for (let i = 0; i < 8; i++) {
    let a = (i * Math.PI) / 4;
    box(g, [0.6, 0.035, 0.08], [-3, 5.07, -3.5]).rotation.y = a;
  }
  // Furnace/sample preparation unit with chamber, latches and vent slots.
  box(g, [1.5, 1.25, 1.2], [0.2, 1.78, -2]);
  box(g, [1.15, 0.95, 0.08], [0.2, 1.8, -1.35]);
  box(g, [0.65, 0.6, 0.025], [0.2, 1.86, -1.29], ink.dim);
  for (const x of [-0.35, 0.75]) {
    box(g, [0.09, 0.33, 0.12], [x, 1.8, -1.22]);
    cylinder(g, 0.035, 0.1, [x, 2.2, -1.24], ink.steel, [Math.PI / 2, 0, 0]);
  }
  for (let x = -0.45; x < 0.85; x += 0.15)
    box(g, [0.025, 0.15, 0.03], [x, 1.25, -1.28], ink.dim);
  // Analytical workstation: instrument housing, sample carousel, monitor and keyboard.
  box(g, [1.6, 1.3, 1.15], [3.2, 1.82, -2]);
  box(g, [1.2, 0.8, 0.045], [3.2, 2, -1.4], ink.dim);
  box(g, [1.15, 0.12, 0.45], [3.2, 1.2, -1.2]);
  cylinder(g, 0.5, 0.15, [3.1, 1.3, 1.6]);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    cylinder(
      g,
      0.055,
      0.28,
      [3.1 + Math.cos(a) * 0.38, 1.5, 1.6 + Math.sin(a) * 0.38],
      ink.teal,
    );
  }
  box(g, [0.9, 0.65, 0.07], [4, 1.8, 1.9]);
  box(g, [0.07, 0.5, 0.07], [4, 1.35, 1.9]);
  box(g, [0.9, 0.05, 0.35], [4, 1.2, 2.4]);
  const samples = group(g, [-2, 1.15, 1.6]);
  bench(w, g, -2, 1.6, 3.8, 1.5);
  for (let i = 0; i < 24; i++) {
    const x = (i % 8) * 0.3 - 1,
      z = Math.floor(i / 8) * 0.3 - 0.3;
    cylinder(samples, 0.08, 0.3, [x, 0.2, z], ink.teal);
    cylinder(samples, 0.09, 0.05, [x, 0.37, z]);
  }
  // Reagent shelves, sink and service pipework remain visible through the cutaway.
  for (let y = 1; y <= 3.2; y += 0.65) {
    box(g, [0.8, 0.06, 2.3], [-4.8, y, 1.1]);
    for (let z = 0.3; z < 2; z += 0.4) {
      cylinder(g, 0.12, 0.3, [-4.8, y + 0.2, z]);
      cylinder(g, 0.06, 0.1, [-4.8, y + 0.4, z]);
    }
  }
  box(g, [1.1, 0.3, 0.7], [0.6, 1.13, 2]);
  pipe(
    g,
    [
      [0.65, 1.3, 1.7],
      [0.65, 1.8, 1.7],
      [0.65, 1.8, 2],
    ],
    0.035,
  );
  pipe(
    g,
    [
      [-5, 3.6, -3.8],
      [4.7, 3.6, -3.8],
      [4.7, 0.6, -3.8],
    ],
    0.055,
  );
  return { g, samples };
}
export function createLogistics(w: Workshop, parent: THREE.Group) {
  const { group, box, cylinder, beam, pipe } = w,
    g = shell(w, parent, [4, 0, 12], 13, 9);
  g.name = "field-logistics";
  // Pallet racking, rack beams, cartons with seams, strapping and pick faces.
  const stock = group(g);
  for (const x of [-4.8, -1.2, 2.4]) {
    for (const dx of [-1.4, 1.4])
      for (const z of [-3.8, -1.8])
        beam(g, [x + dx, 0.2, z], [x + dx, 3.8, z], 0.09);
    for (const y of [0.45, 1.6, 2.75]) {
      box(g, [2.9, 0.09, 2.1], [x, y, -2.8]);
      for (let i = 0; i < 3; i++) {
        const xx = x + (i - 1) * 0.8;
        box(stock, [0.7, 0.65, 1.3], [xx, y + 0.4, -2.8], ink.teal);
        for (const z of [-3.25, -2.4])
          box(stock, [0.73, 0.67, 0.025], [xx, y + 0.4, z], ink.dim);
        box(stock, [0.28, 0.2, 0.025], [xx, y + 0.45, -2.12], ink.white);
      }
    }
  }
  // Forklift / field handling vehicle with hydraulic carriage, chains, forks and overhead guard.
  const forklift = group(g, [2.9, 0, 2]);
  box(forklift, [1.3, 0.75, 2], [0, 0.8, 0]);
  box(forklift, [1.1, 0.7, 0.6], [0, 1.2, -0.75]);
  for (const x of [-0.7, 0.7])
    for (const z of [-0.65, 0.65]) {
      cylinder(forklift, 0.35, 0.25, [x, 0.4, z], ink.dim, [0, 0, Math.PI / 2]);
      cylinder(forklift, 0.16, 0.28, [x, 0.4, z], ink.steel, [
        0,
        0,
        Math.PI / 2,
      ]);
    }
  for (const x of [-0.55, 0.55]) {
    beam(forklift, [x, 1, -0.7], [x, 2.8, -0.7], 0.065);
    beam(forklift, [x, 1, 0.65], [x, 2.8, 0.65], 0.065);
    beam(forklift, [x, 2.8, -0.7], [x, 2.8, 0.65], 0.065);
    beam(forklift, [x, 0, 1], [x, 3.3, 1], 0.1);
    box(forklift, [0.12, 0.08, 1.5], [x, 0.3, 1.7]);
  }
  box(forklift, [1.2, 0.08, 1.6], [0, 2.85, 0]);
  box(forklift, [0.65, 0.15, 0.65], [0, 1.3, -0.1]);
  box(forklift, [0.65, 0.6, 0.1], [0, 1.55, -0.4]);
  cylinder(forklift, 0.08, 2.6, [0, 1.6, 1]);
  for (let y = 0.5; y < 3.2; y += 0.23)
    box(forklift, [1.2, 0.035, 0.08], [0, y, 1.1]);
  pipe(
    forklift,
    [
      [0.4, 1.1, 0],
      [0.4, 2.2, 0.8],
      [0.4, 3, 1],
    ],
    0.035,
  );
  bench(w, g, -2, 1.8, 4, 1.5);
  for (let i = 0; i < 4; i++) {
    box(g, [1.1, 0.12, 0.7], [-3 + i * 0.9, 1.23, 1.8], ink.teal);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++)
        cylinder(
          g,
          0.055,
          0.2,
          [-3 + i * 0.9 - 0.35 + k * 0.23, 1.34, 1.55 + j * 0.2],
          ink.steel,
          [0, 0, Math.PI / 2],
        );
  }
  // Field administration desk: financial review context within logistics.
  bench(w, g, 5, 1.4, 2, 1.5);
  box(g, [1.2, 0.85, 0.07], [5, 1.8, 1.1]);
  box(g, [0.08, 0.55, 0.08], [5, 1.35, 1.1]);
  box(g, [1, 0.05, 0.45], [5, 1.2, 1.7]);
  for (let i = 0; i < 6; i++)
    box(g, [0.55, 0.035, 0.7], [4.3, 1.2 + i * 0.04, 1.5], ink.teal);
  return { g, forklift, stock };
}
