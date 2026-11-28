import { paintedRanges } from './paletteLinework'
import { productionPartColour } from './productionMaterials'
import { Color } from 'three'
import { instanceArtefactSettings } from './artefactSettings'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import { correctDevelopmentExcavatorMesh } from './developmentExcavatorMotion'
import { developmentOccurrence } from './developmentLayout'
import { developmentVehicleSource, emitDevelopmentVehicle, settleDevelopmentVehicle, type DevelopmentVehicleKind } from './developmentVehicles'
import { Linework, type V3 } from './linework'
import { productionPoint, productionWorld } from './productionCoordinates'
import { productionNativePlacements } from './productionPlacements'
import { emitProductionTransfers } from './productionTransfers'
import meshSource from './productionIndustryMesh.json'
import { addTankShellSeams } from './tankShellSeams'

type Ground = (x:number, z:number)=>number
type PlantPart = [assembly:string, owner:string, polygons:number[][], edges:number[]]
type Installation = { id:string; master:string; origin:V3; vertices:number[]; parts:PlantPart[] }
type IndustryDrawing = { palette:string[]; assets:Installation[] }
const drawing = meshSource as unknown as IndustryDrawing

/** Drawing vertices remain indexed until scene creation. All static faces and
 * edges share the existing depth-tested batches; each physical part owns a
 * contiguous range. Use the full source before projection/visibility clipping. */
function emitDrawing(work: Linework, ground:Ground, pumpInstalled:boolean) {
  const palette = drawing.palette.map(color=>new Color(color))
  for (const asset of drawing.assets) {
    if (!pumpInstalled && asset.id === 'production-shore-pump-spools') continue
    const points:V3[]=[]
    for(let i=0;i<asset.vertices.length;i+=3){
      points.push(productionWorld(asset.origin[0]+asset.vertices[i]/10000,
        asset.origin[1]+asset.vertices[i+1]/10000, asset.origin[2]+asset.vertices[i+2]/10000))
    }
    for(const [assembly, owner, polygons, edges] of asset.parts){
      const layer=work.layers.structure
      const faceStart=layer.faces.length/3, lineStart=layer.lines.length/3
      // Keep the headstock, shoe and pipe on their surveyed axes. Extend the
      // concrete underside into the lowest finished bearing corner so small
      // changes in natural relief never suspend a footing. The beach sleeper
      // is embedded through the veneer into the excavated basin substrate.
      let vertex=(i:number)=>points[i]
      if(asset.id==='production-water-gantry' && /Concrete (base|pedestal|seat)/.test(owner)){
        const corners=[...new Set(polygons.flatMap(p=>p.slice(1)))].map(i=>points[i])
        const bottom=Math.min(...corners.map(p=>p[1]))
        const bearing=Math.min(bottom,...corners.filter(p=>p[1]===bottom).map(([x,,z])=>ground(x,z)))
        vertex=i=>points[i][1]===bottom ? [points[i][0],bearing,points[i][2]] : points[i]
      }
      for(const [tone,...indices] of polygons){
        const start=layer.faceColors.length
        work.face(indices.reverse().map(vertex))
        const color=palette[tone]
        for(let i=start;i<layer.faceColors.length;i+=3)color.toArray(layer.faceColors,i)
      }
      for(let i=0;i<edges.length;i+=2)work.line(vertex(edges[i]),vertex(edges[i+1]),'structure',false)
      if (owner === 'Tank shell and rim bearing' || owner === 'Feedwell / Open cylindrical skirt') {
        // The authored tube repeats rim, underside, outer wall and liner per facet.
        const outer = polygons.filter((_, i) => i % 4 === 2)
        addTankShellSeams(work, outer.map(face => vertex(face[1])), outer.map(face => vertex(face[4])), .46)
      }
      const partId=assembly+'/'+owner
      const range={sourceInstanceId:asset.id, masterId:asset.master,partId,sourcePath:asset.id+'/'+partId}
      if(layer.faces.length/3>faceStart)(paintedRanges(work,'structure').faces??=[]).push({...range,hiFiRole:productionPartColour(asset.id,owner),start:faceStart,count:layer.faces.length/3-faceStart})
      if(layer.lines.length/3>lineStart)(work.ranges.structure.lines??=[]).push({...range,start:lineStart,count:layer.lines.length/3-lineStart})
    }
  }
}

/** Registered occurrence position is its native Figma bounding box. Convert
 * the model's authored bearing anchor at the known floor elevation, then seat
 * its tyre or crawler footprint on the same finished triangles as the road. */
function vehicleFromDrawing(work:Linework, ground:Ground, kind:DevelopmentVehicleKind,
  x:number,y:number,elevation:number,correctExcavator=false){
  const [ox,oy]=developmentVehicleSource[kind].groundAnchor
  const origin=productionPoint(x+ox,y+oy,elevation)
  const mount=settleDevelopmentVehicle(kind,ground,{origin,yaw:0})
  return emitDevelopmentVehicle(work,kind,developmentOccurrence(kind).id,mount,undefined,
    correctExcavator ? correctDevelopmentExcavatorMesh : undefined)
}

export function emitProductionIndustrial(work:Linework,ground:Ground,anchors:Map<string,V3>,settings?:Pick<MineSiteConfig,'objects'|'artefacts'>){
  const installed=(master:string)=>{
    const placement=productionNativePlacements.find(item=>item.master===master)!
    const object=settings?.objects[placement.id]
    return object?.visible!==false && instanceArtefactSettings(settings?.artefacts[master],object).heading===0
  }
  const pumpInstalled=installed('reclaim-pump-skid')
  emitDrawing(work,ground,pumpInstalled)
  emitProductionTransfers(work,ground,installed('production-grinding-mill'))
  const excavator=vehicleFromDrawing(work,ground,'excavator-tracked',6330.68740234,1484.40533594,-5.875,true)
  const oreTruck=vehicleFromDrawing(work,ground,'mine-haul-truck',6954.603,1950.366,1)
  vehicleFromDrawing(work,ground,'wheel-loader-compact',7414.222,1849.986,1)
  // The approved posed truck is pitched 10% in the master, along decreasing V.
  // Its native occurrence remains full size, stationary on station 39.
  const ramp='mine-haul-truck-descending'
  const origin=productionWorld(3,-29.5,-2.625)
  emitDevelopmentVehicle(work,ramp,developmentOccurrence(ramp).id,settleDevelopmentVehicle(ramp,ground,{origin,yaw:0}))
  anchors.set('9204:8709',excavator.anchors.body!)
  anchors.set('9204:8750',oreTruck.anchors.cab!)
  anchors.set('9204:8777',productionWorld(45.5,-9.25,5))
}
