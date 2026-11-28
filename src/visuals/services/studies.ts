export type Dot = { x: number; y: number; tone: number; opacity: number }
type Point = readonly [number, number, number]
export type FacePoint = readonly [number, number]
export type LineOffsets = Readonly<Record<string, FacePoint>>
export type LineId = `${number}:${number}`
export const lineId = (element: number, segment: number): LineId => `${element}:${segment}`
export type FaceRole = 'top' | 'front' | 'side'
type DrawingElement =
  | { kind: 'stroke'; points: readonly FacePoint[]; vertices: readonly string[]; tone: number; spacing: number; moveAsPath: boolean; fill?: FaceRole; elementIndex?: number; removedSegments?: ReadonlySet<number> }
  | { kind: 'face'; points: readonly FacePoint[]; vertices: readonly string[]; role: FaceRole }
  | { kind: 'mark'; point: FacePoint; vertex: string; tone: number }
export type StudyLinework = DrawingElement[]
type Plot = (pen: Pen) => void
type Study = { from: Plot; to: Plot }

export const studyWidth = 640
export const studyHeight = 410
export const isometricGridStep = 16
export type StudyGrid = { x: number; y: number; step: number }
const COS_30 = Math.sqrt(3) / 2
const TAU = 2 * Math.PI
const INK = .94
const BLUE = .59
const ACCENT = 1
const GUIDE = .13
const STROKE_SPACING = 2.35

/** The two ground axes run at ±30° to match the website grid. Elevation stays vertical. */
export function projectIsometric([x, y, z]: Point): FacePoint {
  return [(x - y) * COS_30, (x + y) / 2 - z]
}

export const studyGridAxes = [projectIsometric([1, 0, 0]), projectIsometric([0, 1, 0]), projectIsometric([0, 0, 1])]
export const studyGridPitch = (step: number) => step * COS_30
export const gridLineInterval = (viewPitch: number) => viewPitch < 5 ? 4 : 1

// Shared corners have one edit even when separate strokes and faces reference them.
const vertexKey = (point: Point) => point.map(value => Math.round(value * 1e6)).join(',')

function sampleDrawing(drawing: StudyLinework) {
  const dots: Dot[] = []
  for (const element of drawing) {
    if (element.kind === 'face') continue
    if (element.kind === 'mark') {
      const [x, y] = element.point
      dots.push({ x, y, tone: element.tone, opacity: 1 })
      continue
    }
    const { points, spacing, tone } = element
    let next = 0
    for (let i = 1; i < points.length; i++) {
      if (element.removedSegments?.has(i - 1)) {
        next = 0
        continue
      }
      const [x, y] = points[i - 1]
      const [endX, endY] = points[i]
      const distance = Math.hypot(endX - x, endY - y)
      while (next < distance) {
        const t = next / distance
        dots.push({ x: x + (endX - x) * t, y: y + (endY - y) * t, tone, opacity: 1 })
        next += spacing
      }
      next -= distance
    }
  }
  return dots
}

function arcPoints(x: number, y: number, rx: number, ry: number, start: number, end: number): FacePoint[] {
  return Array.from({ length: 73 }, (_, i) => {
    const angle = start + i * (end - start) / 72
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)]
  })
}

class Pen {
  readonly drawing: StudyLinework = []
  private reservedDrawingSlots = 0

  dot(point: Point, tone = INK) {
    this.drawing.push({ kind: 'mark', point: projectIsometric(point), vertex: vertexKey(point), tone })
  }

  line(points: readonly Point[], tone = INK, spacing = STROKE_SPACING, moveAsPath = false, fill?: FaceRole) {
    const elementIndex = this.drawing.length + this.reservedDrawingSlots
    this.drawing.push({ kind: 'stroke', points: points.map(projectIsometric), vertices: points.map(vertexKey), tone, spacing, moveAsPath, fill, elementIndex })
  }

  reserveDrawingSlots(count: number) { this.reservedDrawingSlots += count }

  ground([x, y, z]: Point) { return new Plane(this, ([u, v]) => [x + u, y + v, z]) }
  face([x, y, z]: Point) { return new Plane(this, ([u, v]) => [x + u, y, z - v]) }

  fill(points: readonly Point[], role: FaceRole) {
    this.drawing.push({ kind: 'face', points: points.map(projectIsometric), vertices: points.map(vertexKey), role })
  }

  block(x: number, y: number, z: number, width: number, depth: number, height: number, tone = INK) {
    const top = z + height
    const right = x + width, front = y + depth
    this.fill([[x, y, top], [right, y, top], [right, front, top], [x, front, top]], 'top')
    this.fill([[x, front, top], [right, front, top], [right, front, z], [x, front, z]], 'front')
    this.fill([[right, y, top], [right, front, top], [right, front, z], [right, y, z]], 'side')
    this.ground([x, y, top]).rect(0, 0, width, depth, tone)
    this.line([
      [x + width, y, top], [x + width, y, z], [x + width, y + depth, z],
      [x, y + depth, z], [x, y + depth, top],
    ], BLUE)
    this.line([[x + width, y + depth, z], [x + width, y + depth, top]], tone)
  }
}

class Plane {
  constructor(private pen: Pen, private point: (point: FacePoint) => Point) {}

  line(points: readonly FacePoint[], tone = INK, spacing = STROKE_SPACING, moveAsPath = false) {
    this.pen.line(points.map(this.point), tone, spacing, moveAsPath)
  }

  dot(x: number, y: number, tone = INK) { this.pen.dot(this.point([x, y]), tone) }

  fill(points: readonly FacePoint[], role: FaceRole) { this.pen.fill(points.map(this.point), role) }

  rect(x: number, y: number, width: number, height: number, tone = INK) {
    this.line([[x, y], [x + width, y], [x + width, y + height], [x, y + height], [x, y]], tone)
  }

  arc(x: number, y: number, rx: number, ry: number, start = 0, end = TAU, tone = INK) {
    this.line(arcPoints(x, y, rx, ry, start, end), tone, STROKE_SPACING, true)
  }

  disc(radius: number, fill: FaceRole, tone = INK) {
    const points = arcPoints(0, 0, radius, radius, 0, TAU).map(this.point)
    this.pen.line(points, tone, STROKE_SPACING, true, fill)
  }
}

function sheet(pen: Pen, x: number, y: number, z: number, width: number, height: number) {
  pen.block(x, y - 8, z - height, width, 8, height)
  const face = pen.face([x, y, z])
  face.line([[0, height], [0, 0]], INK)
  return face
}

function ledger(pen: Pen, x: number, y: number, z: number, width: number, height: number, tone = INK) {
  const face = sheet(pen, x, y, z, width, height)
  face.line([[12, 15], [width * .58, 15]], ACCENT, 2.3)
  for (let row = 29; row < height - 8; row += 12) {
    face.line([[12, row], [width * .62, row]], tone)
    face.line([[width * .75, row], [width - 12, row]], BLUE)
  }
}

function terminal(pen: Pen, x: number, y: number, z: number, width: number, depth: number, height = 16) {
  pen.block(x, y, z, width, depth, height)
  const top = pen.ground([x, y, z + height])
  top.line([[width * .2, depth * .45], [width * .76, depth * .45]], ACCENT)
  top.line([[width * .2, depth * .65], [width * .54, depth * .65]], BLUE)
}

function rack(pen: Pen, x: number, y: number, z: number, width = 92) {
  for (let row = 0; row < 3; row++) {
    const bottom = z + row * 24
    pen.block(x, y, bottom, width, 40, 16, row === 2 ? INK : BLUE)
    const front = pen.face([x, y + 40, bottom + 16])
    front.line([[16, 8], [32, 8]], ACCENT, 3.5)
    front.line([[width - 32, 8], [width - 8, 8]], BLUE)
  }
}

function bars(face: Plane, x: number, y: number, heights: readonly number[], stride: number) {
  for (const [i, height] of heights.entries()) {
    const left = x + i * stride
    face.rect(left, y - height, stride * .57, height, i % 2 ? BLUE : ACCENT)
  }
}

function surveyLines(plane: Plane, x: number, y: number, radius: number, count: number) {
  for (let ring = 0; ring < count; ring++) {
    const spread = radius * (1 - ring * .115)
    const outline: FacePoint[] = Array.from({ length: 97 }, (_, i) => {
      const angle = TAU * i / 96
      const distance = spread * (1 + .13 * Math.cos(angle * 3) + .04 * Math.sin(angle * 7))
      return [x + distance * Math.cos(angle), y + .79 * distance * Math.sin(angle)]
    })
    plane.line(outline, ring % 3 ? GUIDE : BLUE, 4, true)
  }
}

function constructionSite(pen: Pen) {
  pen.block(-144, 48, 0, 64, 64, 16, BLUE)
  pen.block(16, 32, 0, 192, 128, 16, BLUE)
}

// Tower Crane (9204:4799): long working jib, short counterjib, cab and twin rope falls.
function towerCrane(pen: Pen) {
  for (const [x, y] of [[-128, 64], [-128, 96], [-96, 96], [-96, 64]]) {
    pen.line([[x, y, 16], [x, y, 192]], INK)
  }
  for (let z = 32; z < 192; z += 32) {
    pen.line([[-128, 96, z], [-96, 96, z], [-96, 64, z]], BLUE)
    pen.line([[-128, 96, z], [-96, 96, z + 32]], BLUE)
    pen.line([[-96, 96, z], [-128, 96, z + 32]], GUIDE)
    pen.line([[-96, 64, z], [-96, 96, z + 32]], BLUE)
  }
  pen.block(-144, 48, 192, 64, 64, 16, INK)
  pen.block(-144, 96, 160, 32, 32, 32, INK)
  const cab = pen.face([-144, 128, 192])
  cab.rect(4, 5, 24, 14, BLUE)
  cab.line([[16, 5], [16, 19]], GUIDE)

  pen.block(-192, 64, 208, 96, 16, 16, BLUE)
  pen.block(-192, 48, 192, 32, 48, 48, BLUE)
  const ballast = pen.ground([-192, 48, 240])
  for (const offset of [16, 32]) ballast.line([[0, offset], [32, offset]], BLUE)
  pen.block(-160, 64, 224, 16, 16, 16, INK)

  // The lower chord sits on the grid. The upper chord and webs follow the source taper.
  const jibStart = -96, jibEnd = 144, rail = 208, peak = 256
  pen.line([[jibStart, 64, rail], [jibEnd, 64, rail], [jibEnd, 80, rail], [jibStart, 80, rail]], INK)
  pen.line([[jibStart, 80, rail], [jibStart, 80, peak], [jibEnd, 80, rail]], INK)
  for (let station = jibStart + 48; station < jibEnd; station += 48) {
    const height = rail + (peak - rail) * (jibEnd - station) / (jibEnd - jibStart)
    pen.line([[station - 48, 80, rail], [station, 80, height], [station, 80, rail]], BLUE)
  }
}

function craneHoist(pen: Pen) {
  pen.block(48, 64, 192, 32, 32, 16, INK)
  const trolley = pen.face([48, 96, 208])
  for (const x of [8, 24]) trolley.arc(x, 5, 4, 4, 0, TAU, BLUE)
  for (const x of [58, 70]) pen.line([[x, 80, 192], [x, 80, 144]], ACCENT)
  pen.block(54, 72, 128, 20, 16, 16, INK)
  const hook = pen.face([54, 88, 128])
  hook.line([[14, 0], [14, 8]], ACCENT)
  hook.arc(8, 8, 6, 7, 0, TAU * .56, ACCENT)
}

function constructionCostRecord(pen: Pen, showTotals: boolean) {
  pen.block(224, 0, 48, 112, 16, 112, BLUE)
  const record = pen.face([224, 16, 160])
  record.line([[16, 16], [64, 16]], INK)
  for (const [row, width] of [64, 48, 32].entries()) {
    const top = 48 + row * 16
    record.line([[32, top], [96, top]], GUIDE)
    if (showTotals) record.line([[32, top], [32 + width, top]], row === 0 ? ACCENT : BLUE)
  }
}

export const studies = {
  accounts: {
    from(pen) {
      const rows = [[-135, -56], [-18, 46], [104, 22], [-82, 96]]
      for (const [x, y] of rows) {
        const layer = pen.face([x, y, 130])
        for (let row = 0; row < 4; row++) {
          layer.line([[row * 5, row * 17], [92 - row * 8, row * 17]], row === 0 ? ACCENT : BLUE)
        }
      }
    },
    to(pen) {
      const front = pen.face([0, 48, 0])
      front.line([[64, -176], [64, -128], [-96, -128], [-96, -96]], BLUE)
      front.line([[64, -96], [64, -128], [224, -128], [224, -96]], BLUE)
      ledger(pen, 0, 48, 240, 128, 64)
      for (const x of [-96, 64, 224]) ledger(pen, x - 64, 48, 96, 128, 80)
    },
  },
  'process-mapping': {
    from(pen) {
      for (const [x, y] of [[-160, 48], [-80, -112], [-32, 112], [80, 16], [128, -96], [160, 96]]) {
        terminal(pen, x, y, 0, 64, 48, 16)
      }
    },
    to(pen) {
      // Route to projected centers, then paint the volumes over the hidden ends.
      const routes = pen.ground([0, 0, 8])
      routes.line([[-136, 32], [24, 32], [24, 24], [112, 24]], BLUE)
      routes.line([[112, -96], [112, 160]], BLUE)
      for (const y of [-96, 32, 160]) {
        const tone = y === 32 ? ACCENT : BLUE
        routes.line([[112, y], [216, y]], tone)
        routes.line([[144, y - 8], [160, y], [144, y + 8]], tone)
      }
      terminal(pen, -176, 0, 0, 80, 64, 16)
      pen.block(0, 0, 0, 64, 64, 32)
      const gate = pen.ground([0, 0, 32])
      gate.arc(32, 32, 14, 14, 0, TAU, ACCENT)
      gate.dot(32, 32, ACCENT)
      for (const y of [-96, 32, 160]) terminal(pen, 176, y - 32, 0, 80, 64, 16)
    },
  },
  'erp-implementation': {
    from(pen) {
      pen.block(-175, 11, 10, 120, 88, 22)
      pen.block(100, -85, 55, 120, 88, 22, BLUE)
      pen.block(65, 94, 16, 120, 88, 22)
    },
    to(pen) {
      pen.block(-128, -112, -16, 256, 224, 16, BLUE)
      const base = pen.ground([0, 0, 0])
      for (const side of [-1, 1]) {
        for (const axis of [-1, 1]) {
          base.line([[side * 112, axis * 96], [side * 96, axis * 96], [side * 96, 0], [0, 0]], BLUE)
          base.arc(side * 112, axis * 96, 8, 8, 0, TAU, ACCENT)
        }
      }
      for (const z of [24, 72, 120]) {
        pen.block(-72, -56, z, 144, 112, 24, z === 120 ? ACCENT : INK)
        const face = pen.face([-72, 56, z + 24])
        for (const x of [16, 32, 48, 64]) face.line([[x, 8], [x, 16]], BLUE)
      }
      pen.ground([-72, -56, 144]).rect(48, 32, 48, 48, BLUE)
    },
  },
  'business-intelligence': {
    from(pen) {
      const face = pen.face([-169, 26, 174])
      for (let i = 0; i < 325; i++) {
        face.dot((i * 109) % 338, (i * 79 + Math.floor(i / 7) * 47) % 171, i % 11 ? BLUE : ACCENT)
      }
    },
    to(pen) {
      pen.block(-144, 0, 0, 288, 64, 16, BLUE)
      const face = sheet(pen, -176, 32, 208, 352, 192)
      face.line([[0, 32], [352, 32]], BLUE)
      for (const x of [13, 21, 29]) face.dot(x, 16, ACCENT)
      for (const y of [60, 85, 110, 135]) face.line([[25, y], [211, y]], GUIDE, 6)
      face.line([[25, 54], [25, 154], [211, 154]], BLUE)
      bars(face, 35, 153, [33, 60, 49, 81, 69, 94], 27)
      face.arc(285, 92, 47, 42, -TAU / 4, TAU * .4, ACCENT)
      face.arc(285, 92, 47, 42, TAU * .42, TAU * .71, BLUE)
      face.arc(285, 92, 30, 26, 0, TAU, BLUE)
      face.line([[239, 157], [257, 151], [271, 159], [294, 145], [310, 148], [334, 131]], ACCENT)
    },
  },
  forecasting: {
    from(pen) {
      const face = pen.face([-182, 35, 190])
      for (const [i, offset] of [0, 27, 54].entries()) {
        const trace: FacePoint[] = Array.from({ length: 74 }, (_, j) => [j * 5, 108 - offset + 24 * Math.sin(j * .15 + i)])
        face.line(trace, i ? BLUE : ACCENT)
      }
    },
    to(pen) {
      const chart = sheet(pen, -192, 32, 208, 384, 192)
      for (const y of [32, 65, 98, 131, 164]) chart.line([[22, y], [352, y]], GUIDE, 7)
      chart.line([[22, 24], [22, 164], [354, 164]], BLUE)
      chart.line([[179, 32], [179, 164]], BLUE, 5)
      chart.line([[27, 149], [55, 137], [83, 141], [112, 116], [143, 123], [179, 98]], INK, 2.7)
      chart.arc(179, 98, 6, 6, 0, TAU, ACCENT)
      for (const [i, delta] of [-69, -25, 40].entries()) {
        const path: FacePoint[] = Array.from({ length: 53 }, (_, j) => {
          const t = j / 52
          return [179 + t * 160, 98 + delta * t + Math.sin(t * TAU) * 10]
        })
        chart.line(path, i === 1 ? ACCENT : BLUE)
        chart.arc(339, 98 + delta, 5, 5, 0, TAU, i === 1 ? ACCENT : BLUE)
      }
    },
  },
  consolidation: {
    from(pen) {
      for (const [x, y, z] of [[-145, 47, 144], [-1, 24, 176], [143, -19, 204]]) {
        ledger(pen, x, y, z, 101, 111)
      }
    },
    to(pen) {
      const routes = pen.ground([0, 0, 0])
      for (const y of [-112, 16, 144]) {
        routes.line([[-156, y - 60], [-120, y - 60], [-120, y - 36], [-56, y - 36], [-56, -40]], BLUE)
      }
      routes.arc(-56, -40, 8, 8, 0, TAU, ACCENT)
      routes.line([[-48, -40], [64, -40]], ACCENT)
      routes.line([[-48, -48], [-32, -40], [-48, -32]], ACCENT)
      for (const y of [-112, 16, 144]) ledger(pen, -144, y, 112, 96, 104)
      const report = sheet(pen, 64, 48, 176, 176, 176)
      report.line([[15, 16], [109, 16]], ACCENT)
      for (const y of [35, 49, 63]) {
        report.line([[15, y], [104, y]], INK)
        report.line([[130, y], [158, y]], BLUE)
      }
      report.line([[15, 85], [15, 151], [159, 151]], BLUE)
      bars(report, 26, 150, [26, 42, 29, 54, 63], 24)
    },
  },
  'mine-exploration': {
    from(pen) {
      surveyLines(pen.ground([0, 0, 0]), 0, 0, 157, 8)
    },
    to(pen) {
      pen.block(-128, -112, -16, 256, 224, 16, BLUE)
      const map = pen.ground([0, 0, 0])
      surveyLines(map, 0, 0, 103, 6)
      const stations: FacePoint[] = [[-80, -32], [0, 32], [64, -48]]
      for (let i = 1; i < stations.length; i++) {
        const [x, y] = stations[i]
        map.line([stations[i - 1], [x, stations[i - 1][1]], [x, y]], BLUE, 5)
      }
      for (const [i, [x, y]] of stations.entries()) {
        map.arc(x, y, 11, 11, 0, TAU, ACCENT)
        const depth = -72 + i * 8
        pen.line([[x, y, 48], [x, y, 0]], i === 1 ? ACCENT : INK, 2.5)
        pen.line([[x, y, 0], [x, y, depth]], GUIDE, 4)
        pen.ground([x, y, depth]).disc(16, 'side', BLUE)
        pen.ground([x, y, 48]).rect(-8, -8, 16, 16, BLUE)
      }
    },
  },
  'mine-build': {
    from(pen) {
      constructionSite(pen)
      const plan = pen.ground([0, 0, 16])
      plan.rect(-128, 64, 32, 32, INK)
      constructionCostRecord(pen, false)
    },
    to(pen) {
      constructionSite(pen)
      pen.line([[208, 96, 16], [272, 96, 16], [272, 16, 16], [272, 16, 64]], BLUE)
      towerCrane(pen)
      // Keep the hoist and cost record IDs used in saved edits to the previous drawing.
      pen.reserveDrawingSlots(103)
      craneHoist(pen)
      constructionCostRecord(pen, true)
    },
  },
  'system-audit': {
    from(pen) {
      const grid = pen.ground([0, 0, 0])
      for (const [x, y] of [[-163, -80], [6, -139], [81, -35], [-72, 60], [111, 91]]) {
        grid.arc(x, y, 15, 15, 0, TAU, INK)
        grid.line([[x, y], [x, 0], [0, 0]], BLUE, 5)
      }
    },
    to(pen) {
      const grid = pen.ground([0, 0, 4])
      const terminals = [[-160, 32], [-96, 112], [112, -128], [144, -48]]
      for (const [x, y] of terminals) {
        const lane = y < 0 ? -24 : 32
        grid.line([[x + 20, y + 12], [x + 20, lane], [0, lane], [0, 8]], BLUE, 4)
      }
      for (const [x, y] of terminals) terminal(pen, x, y, 0, 48, 32)
      pen.block(-72, -32, 0, 144, 80, 8, BLUE)
      const plane = pen.face([-72, 32, 168])
      const shield: FacePoint[] = [[0, 24], [72, 0], [144, 24], [136, 80], [124, 112], [104, 136], [72, 152], [40, 136], [20, 112], [8, 80], [0, 24]]
      const back = pen.face([-72, 24, 168])
      back.fill(shield, 'side')
      back.line(shield.slice(0, 5), BLUE, 4)
      plane.fill(shield, 'front')
      plane.line(shield, INK, 2.75)
      plane.line([[38, 77], [62, 102], [113, 53]], ACCENT, 2.1)
    },
  },
  'mobile-development': {
    from(pen) {
      for (const [i, x] of [-144, -64, 18, 104].entries()) {
        const screen = pen.face([x, i % 2 * 46, 136 - i * 12])
        screen.rect(0, 0, 65, 34, BLUE)
        screen.line([[8, 14], [48, 14]], ACCENT)
        screen.line([[8, 22], [34, 22]], BLUE)
      }
    },
    to(pen) {
      const transfer = pen.face([0, 32, 108])
      transfer.line([[-84, -8], [64, -8], [64, 8], [188, 8]], ACCENT)
      transfer.line([[92, 0], [108, 8], [92, 16]], ACCENT)
      transfer.line([[188, 24], [48, 24], [48, 8], [-84, 8]], BLUE)
      transfer.line([[0, 0], [-16, 8], [0, 16]], BLUE)
      const phone = sheet(pen, -144, 32, 216, 120, 216)
      phone.rect(8, 8, 104, 200, BLUE)
      phone.line([[46, 20], [70, 20]], INK)
      phone.line([[39, 195], [77, 195]], ACCENT)
      for (const y of [47, 78, 109, 140]) {
        phone.rect(15, y, 19, 17, BLUE)
        phone.line([[18, y + 9], [23, y + 13], [31, y + 4]], ACCENT, 2.4)
        phone.line([[43, y + 6], [99, y + 6]], INK)
        phone.line([[43, y + 14], [83, y + 14]], BLUE)
      }
      rack(pen, 120, -8, 40, 96)
    },
  },
  'integration-hosting': {
    from(pen) {
      rack(pen, -146, 23, 0)
      rack(pen, 79, -69, 33)
      rack(pen, 32, 109, 9)
    },
    to(pen) {
      const links = pen.ground([0, 0, 0])
      for (const y of [-64, 64]) {
        links.line([[-148, y + 8], [-72, y + 8], [-72, 16], [0, 16]], BLUE)
      }
      pen.line([[0, 16, 136], [0, 16, 0]], ACCENT)
      links.line([[0, 16], [84, 16], [84, -124]], BLUE)
      links.line([[84, 16], [84, 76]], ACCENT)
      links.arc(84, 16, 8, 8, 0, TAU, ACCENT)
      for (const y of [-64, 64]) terminal(pen, -168, y, 0, 56, 32)
      rack(pen, 72, -112, 0, 88)
      rack(pen, 72, 88, 0, 88)
      const face = pen.face([-96, 16, 192])
      const cloud: FacePoint[] = [
        ...arcPoints(48, 72, 32, 32, TAU / 4, TAU * .75),
        ...arcPoints(96, 40, 48, 48, TAU / 2, TAU),
        ...arcPoints(144, 72, 32, 32, -TAU / 4, TAU / 4),
        [48, 104],
      ]
      face.fill(cloud, 'front')
      face.line(cloud, INK, STROKE_SPACING, true)
      face.arc(96, 56, 24, 24, TAU * .11, TAU * .89, BLUE)
      face.arc(96, 56, 8, 8, 0, TAU, ACCENT)
    },
  },
} satisfies Record<string, Study>

export type StudyId = keyof typeof studies

export function buildStudy(id: StudyId, offsets?: LineOffsets, removed?: readonly LineId[]) {
  const { from, to } = studies[id]
  const start = new Pen(), end = new Pen()
  from(start)
  to(end)

  // Fit both poses with the same scale. Framing never zooms during a morph.
  const points = [start, end].flatMap(pose => pose.drawing.flatMap(element => element.kind === 'mark' ? [element.point] : element.points))
  const left = Math.min(...points.map(([x]) => x))
  const right = Math.max(...points.map(([x]) => x))
  const top = Math.min(...points.map(([, y]) => y))
  const bottom = Math.max(...points.map(([, y]) => y))
  const scale = Math.min(526 / (right - left), 322 / (bottom - top))
  const grid: StudyGrid = {
    x: studyWidth / 2 - (left + right) / 2 * scale,
    y: studyHeight / 2 - (top + bottom) / 2 * scale,
    step: isometricGridStep * scale,
  }
  const fit = (dots: Dot[]) => dots.map(dot => ({
    ...dot,
    x: dot.x * scale + grid.x,
    y: dot.y * scale + grid.y,
  }))
  const fitPoint = ([x, y]: FacePoint): FacePoint => [x * scale + grid.x, y * scale + grid.y]
  const movePoint = (point: FacePoint, vertex: string): FacePoint => {
    const offset = offsets?.[vertex]
    return offset ? [point[0] + offset[0] * isometricGridStep, point[1] + offset[1] * isometricGridStep] : point
  }
  const hiddenLines = new Set(removed)
  const edited: StudyLinework = !offsets && !hiddenLines.size ? end.drawing : end.drawing.map((element, index) => {
    if (element.kind === 'mark') return { ...element, point: movePoint(element.point, element.vertex) }
    const points = element.points.map((point, i) => movePoint(point, element.vertices[i]))
    if (element.kind !== 'stroke' || !hiddenLines.size) return { ...element, points }
    const removedSegments = new Set<number>()
    for (let segment = 0; segment < points.length - 1; segment++) {
      if (hiddenLines.has(lineId(element.elementIndex ?? index, element.moveAsPath ? 0 : segment))) removedSegments.add(segment)
    }
    return { ...element, points, removedSegments }
  })
  const linework: StudyLinework = edited.map(element => element.kind === 'mark'
    ? { ...element, point: fitPoint(element.point) }
    : { ...element, points: element.points.map(fitPoint) })
  return { start: fit(sampleDrawing(start.drawing)), end: fit(sampleDrawing(edited)), grid, linework }
}

export type ServiceStudy = ReturnType<typeof buildStudy>

