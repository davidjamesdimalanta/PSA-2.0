import * as THREE from 'three'

export type TruckKind = '777' | '797'
type V3 = [number, number, number]
type MaterialKey = 'paint' | 'rubber' | 'steel' | 'glass' | 'grille' | 'light'
type Region = 'body' | 'wheels' | 'cab' | 'platform' | 'chassis'
type Face = { a: V3; b: V3; c: V3; material: MaterialKey; weight: number; region: Region; twoSided?: boolean; component?: string }
type Edge = { a: V3; b: V3; weight: number; normal: V3 }

export const TRUCK_MODEL_INFO = {
  '777': { name: 'Caterpillar 777', length: 10.004, width: 6.2, height: 5.177, wheelbase: 4.57, recommendedDots: 24000, url: '/assets/models/caterpillar-777.glb' },
  '797': { name: 'Caterpillar 797F', length: 15.08, width: 9.755, height: 7.709, wheelbase: 7.195, recommendedDots: 28000, url: '/assets/models/caterpillar-797.glb' },
} as const

/** Reference-based exterior and exposed running gear; +X is front, -Z is cab side. */
function buildTruckDefinition(kind: TruckKind) {
  const big = kind === '797'
  const scale = big ? 1 : 0.665
  const s = (value: number) => value * scale
  const faces: Face[] = []
  const edges: Edge[] = []
  const tri = (a: V3, b: V3, c: V3, material: MaterialKey = 'paint', weight = 1, region: Region = 'body') => faces.push({ a, b, c, material, weight, region })
  const quad = (a: V3, b: V3, c: V3, d: V3, material: MaterialKey = 'paint', weight = 1, region: Region = 'body') => {
    tri(a, b, c, material, weight, region); tri(a, c, d, material, weight, region)
  }
  const markThinPanel=(start=faces.length-2)=>{for(let i=start;i<faces.length;i++)faces[i].twoSided=true}
  const edge = (a: V3, b: V3, weight = 1, normal?:V3) => {
    const x=(a[0]+b[0])*0.5,z=(a[2]+b[2])*0.5
    // Authored broad face normals keep the opposite-side rail/window cage hidden.
    normal??=x>s(6.5)?[1,0,0]:Math.abs(z)>s(1.3)?[0,0,Math.sign(z)]:x>s(3)?[1,0,0]:[0,1,0]
    edges.push({a,b,weight,normal})
  }
  const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  const poly = (points: V3[], material: MaterialKey = 'paint', weight = 1, region: Region = 'body', outline = false) => {
    for (let i = 1; i < points.length - 1; i++) tri(points[0], points[i], points[i + 1], material, weight, region)
    if (outline) {
      const normal=new THREE.Vector3(...points[1]).sub(new THREE.Vector3(...points[0])).cross(new THREE.Vector3(...points[2]).sub(new THREE.Vector3(...points[0]))).normalize().toArray() as V3
      points.forEach((a, i) => edge(a, points[(i + 1) % points.length], 1.5,normal))
    }
  }
  const box = (center: V3, size: V3, material: MaterialKey = 'paint', weight = 0.8, region: Region = 'platform') => {
    const p = (x: number, y: number, z: number): V3 => [center[0] + x * size[0] * 0.5, center[1] + y * size[1] * 0.5, center[2] + z * size[2] * 0.5]
    quad(p(-1,-1,-1), p(-1,-1,1), p(-1,1,1), p(-1,1,-1), material, weight, region)
    quad(p(1,-1,1), p(1,-1,-1), p(1,1,-1), p(1,1,1), material, weight, region)
    quad(p(-1,-1,1), p(1,-1,1), p(1,1,1), p(-1,1,1), material, weight, region)
    quad(p(1,-1,-1), p(-1,-1,-1), p(-1,1,-1), p(1,1,-1), material, weight, region)
    quad(p(-1,1,-1), p(-1,1,1), p(1,1,1), p(1,1,-1), material, weight, region)
    // Exposed running gear needs downward-facing dots as well as side surfaces.
    quad(p(-1,-1,1), p(-1,-1,-1), p(1,-1,-1), p(1,-1,1), material, region === 'chassis' ? weight : 0, region)
  }
  const beam = (a: V3, b: V3, radius = s(0.045), material: MaterialKey = 'steel', outline = true, facingNormal?:V3) => {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()
    const normal = new THREE.Vector3(0, Math.abs(d.y) < 0.9 ? 1 : 0, Math.abs(d.y) < 0.9 ? 0 : 1).cross(d).normalize()
    const tangent = d.clone().cross(normal)
    const p = (v: V3, angle: number): V3 => [v[0] + radius * (normal.x * Math.cos(angle) + tangent.x * Math.sin(angle)), v[1] + radius * (normal.y * Math.cos(angle) + tangent.y * Math.sin(angle)), v[2] + radius * (normal.z * Math.cos(angle) + tangent.z * Math.sin(angle))]
    for (let i = 0; i < 6; i++) quad(p(a,i*Math.PI/3),p(b,i*Math.PI/3),p(b,(i+1)*Math.PI/3),p(a,(i+1)*Math.PI/3),material,0,'platform')
    if (outline) edge(a,b,0.85,facingNormal)
  }
  // Closed, outward-wound mechanical surfaces. Unlike the fine safety rails,
  // these receive area samples: a shaft or strut must not become one dotted line.
  const member = (a: V3, b: V3, width: number, height: number, material: MaterialKey = 'paint', weight = .8) => {
    const direction = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()
    const side = new THREE.Vector3(0, Math.abs(direction.y) < .95 ? 1 : 0, Math.abs(direction.y) < .95 ? 0 : 1).cross(direction).normalize()
    const up = direction.clone().cross(side)
    const p = (v: V3, u: number, w: number): V3 => v.map((value, axis) => value + side.getComponent(axis) * u * width / 2 + up.getComponent(axis) * w * height / 2) as V3
    const ring = (v: V3) => [p(v, -1, -1), p(v, 1, -1), p(v, 1, 1), p(v, -1, 1)]
    const aa = ring(a), bb = ring(b)
    poly([...aa].reverse(), material, weight, 'chassis'); poly(bb, material, weight, 'chassis')
    for (let i = 0; i < 4; i++) quad(aa[i], aa[(i + 1) % 4], bb[(i + 1) % 4], bb[i], material, weight, 'chassis')
  }
  const cylinder = (a: V3, b: V3, radius: number, material: MaterialKey = 'steel', weight = .8, endRadius = radius) => {
    const direction = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()
    const side = new THREE.Vector3(0, Math.abs(direction.y) < .95 ? 1 : 0, Math.abs(direction.y) < .95 ? 0 : 1).cross(direction).normalize()
    const up = direction.clone().cross(side)
    const p = (v: V3, angle: number, r: number): V3 => v.map((value, axis) => value + r * (side.getComponent(axis) * Math.cos(angle) + up.getComponent(axis) * Math.sin(angle))) as V3
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6, next = (i + 1) * Math.PI / 6
      const aa = p(a, angle, radius), ab = p(a, next, radius), ba = p(b, angle, endRadius), bb = p(b, next, endRadius)
      quad(aa, ab, bb, ba, material, weight, 'chassis')
      tri(a, ab, aa, material, weight, 'chassis'); tri(b, ba, bb, material, weight, 'chassis')
    }
  }
  const mechanism = (name: string, build: () => void) => {
    const start = faces.length
    build()
    for (let i = start; i < faces.length; i++) faces[i].component = name
  }

  // Body sides follow the actual rising rear floor, flared cross-section and open tail.
  const tail = big ? -7.54 : -5.002
  const front = big ? 1.26 : 1.36
  const upperFront = big ? 2.9 : 2.1
  const floorY = big ? 3.58 : 2.46
  const tailY = big ? 5.37 : 3.67
  const topY = big ? 6.998 : 4.38
  const tailTop = big ? 5.6 : 4.23
  const shoulder = big ? -5.3 : -4.78
  const upperW = big ? 4.8775 : 2.762
  const floorW = big ? 3.52 : 2.15
  const frontFloorW = big ? 3.43 : 2.06
  const canopyX = big ? 7.262 : 4.85
  const canopyY = big ? 7.709 : 5.177
  const canopyW = big ? 4.558 : 3.1
  const bodySide = (side: number): V3[] => [[front,floorY,side*frontFloorW],[tail,tailY,side*floorW],[tail,tailTop,side*upperW],[shoulder,topY,side*upperW],[upperFront,topY,side*upperW]]
  for (const side of [-1,1]) {
    const panel = bodySide(side)
    const panelStart=faces.length
    poly(side > 0 ? [...panel].reverse() : panel,'paint',1.8,'body',true)
    markThinPanel(panelStart)
    // Heavy extruded upper rail and lower rub rail make the profile legible in points.
    for (let i = 1; i < panel.length - 1; i++) beam(panel[i],panel[i+1],s(0.12),'paint')
    const rubA: V3 = [front + s(0.18),floorY + s(1.16),side*(frontFloorW + s(0.56))]
    const rubB: V3 = [tail,tailTop - s(0.15),side*(upperW + s(0.03))]
    beam(rubA,rubB,s(0.12),'paint')
    // Sparse structural ribs on the outside of the dump body.
    const ribs = big ? 4 : 5
    for(let i=0;i<ribs;i++) {
      const t=(i+0.6)/ribs
      const lower=mix([front,floorY,side*frontFloorW],[tail,tailY,side*floorW],t)
      const upper=mix([upperFront,topY,side*upperW],[shoulder,topY,side*upperW],t)
      beam(mix(lower,upper,0.2),mix(lower,upper,0.91),s(0.075),'paint')
    }
  }
  quad([tail,tailY,-floorW],[tail,tailY,floorW],[front,floorY,frontFloorW],[front,floorY,-frontFloorW],'paint',0.95,'body')
  edge([tail,tailY,-floorW],[tail,tailY,floorW],2)
  quad([front,floorY,frontFloorW],[front,floorY,-frontFloorW],[upperFront,topY,-upperW],[upperFront,topY,upperW],'paint',1.1,'body')
  markThinPanel()
  // The 777 canopy kicks upward immediately behind its cab. A single ramp from
  // the load-bed rim would intersect the roof and is not the actual side profile.
  const canopyHingeX=big?upperFront:2.32
  const canopyHingeY=big?topY:5.035
  const canopyHingeW=big?upperW:3.01
  if(!big){quad([upperFront,topY,-upperW],[upperFront,topY,upperW],[canopyHingeX,canopyHingeY,canopyHingeW],[canopyHingeX,canopyHingeY,-canopyHingeW],'paint',1.4,'body');markThinPanel()}
  quad([canopyHingeX,canopyHingeY,-canopyHingeW],[canopyHingeX,canopyHingeY,canopyHingeW],[canopyX,canopyY,canopyW],[canopyX,canopyY,-canopyW],'paint',1.4,'body')
  markThinPanel()
  for(const side of [-1,1]) {
    if(!big)beam([upperFront,topY,side*upperW],[canopyHingeX,canopyHingeY,side*canopyHingeW],s(0.1),'paint')
    beam([canopyHingeX,canopyHingeY,side*canopyHingeW],[canopyX,canopyY,side*canopyW],s(0.1),'paint')
    quad([canopyX,canopyY,side*canopyW],[canopyHingeX,canopyHingeY,side*canopyHingeW],[canopyHingeX,canopyHingeY-s(0.22),side*canopyHingeW],[canopyX,canopyY-s(0.42),side*canopyW],'paint',1.2,'body')
  }
  quad([canopyX,canopyY,-canopyW],[canopyX,canopyY,canopyW],[canopyX,canopyY-s(0.4),canopyW],[canopyX,canopyY-s(0.4),-canopyW],'paint',1.2,'body')
  edge([canopyX,canopyY,-canopyW],[canopyX,canopyY,canopyW],2)

  // Six rounded tires: two front singles and four rear duals, each with a recessed hub.
  const radius = big ? 2.015 : 1.34
  const tireWidth = big ? 1.47 : 0.78
  const rearX = big ? -3.596 : -1.957
  const frontX = rearX + TRUCK_MODEL_INFO[kind].wheelbase
  const frontTrack = big ? 3.267 : 2.0815
  const dualCenter = big ? 3.1165 : 1.788
  const dualGap = big ? 0.178 : 0.128
  const wheelCenters: V3[] = []
  for(const side of [-1,1]) {
    wheelCenters.push([frontX,radius,side*frontTrack])
    wheelCenters.push([rearX,radius,side*(dualCenter-(tireWidth+dualGap)*0.5)])
    wheelCenters.push([rearX,radius,side*(dualCenter+(tireWidth+dualGap)*0.5)])
  }
  for(let wi=0;wi<wheelCenters.length;wi++) {
    const center=wheelCenters[wi]
    const outerSide=Math.sign(center[2])
    const profile: [number,number][] = [[0.46,-0.5],[0.72,-0.51],[0.93,-0.45],[1,-0.32],[1,0.32],[0.93,0.45],[0.72,0.51],[0.46,0.5]]
    const circlePoint = (angle:number,r:number,z:number):V3=>[center[0]+Math.cos(angle)*radius*r,center[1]+Math.sin(angle)*radius*r,center[2]+z*tireWidth]
    for(let ring=0;ring<profile.length-1;ring++) {
      for(let j=0;j<56;j++) {
        const a=j*Math.PI*2/56,b=(j+1)*Math.PI*2/56
        const [r0,z0]=profile[ring], [r1,z1]=profile[ring+1]
        quad(circlePoint(a,r0,z0),circlePoint(b,r0,z0),circlePoint(b,r1,z1),circlePoint(a,r1,z1),'rubber',0.72,'wheels')
      }
    }
    for(const side of [-1,1]) {
      for(let j=0;j<56;j++) {
        const a=j*Math.PI*2/56,b=(j+1)*Math.PI*2/56
        const hubQuad=(vertices:V3[],weight:number)=>poly(side<0?[...vertices].reverse():vertices,'paint',weight,'wheels')
        hubQuad([circlePoint(a,0.46,side*0.5),circlePoint(b,0.46,side*0.5),circlePoint(b,0.38,side*0.36),circlePoint(a,0.38,side*0.36)],0.8)
        hubQuad([circlePoint(a,0.38,side*0.36),circlePoint(b,0.38,side*0.36),circlePoint(b,0.15,side*0.42),circlePoint(a,0.15,side*0.42)],1.2)
        hubQuad([circlePoint(a,0.15,side*0.42),circlePoint(b,0.15,side*0.42),circlePoint(a,0,side*0.43)],1.2)
        if(side===outerSide && wi%3!==1) {
          edge(circlePoint(a,0.95,side*0.44),circlePoint(b,0.95,side*0.44),1.1,[0,0,side])
          edge(circlePoint(a,0.46,side*0.5),circlePoint(b,0.46,side*0.5),1.4,[0,0,side])
        }
      }
    }
    // Chevron tread strips follow the tire curvature. Their gaps remain negative space.
    for(let j=0;j<28;j++) {
      const angle=j*Math.PI*2/28
      for(const side of [-1,1]) {
        const a=circlePoint(angle-0.045,1.006,0),b=circlePoint(angle+0.06,1.006,side*0.33)
        const c=circlePoint(angle+0.13,1.006,side*0.33),d=circlePoint(angle+0.025,1.006,0)
        quad(a,b,c,d,'grille',0.16,'wheels')
        edge(a,b,0.3,[Math.cos(angle),Math.sin(angle),0])
      }
    }
  }

  const platformY=big?4.25:3.08
  const platformFront=big?7.42:4.98
  const platformRear=big?2.68:1.83
  const platformW=big?4.38:2.97
  const frameY = big ? 2.65 : 1.95, railZ = big ? 1.04 : .662
  const railWidth = big ? .33 : .165, railHeight = big ? .72 : .39
  const pivotX = rearX - (big ? .91 : .591), pivotY = radius + (big ? 1.8 : 1.393)
  const bedY = (x: number) => floorY + (tailY - floorY) * (front - x) / (front - tail)
  const underfloorY = (x: number) => bedY(x) - s(.24)

  mechanism('ladder-frame', () => {
    for (const side of [-1, 1]) {
      const z = side * railZ
      member([platformFront - s(.18), frameY, z], [rearX + s(.8), frameY, z], railWidth, railHeight)
      member([rearX + s(.8), frameY, z], [pivotX, pivotY - s(.16), z], railWidth, railHeight)
    }
    for (const x of [platformFront - s(.3), frontX, s(.2), rearX + s(.8)]) {
      member([x, frameY, -railZ], [x, frameY, railZ], s(.38), railHeight)
    }
    member([pivotX, pivotY - s(.16), -railZ], [pivotX, pivotY - s(.16), railZ], s(.42), railHeight)
  })
  mechanism('dump-body-supports', () => {
    // Longitudinal sills and cross-bearers follow the sloped floor, not a flat box.
    for (const side of [-1, 1]) {
      const z = side * railZ
      member([front, underfloorY(front), z], [tail + s(.16), underfloorY(tail + s(.16)), z], s(.32), s(.3), 'paint', 1)
      // The rear pivot is carried by the raised frame, with a pinned body bracket.
      member([pivotX, pivotY, z], [pivotX, underfloorY(pivotX), z], s(.42), s(.42))
      cylinder([pivotX, pivotY, z - s(.3)], [pivotX, pivotY, z + s(.3)], s(.19), 'steel', 1)
      for (const x of [s(.45), rearX + s(1.3)]) {
        const bottom = frameY + railHeight / 2, top = underfloorY(x) - s(.15)
        box([x, (bottom + top) / 2, z], [s(.7), top - bottom, s(.48)], 'paint', .9, 'chassis')
        box([x, top + s(.045), z], [s(.74), s(.09), s(.5)], 'rubber', .6, 'chassis')
      }
    }
    for (let i = 0; i < 6; i++) {
      const t = (i + .3) / 6, x = front + (tail - front) * t
      const w = frontFloorW + (floorW - frontFloorW) * t
      member([x, bedY(x) - s(.09), -w], [x, bedY(x) - s(.09), w], s(.24), s(.18), 'paint', .7)
    }
  })
  mechanism('engine-and-transmission', () => {
    // C32 V12 versus the longer C175-20 V20: visible envelope, not hidden internals.
    const engineFront = platformFront - s(.68), engineRear = frontX - (big ? 1.02 : .76)
    const engineY = frameY + s(.23), engineLength = engineFront - engineRear
    box([(engineFront + engineRear) / 2, engineY, 0], [engineLength, s(.92), s(1.38)], 'paint', .65, 'chassis')
    for (const side of [-1, 1]) {
      member([engineRear, engineY + s(.46), side * s(.6)], [engineFront, engineY + s(.46), side * s(.6)], s(.52), s(.45), 'paint', .7)
      cylinder([engineRear, engineY + s(.12), side * s(.94)], [engineFront, engineY + s(.12), side * s(.94)], s(.12), 'steel', .35)
      for (let i = 0; i < (big ? 5 : 3); i++) {
        box([engineRear + engineLength * (i + .5) / (big ? 5 : 3), engineY + s(.72), side * s(.6)], [engineLength / (big ? 5 : 3) * .9, s(.16), s(.48)], 'steel', .3, 'chassis')
      }
    }
    // Engine guard / radiator shroud and its lower structural cradle.
    box([(engineFront + engineRear) / 2, frameY - s(.6), 0], [engineLength + s(.3), s(.16), s(1.9)], 'steel', .6, 'chassis')
    box([platformFront - s(.3), (platformY + (big ? 1.12 : .93)) / 2, 0], [s(.4), platformY - (big ? 1.12 : .93), s(big ? 3.8 : 3.3)], 'grille', .25, 'chassis')
    const converterX = engineRear - s(.18), transmissionRear = big ? -.75 : -.4
    cylinder([converterX, engineY, 0], [engineRear + s(.1), engineY, 0], s(.57), 'paint', .65)
    cylinder([transmissionRear, frameY - s(.17), 0], [converterX, engineY, 0], s(.36), 'paint', .7, s(.52))
    cylinder([transmissionRear - s(.15), frameY - s(.17), 0], [rearX + s(.5), radius, 0], s(.14), 'steel', 1)
    for (const x of [transmissionRear - s(.15), rearX + s(.5)]) {
      cylinder([x - s(.1), x > rearX + s(.6) ? frameY - s(.17) : radius, 0], [x + s(.1), x > rearX + s(.6) ? frameY - s(.17) : radius, 0], s(.25), 'steel', .8)
    }
  })
  mechanism('rear-axle-final-drives', () => {
    cylinder([rearX, radius, -dualCenter], [rearX, radius, dualCenter], s(.35), 'paint', .8)
    cylinder([rearX, radius, -s(.65)], [rearX, radius, s(.65)], s(.72), 'paint', 1)
    cylinder([rearX + s(.12), radius, 0], [rearX + s(.6), radius, 0], s(.45), 'steel', .8, s(.23))
    for (const side of [-1, 1]) {
      cylinder([rearX, radius, side * (dualCenter - s(.45))], [rearX, radius, side * (dualCenter + s(.5))], radius * .4, 'paint', .9)
    }
  })
  mechanism('suspension-and-steering', () => {
    for (const side of [-1, 1]) {
      // Independent front oil/nitrogen struts also carry steering knuckles.
      const lower: V3 = [frontX, radius, side * (frontTrack - tireWidth * .63)]
      const upper: V3 = [frontX - s(.16), platformY - s(.25), side * (frontTrack - tireWidth * .87)]
      cylinder(lower, mix(lower, upper, .48), s(.21), 'steel', 1)
      cylinder(mix(lower, upper, .3), upper, s(.34), 'paint', 1)
      member([frontX, frameY, side * railZ], upper, s(.42), s(.48))
      cylinder(lower, [frontX, radius, side * frontTrack], s(.3), 'paint', .8)
      cylinder([frontX + s(.4), frameY - s(.3), side * railZ], [frontX + s(.35), radius, side * (frontTrack - tireWidth * .5)], s(.085), 'steel', .6)
      const rearLower: V3 = [rearX, radius + s(.2), side * s(1.18)]
      const rearUpper: V3 = [rearX - s(.24), pivotY - s(.18), side * railZ]
      cylinder(rearLower, mix(rearLower, rearUpper, .6), s(.22), 'steel', 1)
      cylinder(mix(rearLower, rearUpper, .4), rearUpper, s(.35), 'paint', 1)
      // 797 four-bar rear linkage; 777's triangulated rear locating frame.
      if (big) for (const y of [-.27, .33]) {
        cylinder([rearX + .1, radius + y, side * 1.05], [rearX + 2.3, frameY + y - .35, side * railZ], .16, 'paint', .65)
      } else member([rearX, radius, side * .95], [rearX + 1.85, frameY - .3, 0], .22, .25, 'paint', .7)
    }
  })
  mechanism('twin-body-hoists', () => {
    for (const side of [-1, 1]) {
      const z = side * (big ? 1.55 : .9935)
      const lower: V3 = [pivotX + (big ? 2.9 : 1.893), frameY - s(.2), z]
      const upper: V3 = [front - s(.35), underfloorY(front - s(.35)), z]
      member([lower[0], frameY, side * railZ], lower, s(.35), s(.35))
      cylinder(lower, mix(lower, upper, .72), s(.26), 'paint', 1.15)
      cylinder(mix(lower, upper, .57), mix(lower, upper, .89), s(.2), 'steel', 1)
      cylinder(mix(lower, upper, .8), upper, s(.14), 'steel', 1)
      for (const p of [lower, upper]) cylinder([p[0], p[1], z - s(.32)], [p[0], p[1], z + s(.32)], s(.15), 'steel', .9)
      member(upper, [upper[0], bedY(upper[0]) - s(.08), z], s(.42), s(.4))
    }
  })
  mechanism('cab-deck-supports', () => {
    for (const side of [-1, 1]) for (const x of [platformRear + s(.1), platformFront - s(.45)]) {
      const base: V3 = [x, frameY, side * railZ], top: V3 = [x, platformY - s(.26), side * railZ]
      member(base, top, s(.28), s(.36))
      member(top, [x, top[1], side * (platformW - s(.12))], s(.25), s(.35))
      member(base, [x, top[1], side * (platformW - s(.4))], s(.2), s(.25), 'paint', .7)
    }
  })
  // Saddled side fuel/hydraulic tanks and curved front fenders.
  for(const side of [-1,1]) {
    box([s(0.12),s(1.88),side*s(2.4)],[s(1.95),s(1.84),s(0.92)],'paint',0.42)
    for (const x of [s(-.6), s(.8)]) member([x, frameY, side * railZ], [x, s(1.03), side * s(2.4)], s(.17), s(.2), 'steel', .45)
    const fenderZ=side*frontTrack
    for(let i=0;i<16;i++) {
      const a=0.07+(i/16)*Math.PI*0.94,b=0.07+((i+1)/16)*Math.PI*0.94
      const p=(angle:number,z:number):V3=>[frontX+Math.cos(angle)*radius*1.11,radius+Math.sin(angle)*radius*1.11,z]
      quad(p(a,fenderZ-tireWidth*0.67),p(a,fenderZ+tireWidth*0.67),p(b,fenderZ+tireWidth*0.67),p(b,fenderZ-tireWidth*0.67),'paint',0.7)
      edge(p(a,fenderZ+side*tireWidth*0.67),p(b,fenderZ+side*tireWidth*0.67),0.7)
    }
  }

  box([(platformFront+platformRear)*0.5,platformY-s(0.12),0],[platformFront-platformRear,s(0.25),platformW*2],'paint',0.75)
  // Recessed front grille with explicit slats, rather than a cloud in an engine compartment.
  const grilleX=platformFront-s(0.04)
  const grilleW=big?2.0:1.16
  const grilleBottom=big?1.12:0.93
  quad([grilleX,grilleBottom,-grilleW],[grilleX,grilleBottom,grilleW],[grilleX,platformY-s(0.14),grilleW],[grilleX,platformY-s(0.14),-grilleW],'grille',0.12)
  for(let i=0;i<8;i++) {
    const y=grilleBottom+(platformY-grilleBottom)*(i+0.4)/8
    box([grilleX+s(0.025),y,0],[s(0.065),s(0.14),grilleW*1.96],'steel',0)
    edge([grilleX+s(0.06),y,-grilleW],[grilleX+s(0.06),y,grilleW],0.85)
  }
  for(const side of [-1,1]) {
    box([grilleX-s(0.11),platformY-s(0.62),side*(grilleW+s(0.68))],[s(0.35),s(0.95),s(1.2)],'paint',1.7)
    box([grilleX+s(0.08),platformY-s(0.45),side*(grilleW+s(0.7))],[s(0.05),s(0.23),s(0.68)],'light',1.8)
  }
  beam([grilleX,grilleBottom,-grilleW-s(0.15)],[grilleX,grilleBottom,grilleW+s(0.15)],s(0.13),'paint')
  for(const side of [-1,1]) beam([grilleX,grilleBottom,side*grilleW],[grilleX,platformY,side*grilleW],s(0.08),'paint')

  // Left-offset cab with sloping front and rear pillars. Glazing uses ZERO morph dots.
  const cabFront=big?5.65:3.97, cabRear=big?3.16:2.31
  const cabBottom=platformY+s(0.035), cabTop=big?6.526:4.73
  const cabZ0=big?-3.9:-2.48, cabZ1=big?-1.61:-0.99
  const cabProfile: [number,number][]=[[cabRear,cabBottom],[cabFront,cabBottom],[cabFront-s(0.13),cabBottom+s(0.85)],[cabFront-s(0.58),cabTop-s(0.15)],[cabRear+s(0.28),cabTop],[cabRear-s(0.14),cabBottom+s(0.62)]]
  const windowBottom=cabBottom+(cabTop-cabBottom)*0.38
  const windowTop=cabTop-s(0.2)
  const windowRear=cabRear+s(0.2), windowFront=cabFront-s(0.22)
  for(const z of [cabZ0,cabZ1]) {
    const exterior:V3[]=cabProfile.map(([x,y])=>[x,y,z])
    // Opaque lower door, followed by four narrow pillars around the side window.
    const door:V3[]=[[cabRear,cabBottom,z],[cabFront,cabBottom,z],[windowFront,windowBottom,z],[windowRear,windowBottom,z]]
    poly(z===cabZ0?[...door].reverse():door,'grille',1.7,'cab',true)
    const glass:V3[]=[[windowRear,windowBottom,z],[windowFront,windowBottom,z],[cabFront-s(0.62),windowTop,z],[cabRear+s(0.35),windowTop,z]]
    poly(glass,'glass',0,'cab')
    const sideNormal:V3=[0,0,z===cabZ0?-1:1]
    for(let i=0;i<4;i++) beam(glass[i],glass[(i+1)%4],s(0.055),'steel',true,sideNormal)
    beam([cabFront-s(1.22),windowBottom,z],[cabFront-s(1.35),windowTop,z],s(0.045),'steel',true,sideNormal)
    for(let i=0;i<exterior.length;i++) beam(exterior[i],exterior[(i+1)%exterior.length],s(0.07),'grille',true,sideNormal)
    beam([cabRear+s(0.15),cabBottom+s(0.45),z],[cabRear+s(0.65),cabBottom+s(0.45),z],s(0.04),'steel')
  }
  // Roof and back panel; front is divided at the sill so windshield stays visibly open.
  quad([cabRear+s(0.28),cabTop,cabZ1],[cabFront-s(0.58),cabTop-s(0.15),cabZ1],[cabFront-s(0.58),cabTop-s(0.15),cabZ0],[cabRear+s(0.28),cabTop,cabZ0],'grille',2,'cab')
  quad([cabRear,cabBottom,cabZ0],[cabRear,cabBottom,cabZ1],[cabRear+s(0.28),cabTop,cabZ1],[cabRear+s(0.28),cabTop,cabZ0],'grille',0.3,'cab')
  const windshield:V3[]=[[windowFront,windowBottom,cabZ0],[windowFront,windowBottom,cabZ1],[cabFront-s(0.62),windowTop,cabZ1],[cabFront-s(0.62),windowTop,cabZ0]]
  quad([cabFront,cabBottom,cabZ1],[cabFront,cabBottom,cabZ0],windshield[0],windshield[1],'grille',1.8,'cab')
  poly([...windshield].reverse(),'glass',0,'cab',true)
  beam(mix(windshield[0],windshield[1],0.5),mix(windshield[3],windshield[2],0.5),s(0.045),'steel',true,[1,0,0])
  for(const z of [cabZ0,cabZ1]) {
    beam([cabFront-s(0.5),cabTop-s(0.3),z],[cabFront+s(0.14),cabTop-s(0.25),z-s(0.45)],s(0.035))
    box([cabFront+s(0.15),cabTop-s(0.42),z-s(0.45)],[s(0.15),s(0.43),s(0.23)],'grille',0.5,'cab')
  }

  // Upper deck safety rails, air intakes and the characteristic front access stair.
  const railY=platformY+s(1.02)
  for(const side of [-1,1]) {
    const z=side*platformW
    beam([platformRear,railY,z],[platformFront,railY,z])
    beam([platformRear,platformY+s(0.53),z],[platformFront,platformY+s(0.53),z],s(0.03))
    for(let i=0;i<5;i++) beam([platformRear+(platformFront-platformRear)*i/4,platformY,z],[platformRear+(platformFront-platformRear)*i/4,railY,z])
  }
  beam([platformFront,railY,-platformW],[platformFront,railY,platformW])
  for(let i=0;i<7;i++) beam([platformFront,platformY,-platformW+i*platformW/3],[platformFront,railY,-platformW+i*platformW/3])
  for(const z of [s(0.7),s(1.8)]) {
    box([s(3.75),platformY+s(0.65),z],[s(0.65),s(1.25),s(0.65)],'grille',0.65)
    beam([s(3.75),platformY+s(1.27),z],[s(3.75),platformY+s(1.65),z],s(0.14),'steel')
  }
  // 797's diagonal stair crosses the radiator face. 777 uses a compact left ladder.
  const stairBottom:V3=big?[platformFront+s(0.03),grilleBottom+s(0.12),s(3.25)]:[platformFront+s(0.04),s(0.65),s(-2.45)]
  const stairTop:V3=big?[platformFront+s(0.03),platformY,s(-0.75)]:[platformFront+s(0.04),platformY,s(-2.45)]
  const stairWidth=s(big?0.76:0.7)
  const steps=big?13:9
  for(let i=0;i<steps;i++) {
    const p=mix(stairBottom,stairTop,i/(steps-1))
    box([p[0],p[1],p[2]],[s(0.3),s(0.06),stairWidth],'steel',0)
    edge([p[0]+s(0.15),p[1],p[2]-stairWidth/2],[p[0]+s(0.15),p[1],p[2]+stairWidth/2],1.5)
  }
  for(const side of [-1,1]) {
    const a:V3=[stairBottom[0],stairBottom[1],stairBottom[2]+side*stairWidth/2]
    const b:V3=[stairTop[0],stairTop[1],stairTop[2]+side*stairWidth/2]
    beam(a,b,s(0.055),'paint')
    const ar:V3=[a[0]+s(0.1),a[1]+s(0.75),a[2]],br:V3=[b[0]+s(0.1),b[1]+s(0.75),b[2]]
    beam(ar,br,s(0.04))
    for(let i=0;i<4;i++) beam(mix(a,b,i/3),mix(ar,br,i/3),s(0.035))
  }
  // Keep the running gear readable without taking the majority of dots away
  // from the dump body/cab. About 14% of the full dot budget lands here.
  for (const face of faces) if (face.region === 'chassis') face.weight *= .38
  // Normalize every definition to the same longest-axis convention used by morph targets.
  const minimum:V3=[Infinity,Infinity,Infinity],maximum:V3=[-Infinity,-Infinity,-Infinity]
  for(const f of faces) for(const p of [f.a,f.b,f.c]) for(let axis=0;axis<3;axis++) { minimum[axis]=Math.min(minimum[axis],p[axis]);maximum[axis]=Math.max(maximum[axis],p[axis]) }
  const center=minimum.map((value,axis)=>(value+maximum[axis])*0.5) as V3
  const extent=Math.max(...maximum.map((value,axis)=>value-minimum[axis]))
  const normalize=(p:V3):V3=>p.map((value,axis)=>(value-center[axis])/extent) as V3
  return {faces:faces.map(f=>({...f,a:normalize(f.a),b:normalize(f.b),c:normalize(f.c)})),edges:edges.map(e=>({...e,a:normalize(e.a),b:normalize(e.b)})),dimensions:maximum.map((value,axis)=>value-minimum[axis]) as V3,wheelCenters:wheelCenters.map(normalize)}
}

type Definition = ReturnType<typeof buildTruckDefinition>
const definitions: Partial<Record<TruckKind,Definition>> = {}
const definitionFor=(kind:TruckKind)=>definitions[kind]??(definitions[kind]=buildTruckDefinition(kind))

/** Six draw calls, no textures; GLB, facility and dot targets share the running gear. */
export function createTruckModel(kind: TruckKind): THREE.Group {
  const data=definitionFor(kind)
  const group=new THREE.Group()
  group.name=TRUCK_MODEL_INFO[kind].name
  group.userData={kind,source:'Authored from Caterpillar dimensional references',dimensionsMetres:data.dimensions}
  const palette:Record<MaterialKey,number>={paint:0xe9aa13,rubber:0x23272a,steel:0x56616b,glass:0x365f72,grille:0x131d25,light:0xf0ecd8}
  for(const materialKey of Object.keys(palette) as MaterialKey[]) {
    const selected=data.faces.filter(f=>f.material===materialKey)
    if(!selected.length)continue
    const positions=new Float32Array(selected.length*9)
    selected.forEach((face,index)=>positions.set([...face.a,...face.b,...face.c],index*9))
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
    geometry.computeVertexNormals()
    const material=new THREE.MeshStandardMaterial({color:palette[materialKey],roughness:materialKey==='glass'?0.22:0.74,metalness:materialKey==='rubber'?0:0.17,side:THREE.DoubleSide})
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name=materialKey
    mesh.castShadow=true;mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}

const surfaceCache:Partial<Record<TruckKind,{count:number;data:{positions:Float32Array;normals:Float32Array}}>>={}

/** Deterministic prefix sampling; cached arrays are immutable to callers. */
export function sampleTruckSurface(kind: TruckKind, count: number): { positions: Float32Array; normals: Float32Array } {
  count=Math.max(0,Math.floor(count))
  const cached=surfaceCache[kind]
  if(cached?.count===count)return cached.data
  const data=definitionFor(kind)
  const weightedFaces=data.faces.filter(face=>face.weight>0)
  const faceCDF:number[]=[],edgeCDF:number[]=[]
  let faceSum=0,edgeSum=0
  for(const face of weightedFaces) {
    const ab=face.b.map((v,i)=>v-face.a[i]),ac=face.c.map((v,i)=>v-face.a[i])
    const area=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])*0.5
    faceSum+=area*face.weight;faceCDF.push(faceSum)
  }
  for(const edge of data.edges) {edgeSum+=Math.hypot(...edge.a.map((v,i)=>v-edge.b[i]))*edge.weight;edgeCDF.push(edgeSum)}
  const locate=(cdf:number[],value:number)=>{let lo=0,hi=cdf.length-1;while(lo<hi){const mid=(lo+hi)>>>1;if(cdf[mid]<value)lo=mid+1;else hi=mid}return lo}
  const radical=(index:number,base:number)=>{let result=0,factor=1/base;while(index>0){result+=(index%base)*factor;index=Math.floor(index/base);factor/=base}return result}
  const result=new Float32Array(Math.max(0,Math.floor(count))*3)
  const normals=new Float32Array(result.length)
  const faceNormals=weightedFaces.map(face=>{
    const ab=new THREE.Vector3(...face.b).sub(new THREE.Vector3(...face.a))
    const ac=new THREE.Vector3(...face.c).sub(new THREE.Vector3(...face.a))
    const normal=ab.cross(ac).normalize()
    // Polygons are two-sided in the solid model. Orient cab/deck normals toward
    // the relevant exterior plane so dot backface rejection does not invert them.
    if(face.region==='platform') {
      const center=face.a.map((value,axis)=>(value+face.b[axis]+face.c[axis])/3)
      if(Math.abs(normal.z)>0.7&&normal.z*center[2]<0)normal.negate()
      if(Math.abs(normal.x)>0.7&&center[0]>0.2&&normal.x<0)normal.negate()
      if(Math.abs(normal.y)>0.7&&normal.y<0)normal.negate()
    }
    if(face.twoSided)normal.multiplyScalar(2)
    return normal
  })
  for(let i=0;i<result.length/3;i++) {
    // 20% on real seams, rails and rims; the rest on weighted exterior panels.
    if(i%5===0) {
      const n=Math.floor(i/5)+1
      const e=data.edges[locate(edgeCDF,((n*0.6180339887498949)%1)*edgeSum)]
      const t=radical(n,2)
      for(let axis=0;axis<3;axis++)result[i*3+axis]=e.a[axis]+(e.b[axis]-e.a[axis])*t
      normals.set(e.normal,i*3)
    } else {
      const n=i-Math.floor(i/5)
      const faceIndex=locate(faceCDF,((n*0.7548776662466927)%1)*faceSum)
      const f=weightedFaces[faceIndex]
      const root=Math.sqrt(radical(n,2)),v=radical(n,3)
      for(let axis=0;axis<3;axis++)result[i*3+axis]=(1-root)*f.a[axis]+root*(1-v)*f.b[axis]+root*v*f.c[axis]
      normals.set(faceNormals[faceIndex].toArray(),i*3)
    }
  }
  const surface={positions:result,normals}
  surfaceCache[kind]={count,data:surface}
  return surface
}

export function sampleTruckPoints(kind:TruckKind,count:number):Float32Array {
  return sampleTruckSurface(kind,count).positions
}

export function getTruckModelStats(kind:TruckKind) {
  const data=definitionFor(kind)
  const weightedArea = (faces: Face[]) => faces.reduce((sum, f) => sum + new THREE.Vector3(...f.b).sub(new THREE.Vector3(...f.a)).cross(new THREE.Vector3(...f.c).sub(new THREE.Vector3(...f.a))).length() * .5 * f.weight, 0)
  return {triangles:data.faces.length,drawCalls:new Set(data.faces.map(f=>f.material)).size,dimensionsMetres:data.dimensions,wheelCount:data.wheelCenters.length,sampledGlassFaces:data.faces.filter(f=>f.material==='glass'&&f.weight>0).length,weightedRegions:Object.fromEntries(['body','wheels','cab','platform','chassis'].map(region=>[region,data.faces.filter(f=>f.region===region&&f.weight>0).length])),
    chassisSurfaceShare: weightedArea(data.faces.filter(f => f.region === 'chassis')) / weightedArea(data.faces),
    components: Object.fromEntries([...new Set(data.faces.map(f => f.component).filter(Boolean))].map(name => [name, data.faces.filter(f => f.component === name && f.weight > 0).length])),
  }
}
