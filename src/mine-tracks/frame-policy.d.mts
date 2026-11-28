export const MAX_PIXELS:number
export function frameBounds(span:number):{left:number;right:number;top:number;bottom:number}
export function coverFrame(width:number,height:number,placement:{width:number;x:number;y:number}):{fullWidth:number;fullHeight:number;offsetX:number;offsetY:number;width:number;height:number}
export function drawingBuffer(width:number,height:number,dpr:number,maxWidth?:number,maxHeight?:number):{width:number;height:number;ratio:number;pixelWidth:number;pixelHeight:number}
export function watchPixelRatio(view:Window, callback:()=>void):()=>void
