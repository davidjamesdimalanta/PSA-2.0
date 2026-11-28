/** Sample the latest page position immediately before the renderer draws.
 * Scroll/layout events only invalidate; they never queue a second frame loop. */
export function createRenderFrameSync(readPosition, update) {
 let dirty=true, previous
 return {
  invalidate(){dirty=true},
  reset(){dirty=true;previous=undefined},
  frame(){
   const position=readPosition()
   if(!dirty&&position===previous)return
   dirty=false;previous=position
   update()
  },
 }
}
