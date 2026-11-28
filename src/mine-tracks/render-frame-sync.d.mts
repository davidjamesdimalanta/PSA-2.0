export function createRenderFrameSync(readPosition:()=>number, update:()=>void): {invalidate:()=>void;reset:()=>void;frame:()=>void}
