/// <reference types="vite/client" />

declare module '*.glb?inline' {
  const src: string;
  export default src;
}
