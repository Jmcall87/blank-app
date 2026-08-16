/// <reference types="vite/client" />

declare module '*.svg' {
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement> & { title?: string }>
  const src: string
  export default src
}

declare module 'simplex-noise' {
  export function createNoise3D(): (x: number, y: number, z: number) => number
}
