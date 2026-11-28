/** Photo-based UX800 reconstruction. Authored contours only; no panel fills,
 * Figma geometry or depth meshes. +Y is up; the feed axis follows +X. */
type V3 = [number, number, number]
type Path = { points: V3[]; highlight: boolean; group: string; length: number; closed: boolean }
type Contour = { start: number; count: number; spacing: number; straight: boolean; group: string }
export const UX800_MODEL_INFO = { name: 'UX800 core drill rig', recommendedDots: 2400, source: 'https://www.mega-drilling.com/sale-24182285-800-meter-underground-core-drilling-rigs-multipurpose-high-flexibility.html' } as const

function buildDefinition() {
  const paths: Path[] = []
  let group = 'skid'
  const path = (points: V3[], highlight = false, closed = false) => {
    if (closed) points = [...points, points[0]]
    const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, axis) => v - points[i][axis])), 0)
    if (length > 0) paths.push({ points, highlight, group, length, closed })
  }
  const line = (a: V3, b: V3, highlight = false) => path([a, b], highlight)
  const box = (center: V3, size: V3, transform: (p: V3) => V3 = p => p) => {
    const p = (x: number, y: number, z: number) => transform(center.map((v, i) => v + [x, y, z][i] * size[i] / 2) as V3)
    for (const y of [-1, 1]) path([p(-1,y,-1),p(1,y,-1),p(1,y,1),p(-1,y,1)], false, true)
    for (const x of [-1, 1]) for (const z of [-1, 1]) line(p(x,-1,z),p(x,1,z))
  }
  const ring = (center: V3, radius: number, plane: 'yz' | 'xy' | 'xz', transform: (p: V3) => V3 = p => p, highlight = false) => {
    path(Array.from({ length: 64 }, (_, i) => {
      const t = i / 64 * Math.PI * 2, c = Math.cos(t) * radius, s = Math.sin(t) * radius
      return transform([center[0] + (plane === 'yz' ? 0 : c), center[1] + (plane === 'xz' ? 0 : plane === 'yz' ? c : s), center[2] + (plane === 'xy' ? 0 : s)])
    }), highlight, true)
  }
  // Cylinders have two silhouette rails instead of four overlapping axial rows.
  const tube = (a: V3, b: V3, radius: number) => {
    const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d), n = d.map(v => v / length)
    const ref = Math.abs(n[1]) < .9 ? [0,1,0] : [0,0,1]
    const cross = (a: number[], b: number[]) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    const raw = cross(n, ref), scale = Math.hypot(...raw), u = raw.map(v => v / scale), v = cross(n, u)
    const at = (p: V3, t: number): V3 => p.map((value, i) => value + radius * (u[i] * Math.cos(t) + v[i] * Math.sin(t))) as V3
    for (const p of [a, b]) path(Array.from({ length: 48 }, (_, i) => at(p, i / 48 * Math.PI * 2)), false, true)
    for (const t of [0, Math.PI]) line(at(a, t), at(b, t))
  }
  // The two runners and two crossbars establish a simple, grounded base.
  for (const z of [-.64, .64]) path([[-1.55,.13,z],[-1.38,.04,z],[1.35,.04,z],[1.55,.18,z],[1.35,.26,z],[-1.38,.26,z]], false, true)
  for (const x of [-1.05, 1.05]) line([x,.2,-.64],[x,.2,.64])
  box([.05,.38,0],[1.15,.22,.9]); ring([.05,.53,0],.38,'xz')
  group = 'positioner'
  for (const z of [-.36,.36]) path([[-.45,.53,z],[.1,1.08,z],[.57,.62,z]], false, true)
  ring([.1,.91,-.38],.23,'xy'); ring([.1,.91,-.38],.09,'xy')
  line([.1,.91,-.38],[.1,.91,.38])
  const angle = 52 * Math.PI / 180, co = Math.cos(angle), si = Math.sin(angle)
  const feed = ([u,v,z]: V3): V3 => [.1 + u * co - v * si, 1.08 + u * si + v * co, z]
  group = 'feed-bed'
  // Open rail profiles retain the long feed silhouette without doubled edges.
  for (const z of [-.27,.27]) path([feed([-1.67,-.08,z]),feed([1.98,-.08,z]),feed([1.98,.08,z]),feed([-1.67,.08,z])], false, true)
  for (const u of [-1.5,.2,1.95]) line(feed([u,-.08,-.27]),feed([u,-.08,.27]))
  for (const z of [-.18,.18]) line(feed([-1.53,.15,z]),feed([1.96,.15,z]))
  group = 'lift-cylinder'
  tube([1.05,.3,-.34],feed([.55,-.24,-.34]),.075)
  line(feed([.55,-.24,-.34]),feed([.95,-.24,-.34]))
  group = 'rotation-head'
  path([feed([-.20,.15,-.37]),feed([.48,.15,-.37]),feed([.48,.15,.37]),feed([-.20,.15,.37])], false, true)
  for (const z of [-.28,.28]) line(feed([.12,.15,z]),feed([.12,.33,z]))
  // A readable chuck, head barrel and separate motor replace the bolt cluster.
  ring([-.12,.58,0],.34,'yz',feed); ring([-.12,.58,0],.13,'yz',feed)
  ring([.30,.58,0],.34,'yz',feed)
  for (const t of [0, Math.PI]) line(feed([-.12,.58+Math.cos(t)*.34,Math.sin(t)*.34]),feed([.30,.58+Math.cos(t)*.34,Math.sin(t)*.34]))
  tube(feed([.42,.58,0]),feed([1.02,.58,0]),.20)
  group = 'rod-holder'
  path([feed([-1.40,.12,-.25]),feed([-1.40,.37,-.25]),feed([-1.40,.37,.25]),feed([-1.40,.12,.25])])
  ring([-1.40,.58,0],.18,'yz',feed)
  group = 'drill-string'
  // One clear orange axis connects the chuck, holder and exposed drill rod.
  line(feed([-1.94,.58,0]),feed([-.12,.58,0]),true)
  ring([-.85,.58,0],.055,'yz',feed,true)
  group = 'safety-guard'
  // Three hoops and one pair of top rails leave the rotation head unobstructed.
  for (const z of [-.57,.57]) line(feed([-1.56,1.12,z]),feed([1.85,1.12,z]))
  for (const u of [-1.56,.15,1.85]) path([feed([u,.65,-.57]),feed([u,1.12,-.57]),feed([u,1.12,.57]),feed([u,.65,.57])])
  group = 'wireline-winch'
  for (const z of [-.68,-.92]) ring([-.72,.70,z],.25,'xy')
  ring([-.72,.70,-.92],.08,'xy')
  for (const y of [.45,.95]) line([-.72,y,-.68],[-.72,y,-.92])
  path([[-1.0,.28,-.92],[-1.0,.70,-.92],[-.44,.70,-.92],[-.44,.28,-.92]])
  group = 'services'
  // A single hose and one feed-service loop replace layered bundles and rungs.
  path(Array.from({ length: 48 }, (_, i) => { const t=i/47; return [-.35+1.55*t,.42+Math.sin(Math.PI*t)*.58,-.91-Math.sin(Math.PI*t)*.23] as V3 }))
  path(Array.from({ length: 48 }, (_, i) => { const t=i/47; return feed([.55+1.2*t,.35+Math.sin(Math.PI*t)*.2,-.4]) }))
  const all = paths.flatMap(p => p.points)
  const low = [0,1,2].map(axis => Math.min(...all.map(p => p[axis])))
  const high = [0,1,2].map(axis => Math.max(...all.map(p => p[axis])))
  const span = Math.max(...high.map((v,i) => v-low[i])), center = high.map((v,i) => (v+low[i])/2)
  for (const p of paths) { p.points=p.points.map(point => point.map((v,i) => (v-center[i])/span) as V3); p.length/=span }
  return paths
}
const definition = buildDefinition()
const totalLength = definition.reduce((sum, path) => sum + path.length, 0)
let cache: { count: number; positions: Float32Array; highlights: Float32Array; contours: Contour[] } | undefined

/** Allocate dots by contour length, then walk each contour at constant arc length.
 * Largest remainders keep the exact point budget without stochastic spacing. */
export function sampleUx800Points(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 64512) throw new Error('UX800 point count must be 1–64,512.')
  if (cache?.count === count) return cache
  const quotas = definition.map(path => count * path.length / totalLength)
  const allocated = quotas.map(Math.floor)
  const order = quotas.map((quota, i) => ({ i, remainder: quota-allocated[i] })).sort((a,b) => b.remainder-a.remainder || a.i-b.i)
  const extra = count - allocated.reduce((sum,n) => sum+n,0)
  for (let i=0; i<extra; i++) allocated[order[i].i]++
  const positions = new Float32Array(count*3), highlights = new Float32Array(count), contours: Contour[] = []
  let offset = 0
  definition.forEach((path, index) => {
    const n = allocated[index]
    if (!n) return
    const spacing = path.length/n
    contours.push({ start: offset, count: n, spacing, straight: path.points.length === 2, group: path.group })
    let segment = 0, before = 0
    const lengths = path.points.slice(1).map((p,i) => Math.hypot(...p.map((v,axis) => v-path.points[i][axis])))
    for (let i=0; i<n; i++) {
      const distance = (i+.5)*spacing
      while (segment<lengths.length-1 && distance>before+lengths[segment]) before+=lengths[segment++]
      const a=path.points[segment], b=path.points[segment+1], t=(distance-before)/lengths[segment]
      for (let axis=0; axis<3; axis++) positions[offset*3+axis]=a[axis]+(b[axis]-a[axis])*t
      highlights[offset]=path.highlight?1:0
      offset++
    }
  })
  cache={count,positions,highlights,contours}
  return cache
}
export function getUx800ModelStats() {
  return { paths: definition.length, segments: definition.reduce((sum,path) => sum+path.points.length-1,0), groups: [...new Set(definition.map(path => path.group))], filledFaces: 0, triangles: 0 }
}
