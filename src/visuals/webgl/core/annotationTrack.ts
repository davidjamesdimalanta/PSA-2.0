import type {AnnotationBox} from '../mine-site/annotationLayout'
/** Find the question grid for the stage, including older sibling layouts. */
export function findAnnotationTrack(layer:HTMLElement){
 const preview=layer.closest('.exploration-preview')
 const region=layer.closest('.exploration-media')??preview?.querySelector('.exploration-media')??null
 const grid=region?.querySelector('.scrolling-track-grid')??null
 const card=grid?.querySelector('.scrolling-track-card-group')??null
 return {region,grid,card}
}
/** Convert an external card's rendered rectangle to annotation-layer coordinates. */
export function annotationCardBox(card:Element|null,rect:{left:number;top:number;width:number;height:number},width:number,height:number):AnnotationBox|null{
 if(!card||!width||!height||!rect.width||!rect.height)return null
 const r=card.getBoundingClientRect()
 return {x:(r.left-rect.left)*width/rect.width,y:(r.top-rect.top)*height/rect.height,width:r.width*width/rect.width,height:r.height*height/rect.height}
}
