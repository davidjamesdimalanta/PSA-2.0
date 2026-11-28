export function createOpeningProgress(lastStep:number,stepDistance:number,finalStepDistance?:number):{
 distance:(raw:number,runway:number)=>number|null;
 adopt:(raw:number,runway:number,index:number)=>number;
 preserve:(previousRaw:number,previousRunway:number,nextRaw:number,nextRunway:number)=>boolean;
 targetRaw:(at:number,runway:number)=>number;
 remainingTravel:(runway:number)=>number;
 reset:()=>void;
 anchor:()=>{raw:number;distance:number};
 travel:number;
}

export function openingViewportOffset(documentTop:number,stickyTop:number,viewportHeight:number):number

export function openingPinOffset(rawDistance:number):number
