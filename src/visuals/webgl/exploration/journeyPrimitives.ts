import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import vertexShader from "./campaign.vert.glsl?raw";
import fragmentShader from "./campaign.frag.glsl?raw";
import type { Vector3 } from "./journeyPath";
export const ink = {
  steel: "#b8c4c9",
  dim: "#75848b",
  orange: "#52b9f3",
  teal: "#a1bbc6",
  white: "#d2e3eb",
};
/** Geometry stays local to each animated assembly; edges and dots move with it. */
export function createWorkshop(pointSize: number, pointCount: number) {
  const geometries = new Set<THREE.BufferGeometry>(),
    materials = new Set<THREE.Material>(),
    textures = new Set<THREE.Texture>();
  const wire: THREE.Object3D[] = [],
    dots: THREE.Points[] = [];
  let remainingPoints = pointCount;
  let seed = 72619;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function group(parent: THREE.Group, position: Vector3 = [0, 0, 0]) {
    const g = new THREE.Group();
    g.position.set(...position);
    parent.add(g);
    return g;
  }
  function mesh(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    position: Vector3,
    color = ink.steel,
    rotation: Vector3 = [0, 0, 0],
  ) {
    const material = new THREE.MeshBasicMaterial({ color });
    materials.add(material);
    geometries.add(geometry);
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...position);
    m.rotation.set(...rotation);
    parent.add(m);
    return m;
  }
  const box = (p: THREE.Group, size: Vector3, at: Vector3, c = ink.steel) =>
    mesh(p, new THREE.BoxGeometry(...size), at, c);
  const cylinder = (
    p: THREE.Group,
    radius: number,
    length: number,
    at: Vector3,
    c = ink.steel,
    rotation: Vector3 = [0, 0, 0],
  ) =>
    mesh(
      p,
      new THREE.CylinderGeometry(radius, radius, length, radius < 0.1 ? 8 : 24),
      at,
      c,
      rotation,
    );
  function beam(
    p: THREE.Group,
    a: Vector3,
    b: Vector3,
    width = 0.055,
    c = ink.steel,
  ) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      d = end.clone().sub(start);
    const geometry = new THREE.BoxGeometry(width, d.length(), width);
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    return mesh(
      p,
      geometry,
      start.add(end).multiplyScalar(0.5).toArray() as Vector3,
      c,
    );
  }
  function pipe(
    p: THREE.Group,
    points: Vector3[],
    radius = 0.045,
    c = ink.steel,
  ) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((v) => new THREE.Vector3(...v)),
    );
    return mesh(
      p,
      new THREE.TubeGeometry(
        curve,
        Math.max(12, points.length * 6),
        radius,
        8,
        false,
      ),
      [0, 0, 0],
      c,
    );
  }
  function ring(
    p: THREE.Group,
    radius: number,
    at: Vector3,
    c = ink.steel,
    rotation: Vector3 = [0, 0, 0],
  ) {
    return mesh(
      p,
      new THREE.TorusGeometry(radius, 0.025, 6, 48),
      at,
      c,
      rotation,
    );
  }
  function line(p: THREE.Group, points: Vector3[], color = ink.dim) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map((v) => new THREE.Vector3(...v)),
    );
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.75,
    });
    geometries.add(geometry);
    materials.add(material);
    const l = new THREE.Line(geometry, material);
    p.add(l);
    wire.push(l);
    return l;
  }
  function mark(p: THREE.Group, at: Vector3, size = 1) {
    const g = group(p, at);
    for (let i = 0; i < 3; i++)
      box(
        g,
        [0.07 * size, 0.32 * size, 0.035],
        [(i - 1) * 0.15 * size, 0, 0],
        ink.orange,
      );
    return g;
  }
  function label(
    p: THREE.Group,
    text: string,
    at: Vector3,
    width = 3,
    color = ink.white,
  ) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = color;
    ctx.font = "96px Arial";
    const fontSize = Math.min(
      96,
      (96 * 940) / Math.max(1, ctx.measureText(text).width),
    );
    ctx.font = `${fontSize}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 512, 64);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.add(texture);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
    });
    materials.add(material);
    const sprite = new THREE.Sprite(material);
    sprite.position.set(...at);
    sprite.scale.set(width, width / 8, 1);
    p.add(sprite);
    return sprite;
  }
  function sheet(
    p: THREE.Group,
    at: Vector3,
    title: string,
    supplier = "",
    type = 0,
  ) {
    const g = group(p, at);
    g.scale.setScalar(0.68);
    box(g, [2.6, 2.8, 0.045], [0, 0, 0], ink.orange);
    mark(g, [-0.85, 0.96, 0.04], 0.7);
    label(g, title, [0, 0.53, 0.08], 2.3);
    if (supplier) label(g, supplier, [0, 0.12, 0.08], 2.25, ink.orange);
    if (title === "supplier invoices")
      label(g, "purchase orders", [0, -0.53, 0.08], 1.9, ink.teal);
    for (let i = 0; i < 3; i++)
      line(
        g,
        [
          [-1, -0.35 - i * 0.25, 0.04],
          [1, -0.35 - i * 0.25, 0.04],
        ],
        ink.steel,
      );
    // Distinct supplier symbols: drilling mast and laboratory flask.
    line(
      g,
      type === 0
        ? [
            [0.68, 0.83, 0.06],
            [0.85, 1.18, 0.06],
            [1.02, 0.83, 0.06],
            [0.68, 0.83, 0.06],
          ]
        : [
            [0.78, 1.18, 0.06],
            [0.78, 1.03, 0.06],
            [0.65, 0.83, 0.06],
            [1.05, 0.83, 0.06],
            [0.92, 1.03, 0.06],
            [0.92, 1.18, 0.06],
          ],
      ink.orange,
    );
    return g;
  }
  function bake(root: THREE.Group) {
    for (const child of [...root.children])
      if (child instanceof THREE.Group) bake(child);
    const buckets = new Map<string, THREE.BufferGeometry[]>();
    for (const child of [...root.children])
      if (child instanceof THREE.Mesh) {
        child.updateMatrix();
        const geo = child.geometry.clone().applyMatrix4(child.matrix);
        geometries.add(geo);
        const color = (
          child.material as THREE.MeshBasicMaterial
        ).color.getHexString();
        const list = buckets.get(color) || [];
        list.push(geo);
        buckets.set(color, list);
        root.remove(child);
      }
    for (const [color, list] of buckets) {
      const geo = mergeGeometries(list);
      geometries.add(geo);
      const surface = new THREE.MeshBasicMaterial({
        color: "#30373b",
        transparent: true,
        opacity: 0.6,
        depthWrite: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      materials.add(surface);
      root.add(new THREE.Mesh(geo, surface));
      const edges = new THREE.EdgesGeometry(geo, 16);
      geometries.add(edges);
      const mat = new THREE.LineBasicMaterial({
        color: "#" + color,
        transparent: true,
        opacity: 0.53,
      });
      materials.add(mat);
      const outline = new THREE.LineSegments(edges, mat);
      root.add(outline);
      wire.push(outline);
      const pos = geo.getAttribute("position"),
        coords: number[] = [],
        colors: number[] = [],
        tint = new THREE.Color("#" + color);
      const stride = Math.max(1, Math.floor(18000 / pointCount));
      for (let i = 0; i < pos.count && remainingPoints > 0; i += stride) {
        remainingPoints--;
        coords.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        colors.push(tint.r, tint.g, tint.b);
        if (
          remainingPoints > 0 &&
          i % 3 === 0 &&
          i + 2 < pos.count &&
          random() > 0.3
        ) {
          remainingPoints--;
          const a = random(),
            b = random() * (1 - a),
            d = 1 - a - b;
          coords.push(
            pos.getX(i) * a + pos.getX(i + 1) * b + pos.getX(i + 2) * d,
            pos.getY(i) * a + pos.getY(i + 1) * b + pos.getY(i + 2) * d,
            pos.getZ(i) * a + pos.getZ(i + 1) * b + pos.getZ(i + 2) * d,
          );
          colors.push(tint.r, tint.g, tint.b);
        }
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(coords, 3),
      );
      particleGeo.setAttribute(
        "aChartColor",
        new THREE.Float32BufferAttribute(colors, 3),
      );
      geometries.add(particleGeo);
      const particleMat = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: { uPointSize: { value: pointSize } },
      });
      materials.add(particleMat);
      const particles = new THREE.Points(particleGeo, particleMat);
      dots.push(particles);
      root.add(particles);
    }
  }
  return {
    beam,
    pipe,
    ring,
    mesh,
    group,
    box,
    cylinder,
    line,
    mark,
    label,
    sheet,
    bake,
    display(showWire: boolean, showPoints: boolean, size: number) {
      wire.forEach((o) => (o.visible = showWire));
      dots.forEach((o) => {
        o.visible = showPoints;
        (o.material as THREE.ShaderMaterial).uniforms.uPointSize.value = size;
      });
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
