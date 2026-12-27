/*
 * Peças que as ilustrações das conquistas dividem: a paleta, o tema de cada
 * selo e formas pequenas que se repetem.
 */

// Paleta Dia
export const P = '#EEE9DF' // Palladian
export const P2 = '#F7F4EE' // derivada, creme claro
export const O = '#C9C1B1' // Oatmeal
export const B = '#2C3B4D' // Blue Fantastic
export const B2 = '#3E5268' // derivada, azul médio
export const A = '#1B2632' // Abyssal
export const F = '#FFB162' // Burning Flame
export const F2 = '#FFD3A3' // derivada, laranja claro
export const T = '#A35139' // Truffle
export const T2 = '#D4806A' // derivada, Truffle clara
export const S = '#9FB2C8' // derivada, azul acinzentado
export const S2 = '#C5D0DC' // derivada, azul claro
export const C = '#F2C9B8' // derivada, pêssego

export interface Theme {
  bg: string
  rim: string
  ribbon?: string
  /** Cor dos raios por cima do fundo. */
  ray?: string
}

/** Brilho de quatro pontas. */
export function Sparkle({ x, y, r, fill = '#fff', opacity = 1 }: { x: number; y: number; r: number; fill?: string; opacity?: number }) {
  const q = r * 0.28
  return (
    <path
      d={`M${x} ${y - r} Q${x + q} ${y - q} ${x + r} ${y} Q${x + q} ${y + q} ${x} ${y + r} Q${x - q} ${y + q} ${x - r} ${y} Q${x - q} ${y - q} ${x} ${y - r}Z`}
      fill={fill}
      opacity={opacity}
    />
  )
}

/** Lua crescente: círculo menos outro círculo deslocado. */
export function crescent(cx: number, cy: number, r: number, dx: number, dy: number, r2: number) {
  const x2 = cx + dx
  const y2 = cy + dy
  const d = Math.hypot(dx, dy)
  const a = (r * r - r2 * r2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, r * r - a * a))
  const mx = cx + (a * dx) / d
  const my = cy + (a * dy) / d
  const p1 = [mx + (h * dy) / d, my - (h * dx) / d]
  const p2 = [mx - (h * dy) / d, my + (h * dx) / d]
  void x2
  void y2
  const f = (n: number) => n.toFixed(2)
  return `M${f(p1[0])} ${f(p1[1])} A${r} ${r} 0 1 0 ${f(p2[0])} ${f(p2[1])} A${r2} ${r2} 0 0 1 ${f(p1[0])} ${f(p1[1])}Z`
}
