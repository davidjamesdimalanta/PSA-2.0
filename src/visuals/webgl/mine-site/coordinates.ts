import type { V3 } from './linework'
export const sourceScale=30.1521
export function sourceToWorld(x:number,y:number,height=0):V3 {
  const sx=(x-4800)/sourceScale,sy=(y-2050)/sourceScale+height
  return [sx/Math.sqrt(3)+sy,height,sy-sx/Math.sqrt(3)]
}
