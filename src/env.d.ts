/// <reference types="astro/client" />
/// <reference types="vite/client" />

declare module '*.glsl?raw' {
  const src: string;
  export default src;
}

declare module '*.svg?raw' {
  const src: string;
  export default src;
}
