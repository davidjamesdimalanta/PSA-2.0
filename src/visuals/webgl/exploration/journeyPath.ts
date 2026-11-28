import * as THREE from "three";
export type Vector3 = [number, number, number];
export type JourneyStop = {
  at: number;
  name: string;
  eye: Vector3;
  look: Vector3;
};
const siteEye: Vector3 = [28, 24, 35],
  siteLook: Vector3 = [0, 1, 2];
export const journeyStops: JourneyStop[] = [
  {
    at: 0,
    name: "1 · EX-26 / entire property",
    eye: [14, 65, 22],
    look: [0, 0, 2],
  },
  {
    at: 1,
    name: "2 · Three purchasing commitments",
    eye: siteEye,
    look: siteLook,
  },
  {
    at: 2,
    name: "3 · PO-1042 / drilling invoices",
    eye: [-20, 8, 7],
    look: [-11, 3, -6],
  },
  {
    at: 3,
    name: "4 · EX-26 / expenditure review",
    eye: [...siteEye],
    look: [...siteLook],
  },
];
export const phase = (p: number, start: number, end: number) =>
  THREE.MathUtils.smoothstep(p, start, end);
/** Hold each financial composition, then travel to the next; no extra physical tour. */
export function sampleJourney(
  stops: Pick<JourneyStop, "eye" | "look">[],
  progress: number,
) {
  const p = THREE.MathUtils.clamp(progress, 0, 3),
    i = Math.min(2, Math.floor(p));
  const t = phase(p - i, 0.25, 0.85);
  return {
    eye: new THREE.Vector3(...stops[i].eye).lerp(
      new THREE.Vector3(...stops[i + 1].eye),
      t,
    ),
    look: new THREE.Vector3(...stops[i].look).lerp(
      new THREE.Vector3(...stops[i + 1].look),
      t,
    ),
  };
}
export function moveAlong(
  target: THREE.Object3D,
  points: Vector3[],
  t: number,
) {
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(scaled));
  const a = new THREE.Vector3(...points[i]),
    b = new THREE.Vector3(...points[i + 1]);
  target.position.copy(a).lerp(b, scaled - i);
  target.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
}
