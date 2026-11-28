export type AnnotationBox={x:number;y:number;width:number;height:number}
export type AnnotationPlacement={x:number;y:number;tipX:number;tipY:number;offscreen:boolean}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
const overlap=(a:AnnotationBox,b:AnnotationBox)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y))
/** Position the label inside the viewport, reserving space for content and other labels. */
export function placeAnnotation(point:{x:number;y:number;z:number},size:{width:number;height:number},viewport:{width:number;height:number},occupied:AnnotationBox[],preferred?:'left'|'right'):AnnotationPlacement {
  const margin=8,w=Math.min(size.width,Math.max(0,viewport.width-2*margin)),h=Math.min(size.height,Math.max(0,viewport.height-2*margin))
  const px=(point.x+1)*viewport.width/2,py=(1-point.y)*viewport.height/2
  const tipX=clamp(px,margin,viewport.width-margin),tipY=clamp(py,margin,viewport.height-margin)
  const offscreen=Math.abs(point.x)>1||Math.abs(point.y)>1||point.z< -1||point.z>1
  const candidates=[[tipX-w/2,tipY-h-14],[tipX-w/2,tipY+14],[tipX+(preferred==='right'?82:18),tipY-h/2],[tipX-w-(preferred==='left'?135:18),tipY-h/2],[viewport.width-w-margin,margin],[margin,margin]]
  const compact = (viewport.width < 360 || viewport.width < 480 && viewport.height < 600) && w <= viewport.width / 2 - margin
  let best={x:margin,y:margin,score:Infinity,collision:Infinity}
  function scoreCandidate(rawX:number,rawY:number,belowTarget:boolean){
    const x=clamp(rawX,margin,Math.max(margin,viewport.width-w-margin)),y=clamp(rawY,margin,Math.max(margin,viewport.height-h-margin))
    const box={x,y,width:w,height:h},collision=occupied.reduce((sum,other)=>sum+overlap(box,other),0)
    const coversTarget=tipX>x&&tipX<x+w&&tipY>y&&tipY<y+h
    const coversSceneBelow=belowTarget&&tipY<h+margin?200:0
    const side=preferred==='left'?x+w<=tipX-60:preferred==='right'?x>=tipX+40:true
    const score=collision*1000+(side?0:300)+(coversTarget?100000:0)+coversSceneBelow+Math.hypot(x+w/2-tipX,y+h/2-tipY)
    if(score<best.score)best={x,y,score,collision}
  }
  function consider(x:number,y:number,belowTarget=false){
    if(compact){
      // A centered label can block both columns on a narrow phone.
      scoreCandidate(margin,y,belowTarget)
      scoreCandidate(viewport.width-w-margin,y,belowTarget)
    }else scoreCandidate(x,y,belowTarget)
  }
  candidates.forEach(([x,y],index)=>consider(x,y,index===1))
  if(viewport.width<=767&&best.collision>0){
    // Try the gaps beside and between existing overlays in a short stage.
    const gap=4
    for(const box of occupied){
      for(const x of [tipX-w/2,box.x,margin,viewport.width-w-margin]){
        consider(x,box.y-h-gap)
        consider(x,box.y+box.height+gap)
      }
      for(const y of [tipY-h/2,margin,viewport.height-h-margin]){
        consider(box.x-w-gap,y)
        consider(box.x+box.width+gap,y)
      }
    }
  }
  return {x:best.x,y:best.y,tipX,tipY,offscreen}
}
