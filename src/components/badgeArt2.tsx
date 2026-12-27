import type { ReactNode } from 'react'
import { A, B, B2, C, crescent, F, F2, O, P, P2, S, S2, Sparkle, T, T2, type Theme } from './badgeParts'

/*
 * Segunda leva de conquistas: 40 desenhos, no mesmo estilo dos 20 primeiros.
 * O miolo do selo vai mais ou menos de 26 a 94. Com fitinha, ela cobre de 88
 * para baixo, então a figura sobe um pouco (`Up`).
 */

export const THEMES_2: Record<string, Theme> = {
  // Primeiros passos
  surpresa: { bg: B2, rim: S2 },
  mangas: { bg: F, rim: F2, ray: '#fff' },
  'antes-tarde': { bg: T2, rim: C },

  // Sequência
  'cinco-estrelas': { bg: B, rim: S, ribbon: T },
  'no-automatico': { bg: S, rim: P2, ribbon: B, ray: '#fff' },
  'mare-boa': { bg: C, rim: P2, ribbon: B, ray: '#fff' },
  farol: { bg: A, rim: B2, ribbon: T },
  'volta-ao-sol': { bg: B2, rim: F, ribbon: T },

  // Constância
  girassol: { bg: S, rim: P2, ribbon: T, ray: '#fff' },
  bosque: { bg: O, rim: P2, ribbon: T, ray: '#fff' },
  colmeia: { bg: B, rim: F, ribbon: T },

  // Mãos à obra
  espanador: { bg: S, rim: S2, ribbon: B, ray: '#fff' },
  avental: { bg: B, rim: F2, ribbon: T },
  constelacao: { bg: A, rim: S, ribbon: T2 },
  taca: { bg: B2, rim: F, ribbon: T },

  // Ritmo da casa
  'ceu-estrelado': { bg: A, rim: S, ribbon: T },
  medalha: { bg: T, rim: F2, ribbon: A },
  rede: { bg: F2, rim: P2, ribbon: T, ray: '#fff' },
  malabarista: { bg: T2, rim: C, ribbon: B },
  cordilheira: { bg: S2, rim: P2, ribbon: T, ray: '#fff' },

  // Cantos da casa
  cozinha: { bg: T2, rim: C, ribbon: B },
  'melhor-amigo': { bg: S, rim: P2, ribbon: T, ray: '#fff' },
  patinho: { bg: B2, rim: S2, ribbon: T },
  varal: { bg: S2, rim: P2, ribbon: B, ray: '#fff' },
  'cama-de-hotel': { bg: B, rim: S, ribbon: T2 },
  quintal: { bg: C, rim: P2, ribbon: B, ray: '#fff' },
  espelho: { bg: T, rim: F2, ribbon: A },
  'volta-pela-casa': { bg: F, rim: F2, ribbon: B, ray: '#fff' },

  // A dois
  'toca-aqui': { bg: B, rim: S2 },
  'passo-junto': { bg: O, rim: P2, ribbon: T, ray: '#fff' },
  'lado-a-lado': { bg: T2, rim: C, ribbon: B },
  'boa-noite-a-dois': { bg: A, rim: B2, ribbon: T },
  bodas: { bg: T, rim: F2, ribbon: B },

  // Calendário
  natal: { bg: T, rim: F2 },
  virada: { bg: A, rim: F },
  segunda: { bg: S, rim: P2, ribbon: T, ray: '#fff' },
  domingo: { bg: S2, rim: P2, ribbon: T2, ray: '#fff' },
  'mes-dourado': { bg: B2, rim: F2, ribbon: T },
  'quatro-estacoes': { bg: S, rim: P2 },
  'calendario-cheio': { bg: B, rim: F, ribbon: T },
}

// ---------- Peças desta leva ----------

/** Sobe a figura para dar lugar à fitinha. */
const Up = ({ by = 6, children }: { by?: number; children: ReactNode }) => <g transform={`translate(0 ${-by})`}>{children}</g>

const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180
  return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)]
}

/** `n` ângulos igualmente espaçados numa volta. */
const around = (n: number, start = 0) => Array.from({ length: n }, (_, i) => start + (360 / n) * i)

/** Tracinhos em volta de um ponto (sol, fogos, brilho). */
function Spokes({ x, y, from, to, n, color, width = 3, start = 0 }: { x: number; y: number; from: number; to: number; n: number; color: string; width?: number; start?: number }) {
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      {around(n, start).map((deg) => {
        const [x1, y1] = polar(x, y, from, deg)
        const [x2, y2] = polar(x, y, to, deg)
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} />
      })}
    </g>
  )
}

/** Estrela de cinco pontas, com cantos macios. */
function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const points = around(10)
    .map((deg, i) => polar(x, y, i % 2 ? r * 0.5 : r, deg).join(','))
    .join(' ')
  return <polygon points={points} fill={fill} stroke={fill} strokeWidth={r * 0.22} strokeLinejoin="round" />
}

function Heart({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) {
  return <path d="M0 9 C-4 6 -10 2 -10 -3.5 C-10 -9 -3 -10.5 0 -5.5 C3 -10.5 10 -9 10 -3.5 C10 2 4 6 0 9Z" fill={fill} transform={`translate(${x} ${y}) scale(${s})`} />
}

/** Luva de limpeza em pé, com o punho dobrado. O centro da palma é 0,0. */
function Glove({ color, cuff, fold }: { color: string; cuff: string; fold: string }) {
  return (
    <g>
      <rect x={-22} y={-6} width={9.5} height={21} rx={4.7} fill={color} transform="rotate(-38 -13 12)" />
      <rect x={-13} y={-28} width={8.4} height={32} rx={4.2} fill={color} />
      <rect x={-4.3} y={-32} width={8.4} height={36} rx={4.2} fill={color} />
      <rect x={4.4} y={-28} width={8.4} height={32} rx={4.2} fill={color} />
      <rect x={-13} y={-8} width={25.8} height={28} rx={8} fill={color} />
      <path d="M-4.5 -8 V-2 M4.2 -8 V-2" stroke={fold} strokeWidth={1.6} strokeLinecap="round" />
      <rect x={-15} y={15} width={30} height={10} rx={4} fill={cuff} />
      <path d="M-9.5 -22 V-10" stroke="#fff" strokeOpacity={0.5} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  )
}

/** Passarinho de perfil, dormindo, virado para a direita. O centro do corpo é 0,0. */
function SleepyBird({ body, wing, beak }: { body: string; wing: string; beak: string }) {
  return (
    <g>
      <path d="M-11 2 L-22 6 L-12 10Z" fill={wing} />
      <ellipse cx={0} cy={3} rx={13} ry={11.5} fill={body} />
      <circle cx={6} cy={-7} r={8.5} fill={body} />
      <path d="M13.5 -8.5 L19 -5.5 L13.5 -3.5Z" fill={beak} />
      <path d="M5 -7 q3 2.6 6 0" stroke={A} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <path d="M-9 1 C-4 -3 4 -1 4 4 C1 10 -7 9 -9 1Z" fill={wing} />
    </g>
  )
}

/** Pinheiro de três andares, com a base do tronco em 0,0. */
function Pine({ x, y, s = 1, color, shade, trunk }: { x: number; y: number; s?: number; color: string; shade: string; trunk: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-3} y={-9} width={6} height={9} rx={1.5} fill={trunk} />
      <g strokeLinejoin="round" strokeWidth={3}>
        <path d="M0 -32 L17 -9 H-17Z" fill={shade} stroke={shade} />
        <path d="M0 -43 L14 -22 H-14Z" fill={color} stroke={color} />
        <path d="M0 -54 L10 -36 H-10Z" fill={shade} stroke={shade} />
      </g>
    </g>
  )
}

// ---------- Ilustrações ----------

export const ART_2: Record<string, () => ReactNode> = {
  // ----- Primeiros passos -----
  surpresa: () => (
    <g>
      <rect x={38} y={60} width={44} height={28} rx={4} fill={F} />
      <rect x={38} y={60} width={44} height={6} fill={T} opacity={0.35} />
      <rect x={55} y={60} width={10} height={28} fill={P2} />
      <g transform="rotate(-9 60 54)">
        <rect x={34} y={48} width={52} height={12} rx={4} fill={T2} />
        <rect x={55} y={48} width={10} height={12} fill={P2} />
        <path d="M60 48 C50 48 42 42 46 37 C51 32 58 40 60 48 C62 40 69 32 74 37 C78 42 70 48 60 48Z" fill={P2} />
        <circle cx={60} cy={47} r={3.6} fill={O} />
      </g>
      <Sparkle x={35} y={40} r={6} fill={F2} />
      <Sparkle x={87} y={42} r={7} fill={F} />
      <circle cx={78} cy={30} r={2.6} fill={T2} />
      <circle cx={57} cy={27} r={2.4} fill={S2} />
    </g>
  ),
  mangas: () => (
    <g>
      <g transform="translate(62 62) rotate(8)">
        <Glove color={B2} cuff={T} fold={B} />
      </g>
      <Sparkle x={36} y={48} r={6} fill={P2} />
      <Sparkle x={87} y={72} r={5} fill={P2} />
      <circle cx={35} cy={76} r={5} fill={P2} fillOpacity={0.35} stroke={P2} strokeWidth={2} />
      <circle cx={89} cy={50} r={3.6} fill={P2} fillOpacity={0.35} stroke={P2} strokeWidth={1.8} />
    </g>
  ),
  'antes-tarde': () => (
    <g>
      <path d="M46 81 L40 89 M74 81 L80 89" stroke={A} strokeWidth={5} strokeLinecap="round" />
      <path d="M33 47 A12 12 0 0 1 50 35Z M87 47 A12 12 0 0 0 70 35Z" fill={F} />
      <rect x={57.5} y={29} width={5} height={8} rx={2} fill={A} />
      <circle cx={60} cy={62} r={26} fill={B} />
      <circle cx={60} cy={62} r={20} fill={P2} />
      <path d="M50.5 62.5 L57.5 69.5 L70.5 55" fill="none" stroke={T} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M43 53 A19 19 0 0 1 53 43.6" stroke={O} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M27 58 q-3 5 0 10 M93 58 q3 5 0 10" stroke={P2} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  ),

  // ----- Sequência -----
  'cinco-estrelas': () => (
    <Up>
      <Star x={60} y={49} r={17} fill={F} />
      <path d="M53 44 L58 36" stroke="#fff" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
      <Star x={36} y={56} r={8.5} fill={F2} />
      <Star x={84} y={56} r={8.5} fill={F2} />
      <Star x={47} y={77} r={7} fill={T2} />
      <Star x={73} y={77} r={7} fill={T2} />
    </Up>
  ),
  'no-automatico': () => (
    <Up>
      <path d="M26 80 C36 90 48 84 46 75 C44 67 35 72 41 78 C46 83 54 78 57 71" fill="none" stroke={P2} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 6" />
      <path d="M92 32 L36 52 L54 61Z" fill={P2} />
      <path d="M92 32 L54 61 L57 76 L65 66Z" fill={O} />
      <path d="M92 32 L60 63.5 L78 74Z" fill={P} />
      <path d="M54 61 L57 76 L65 66 L60 63.5Z" fill={B2} />
    </Up>
  ),
  'mare-boa': () => (
    <Up>
      <circle cx={82} cy={45} r={7} fill={F} />
      <rect x={57} y={27} width={3.6} height={42} rx={1.8} fill={B} />
      <path d="M54 31 C42 41 36 52 35 63 H54Z" fill={T2} />
      <path d="M63 31 C75 40 82 51 83 63 H63Z" fill={P2} />
      <path d="M33 67 H87 L79 80 H42Z" fill={B} stroke={B} strokeWidth={2} strokeLinejoin="round" />
      <rect x={38} y={70} width={43} height={3} rx={1.5} fill={F} />
      <path d="M8 82 q7 -7 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 V118 H8Z" fill={S} />
      <path d="M12 91 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0 t14 0" fill="none" stroke={P2} strokeWidth={2.4} strokeOpacity={0.7} />
    </Up>
  ),
  farol: () => (
    <Up>
      <path d="M57 40 L8 24 V52Z" fill={F2} opacity={0.45} />
      <path d="M63 40 L112 24 V52Z" fill={F2} opacity={0.45} />
      <path d="M52 48 H68 L73 86 H47Z" fill={P2} />
      <path d="M50.8 57 H69.2 L70.5 67 H49.5Z M48.4 76 H71.6 L73 86 H47Z" fill={T} />
      <rect x={48} y={46} width={24} height={4.5} rx={2} fill={B2} />
      <rect x={53} y={33} width={14} height={13} fill={F} />
      <path d="M60 33 V46" stroke={A} strokeWidth={2} />
      <path d="M50 34 L60 25 L70 34Z" fill={T} stroke={T} strokeWidth={2} strokeLinejoin="round" />
      <path d="M26 90 C34 80 86 80 94 90 V100 H26Z" fill={B2} />
      <Sparkle x={36} y={66} r={4} fill={P} />
      <Sparkle x={86} y={68} r={5} fill={P} />
    </Up>
  ),
  'volta-ao-sol': () => (
    <Up>
      <ellipse cx={60} cy={57} rx={31} ry={24} fill="none" stroke={S2} strokeWidth={2.6} strokeDasharray="1 6.4" strokeLinecap="round" transform="rotate(-14 60 57)" />
      <Spokes x={60} y={57} from={18} to={23} n={12} color={F2} width={3.4} />
      <circle cx={60} cy={57} r={14} fill={F} />
      <path d="M51 54 A10 10 0 0 1 57 48" stroke="#fff" strokeOpacity={0.6} strokeWidth={3} fill="none" strokeLinecap="round" />
      <g transform="translate(-6 3)">
        <circle cx={92} cy={47} r={8.5} fill={S} />
      <path d="M86 43 q4 -4 8 -2 q1 4 -3 5 q-4 1 -5 -3Z M92 50 q5 -2 7 0 q-2 5 -6 5Z" fill={P2} />
      </g>
      <circle cx={32} cy={70} r={4} fill={T2} />
      <Sparkle x={76} y={30} r={4} fill={P} />
    </Up>
  ),

  // ----- Constância -----
  girassol: () => (
    <Up>
      <path d="M60 60 V94" stroke={B2} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M60 90 C48 91 39 86 34 76 C47 74 57 79 60 90Z" fill={B2} />
      <path d="M60 88 C72 89 81 84 86 74 C73 72 63 77 60 88Z" fill={B} />
      {around(12).map((d) => (
        <ellipse key={d} cx={60} cy={29} rx={4.6} ry={8.5} fill={d % 60 ? F2 : F} transform={`rotate(${d} 60 45)`} />
      ))}
      <circle cx={60} cy={45} r={11} fill={T} />
      {around(6).map((d) => {
        const [x, y] = polar(60, 45, 6.2, d)
        return <circle key={d} cx={x} cy={y} r={1.6} fill={F2} />
      })}
      <circle cx={60} cy={45} r={1.8} fill={F2} />
    </Up>
  ),
  bosque: () => (
    <Up>
      <circle cx={78} cy={36} r={9} fill={F} />
      <Pine x={39} y={87} s={0.82} color={S} shade={B2} trunk={T} />
      <Pine x={82} y={87} s={0.74} color={S} shade={B2} trunk={T} />
      <Pine x={60} y={91} s={1.08} color={B2} shade={B} trunk={T} />
      <path d="M10 88 C30 82 90 82 110 88 V116 H10Z" fill={T2} />
    </Up>
  ),
  colmeia: () => (
    <Up>
      <rect x={57} y={22} width={6} height={10} rx={3} fill={T} />
      <rect x={48} y={30} width={24} height={13} rx={6.5} fill={F2} />
      <rect x={41} y={41} width={38} height={14} rx={7} fill={F} />
      <rect x={37} y={53} width={46} height={14} rx={7} fill={F2} />
      <rect x={41} y={65} width={38} height={14} rx={7} fill={F} />
      <rect x={48} y={77} width={24} height={9} rx={4.5} fill={F2} />
      <circle cx={60} cy={66} r={6.5} fill={A} />
      <g transform="translate(88 42) rotate(-14)">
        <ellipse cx={-2} cy={-6} rx={4} ry={5.5} fill={P2} opacity={0.9} transform="rotate(-18 -2 -6)" />
        <ellipse cx={4} cy={-6} rx={4} ry={5.5} fill={S2} opacity={0.9} transform="rotate(18 4 -6)" />
        <ellipse cx={0} cy={0} rx={8} ry={5.4} fill={F} />
        <path d="M-2.4 -5 V5 M2.4 -5 V5" stroke={A} strokeWidth={2.4} />
        <circle cx={-6} cy={-1} r={1} fill={A} />
      </g>
      <path d="M25 48 q6 4 4 10 q-2 6 4 9" fill="none" stroke={P2} strokeWidth={2.4} strokeDasharray="1 5" strokeLinecap="round" />
    </Up>
  ),

  // ----- Mãos à obra -----
  espanador: () => (
    <Up>
      <g transform="rotate(38 60 58)">
        <rect x={56.5} y={60} width={7} height={32} rx={3.5} fill={T} />
        <rect x={54.5} y={60} width={11} height={7} rx={3} fill={F} />
        {(
          [
            [49, 52, 9, T2],
            [71, 52, 9, T2],
            [46, 39, 9, C],
            [74, 39, 9, C],
            [53, 28, 9, T2],
            [67, 28, 9, T2],
            [60, 42, 15, C],
            [60, 26, 7, C],
          ] as const
        ).map(([x, y, r, c]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={c} />
        ))}
        <path d="M60 56 V34 M54 52 L49 40 M66 52 L71 40" stroke={T} strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
      </g>
      <circle cx={34} cy={46} r={3} fill={P2} />
      <circle cx={40} cy={36} r={2.2} fill={P2} />
      <circle cx={80} cy={76} r={2.6} fill={P2} />
      <Sparkle x={87} y={64} r={5} fill={P2} />
    </Up>
  ),
  avental: () => (
    <Up>
      <path d="M50 38 C48 22 72 22 70 38" fill="none" stroke={T2} strokeWidth={3.6} />
      <path d="M41 58 L29 65 M79 58 L91 65" stroke={T2} strokeWidth={3.6} strokeLinecap="round" />
      <path d="M48 36 H72 L74 50 C76 55 80 56 81 60 L79 88 C70 93 50 93 41 88 L39 60 C40 56 44 55 46 50Z" fill={F} />
      <path d="M48 36 H72 L72.7 41 H47.3Z" fill={F2} />
      <path d="M49 65 H71 V73 A9 9 0 0 1 62 82 H58 A9 9 0 0 1 49 73Z" fill={F2} />
      <Heart x={60} y={73} s={0.55} fill={T} />
      <path d="M45 62 L46 82" stroke="#fff" strokeOpacity={0.5} strokeWidth={2.6} strokeLinecap="round" />
      <Sparkle x={86} y={42} r={5.5} fill={P} />
    </Up>
  ),
  constelacao: () => {
    const stars: [number, number, number][] = [
      [60, 28, 6.5],
      [34, 51, 5.5],
      [86, 51, 5.5],
      [41, 82, 5],
      [79, 82, 5],
      [54, 82, 3.6],
      [54, 64, 3.6],
      [67, 64, 3.6],
      [67, 82, 3.6],
    ]
    return (
      <g transform="translate(9 0) scale(0.85)">
        <path d="M34 51 L60 28 L86 51 L79 82 H67 V64 H54 V82 H41Z" fill={S} fillOpacity={0.14} stroke={S} strokeWidth={1.8} strokeLinejoin="round" />
        {stars.map(([x, y, r], i) => (
          <Sparkle key={i} x={x} y={y} r={r * 1.35} fill={i < 5 ? F : P} />
        ))}
        <circle cx={44} cy={33} r={1.4} fill={P} />
        <circle cx={78} cy={34} r={1.6} fill={P} />
        <circle cx={26} cy={68} r={1.6} fill={P} />
        <circle cx={94} cy={68} r={1.4} fill={P} />
        <circle cx={60} cy={50} r={1.4} fill={P} />
      </g>
    )
  },
  taca: () => (
    <Up>
      <path d="M42 38 H31 C31 53 37 59 46 60 M78 38 H89 C89 53 83 59 74 60" fill="none" stroke={F2} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M41 31 H79 C79 55 73 68 60 68 C47 68 41 55 41 31Z" fill={F} />
      <rect x={38} y={28} width={44} height={6.5} rx={3.2} fill={F2} />
      <rect x={56.5} y={66} width={7} height={11} fill={F2} />
      <rect x={46} y={76} width={28} height={10} rx={3} fill={T2} />
      <path d="M50 51 L60 42 L70 51 V59 H50Z" fill={P2} stroke={P2} strokeWidth={2} strokeLinejoin="round" />
      <rect x={57} y={52} width={6} height={8} rx={1} fill={T} />
      <path d="M46 40 C46 48 47 53 49 57" stroke="#fff" strokeOpacity={0.55} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      <Sparkle x={86} y={72} r={5.5} fill={P} />
      <Sparkle x={33} y={72} r={4} fill={P} />
    </Up>
  ),

  // ----- Ritmo da casa -----
  'ceu-estrelado': () => (
    <Up>
      <path d={crescent(80, 38, 11, 6, -4, 9)} fill={F2} />
      <Sparkle x={33} y={58} r={4.5} fill={P} />
      <Sparkle x={58} y={32} r={6} fill={F} />
      <Sparkle x={92} y={62} r={4} fill={P} />
      <circle cx={46} cy={29} r={1.6} fill={P} />
      <circle cx={68} cy={46} r={1.5} fill={P} />
      <path d="M10 88 C30 78 90 78 110 88 V116 H10Z" fill={B} />
      <rect x={69} y={53} width={6} height={12} fill={T} />
      <rect x={42} y={65} width={36} height={24} fill={S} />
      <path d="M36 67 L60 48 L84 67Z" fill={T2} stroke={T2} strokeWidth={3} strokeLinejoin="round" />
      <rect x={47} y={71} width={9} height={9} rx={1.5} fill={F} />
      <rect x={63} y={71} width={9} height={18} rx={1.5} fill={B2} />
      <path d="M51.5 71 V80 M47 75.5 H56" stroke={S} strokeWidth={1.4} />
    </Up>
  ),
  medalha: () => (
    <Up>
      <path d="M42 22 H56 L64 48 H52Z" fill={S} />
      <path d="M78 22 H64 L56 48 H68Z" fill={S2} />
      <circle cx={60} cy={63} r={23} fill={F} />
      <circle cx={60} cy={63} r={23} fill="none" stroke={F2} strokeWidth={3} />
      <g fill="none" strokeWidth={4} strokeLinecap="round">
        {(
          [
            [15.5, T, 0.82],
            [9.8, B2, 0.72],
            [4.1, P2, 0.8],
          ] as const
        ).map(([r, c, v]) => (
          <g key={r} transform="rotate(-90 60 63)">
            <circle cx={60} cy={63} r={r} stroke={c} strokeOpacity={0.25} />
            <circle cx={60} cy={63} r={r} stroke={c} strokeDasharray={`${2 * Math.PI * r * v} 200`} />
          </g>
        ))}
      </g>
      <Sparkle x={88} y={46} r={5} fill={P2} />
      <Sparkle x={31} y={76} r={4} fill={P2} />
    </Up>
  ),
  rede: () => (
    <Up>
      <circle cx={60} cy={42} r={10} fill={F} />
      <Spokes x={60} y={42} from={14} to={18} n={10} color={F} width={2.8} />
      <rect x={20} y={36} width={6} height={56} rx={3} fill={T} />
      <rect x={94} y={36} width={6} height={56} rx={3} fill={T} />
      <path d="M23 50 L36 64 M23 50 L33 70 M97 50 L84 64 M97 50 L87 70" stroke={B} strokeWidth={2} strokeLinecap="round" />
      <path d="M32 62 C44 76 76 76 88 62 C86 80 74 87 60 87 C46 87 34 80 32 62Z" fill={B2} />
      <path d="M32 62 C44 76 76 76 88 62 L87.4 66 C76 80 44 80 32.6 66Z" fill={P2} />
      <path d="M36 74 C48 85 72 85 84 74" stroke={T2} strokeWidth={3} fill="none" />
      <ellipse cx={44} cy={65} rx={9} ry={5} fill={T2} transform="rotate(28 44 65)" />
    </Up>
  ),
  malabarista: () => (
    <Up>
      <path d="M30 58 C32 24 88 24 90 58" fill="none" stroke={P2} strokeOpacity={0.5} strokeWidth={2.4} strokeDasharray="1 6" strokeLinecap="round" />
      <circle cx={33} cy={46} r={7} fill={F} />
      <circle cx={48} cy={31} r={7} fill={S2} />
      <circle cx={72} cy={31} r={7} fill={F2} />
      <circle cx={87} cy={46} r={7} fill={B2} />
      <path d="M47 82 C38 80 32 74 31 65 M73 82 C82 80 88 74 89 65" fill="none" stroke={F2} strokeWidth={6} strokeLinecap="round" />
      <path d="M43 98 C43 80 49 73 60 73 C71 73 77 80 77 98Z" fill={B} />
      <circle cx={60} cy={60} r={12} fill={F2} />
      <path d="M48 58 C48 44 72 44 72 58 C66 54 54 54 48 58Z" fill={A} />
      <path d="M55.5 63.5 q4.5 4 9 0" stroke={T} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </Up>
  ),
  cordilheira: () => (
    <Up>
      <circle cx={60} cy={42} r={13} fill={F} />
      <path d="M2 92 L32 48 L62 92Z" fill={S} />
      <path d="M58 92 L89 46 L120 92Z" fill={S} />
      <path d="M32 48 L23.5 60.5 L30 58 L34 62 L40.5 60.5Z M89 46 L80.5 58.5 L87 56 L91 60 L97.5 58.5Z" fill={P2} />
      <path d="M22 100 L60 42 L98 100Z" fill={B2} />
      <path d="M60 42 L98 100 H66 L58 72Z" fill={B} />
      <path d="M60 42 L48.5 59.5 L56 57 L61 63 L66 57 L71.5 59.5Z" fill={P2} />
      <path d="M22 84 h20 a5 5 0 0 0 -8 -5 a6 6 0 0 0 -11 1Z M80 80 h19 a5 5 0 0 0 -8 -5 a6 6 0 0 0 -10 1Z" fill={P2} opacity={0.9} />
    </Up>
  ),

  // ----- Cantos da casa -----
  cozinha: () => (
    <Up by={2}>
      <path d="M49 42 q-4 -5 0 -10 M60 39 q-4 -5 0 -10 M71 42 q-4 -5 0 -10" stroke={P2} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M36 65 H28 M84 65 H92" stroke={A} strokeWidth={6} strokeLinecap="round" />
      <path d="M36 58 H84 V76 A10 10 0 0 1 74 86 H46 A10 10 0 0 1 36 76Z" fill={B} />
      <path d="M38 55 C40 44 80 44 82 55Z" fill={S} />
      <circle cx={60} cy={45} r={4} fill={F} />
      <rect x={33} y={53} width={54} height={6.5} rx={3.2} fill={S2} />
      <path d="M43 65 V75" stroke="#fff" strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" />
      <Sparkle x={70} y={71} r={6.5} fill={F2} />
    </Up>
  ),
  'melhor-amigo': () => (
    <Up by={2}>
      <path d="M41 42 C29 40 24 54 28 68 C30 75 39 73 41 64Z" fill={T} />
      <path d="M79 42 C91 40 96 54 92 68 C90 75 81 73 79 64Z" fill={T} />
      <path d="M60 34 C76 34 83 46 82 60 C81 76 72 86 60 86 C48 86 39 76 38 60 C37 46 44 34 60 34Z" fill={P2} />
      <path d="M62 34.2 C76 34 83 46 82 58 C74 62 65 58 63 50 C62 44 61 39 62 34.2Z" fill={F} />
      <circle cx={50} cy={56} r={3.6} fill={A} />
      <circle cx={71} cy={56} r={3.6} fill={A} />
      <circle cx={51.2} cy={54.8} r={1.2} fill="#fff" />
      <circle cx={72.2} cy={54.8} r={1.2} fill="#fff" />
      <path d="M55 74 H66 V79 A5.5 5.5 0 0 1 55 79Z" fill={T2} />
      <path d="M50 71 q5 6 10.5 1 q5.5 5 10.5 -1" stroke={A} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M54 64 H67 C67 69 63 72 60.5 72 C58 72 54 69 54 64Z" fill={A} stroke={A} strokeWidth={1.5} strokeLinejoin="round" />
    </Up>
  ),
  patinho: () => (
    <Up by={2}>
      <path d="M34 62 C40 66 46 64 52 60 H72 C82 62 87 68 86 74 C84 86 74 89 60 89 C44 89 34 80 34 62Z" fill={F} />
      <circle cx={68} cy={48} r={15} fill={F} />
      <path d="M81 46 C87 44 93 47 94 50 C91 55 85 56 80 54Z" fill={T} />
      <circle cx={72} cy={44} r={3} fill={A} />
      <circle cx={73} cy={43} r={1} fill="#fff" />
      <path d="M47 69 C54 64 66 66 67 73 C63 82 50 80 47 69Z" fill={F2} />
      <path d="M58 43 A11 11 0 0 1 65 37" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      <path d="M8 85 q6.5 -6 13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 V116 H8Z" fill={S} />
      <circle cx={36} cy={48} r={5} fill={P2} fillOpacity={0.25} stroke={P2} strokeWidth={2} />
      <circle cx={45} cy={37} r={3.4} fill={P2} fillOpacity={0.25} stroke={P2} strokeWidth={1.8} />
    </Up>
  ),
  varal: () => (
    <Up by={2}>
      <path d="M12 46 Q60 56 108 46" fill="none" stroke={B} strokeWidth={2.6} />
      <path d="M33 51 L45 52 C47 56 51 56 53 52.6 L64 53 L70 63 L63 67 L61 64 V84 H37 V64 L34 66 L27 61Z" fill={T2} stroke={T2} strokeWidth={2} strokeLinejoin="round" />
      <path d="M37 71 H61 V77 H37Z" fill={P2} />
      <path d="M76 52 H88 V71 C88 73 90 74 93 75 C98 77 97 84 91 84 H82 C78 84 76 82 76 78Z" fill={F} />
      <path d="M76 52 H88 V57 H76Z M91 74.4 C98 76.5 97 84 91 84Z" fill={T} />
      <g fill={B2}>
        <rect x={38} y={47} width={3.6} height={9} rx={1.5} />
        <rect x={57} y={48} width={3.6} height={9} rx={1.5} />
        <rect x={80} y={46.5} width={3.6} height={9} rx={1.5} />
      </g>
      <circle cx={60} cy={32} r={7.5} fill={F} />
      <Spokes x={60} y={32} from={10.5} to={13.5} n={8} color={F} width={2.6} />
    </Up>
  ),
  'cama-de-hotel': () => (
    <Up by={2}>
      <path d="M32 72 V50 C32 42 42 40 60 40 C78 40 88 42 88 50 V72Z" fill={T} />
      <rect x={38} y={54} width={20} height={14} rx={5} fill={P2} />
      <rect x={62} y={54} width={20} height={14} rx={5} fill={P2} />
      <path d="M42 58 H52 M66 58 H76" stroke={O} strokeWidth={2} strokeLinecap="round" />
      <path d="M27 72 C27 66 31 65 36 65 H84 C89 65 93 66 93 72 V85 H27Z" fill={F} />
      <path d="M27 72 C27 66 31 65 36 65 H84 C89 65 93 66 93 72 V74 H27Z" fill={F2} />
      <rect x={27} y={84} width={66} height={5} rx={2} fill={T2} />
      <Heart x={60} y={80} s={0.45} fill={T} />
      <Sparkle x={60} y={28} r={6} fill={F2} />
    </Up>
  ),
  quintal: () => (
    <Up by={2}>
      <path d="M70 57 C70 42 94 44 92 60 C91 69 84 74 77 75" fill="none" stroke={B} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M50 76 L32 55" stroke={B2} strokeWidth={7} strokeLinecap="round" />
      <path d="M22 57 L36 45 L39 52 L29 60Z" fill={B} stroke={B} strokeWidth={2} strokeLinejoin="round" />
      <path d="M46 56 H78 L81 84 A4 4 0 0 1 77 88 H47 A4 4 0 0 1 43 84Z" fill={B2} />
      <rect x={44} y={53} width={36} height={6} rx={3} fill={S} />
      {around(5).map((d) => (
        <ellipse key={d} cx={62} cy={66} rx={3.4} ry={5} fill={P2} transform={`rotate(${d} 62 72)`} />
      ))}
      <circle cx={62} cy={72} r={3.2} fill={F} />
      <g fill={S}>
        <path d="M22 65 q-4 6 0 8 q4 -2 0 -8Z M30 68 q-4 6 0 8 q4 -2 0 -8Z M25 77 q-4 6 0 8 q4 -2 0 -8Z" />
      </g>
      <circle cx={62} cy={36} r={8} fill={F} />
      <Spokes x={62} y={36} from={11} to={14} n={8} color={F} width={2.6} />
    </Up>
  ),
  espelho: () => (
    <Up by={2}>
      <ellipse cx={60} cy={54} rx={24} ry={27} fill={F} />
      <ellipse cx={60} cy={54} rx={18.5} ry={21.5} fill={S2} />
      <path d="M47 62 L64 36 M54 69 L74 40" stroke="#fff" strokeOpacity={0.75} strokeWidth={4.5} strokeLinecap="round" />
      <rect x={32} y={82} width={56} height={7} rx={3} fill={P2} />
      <rect x={38} y={69} width={9} height={13} rx={2.5} fill={B2} />
      <rect x={40.5} y={65} width={4} height={5} fill={A} />
      <rect x={74} y={74} width={12} height={8} rx={3} fill={T2} />
      <Sparkle x={80} y={34} r={7} fill={P2} />
    </Up>
  ),
  'volta-pela-casa': () => (
    <Up by={2}>
      <rect x={28} y={36} width={64} height={52} rx={6} fill={B} />
      <rect x={32} y={40} width={26} height={21} rx={2.5} fill={S2} />
      <rect x={62} y={40} width={26} height={21} rx={2.5} fill={C} />
      <rect x={32} y={65} width={26} height={19} rx={2.5} fill={P2} />
      <rect x={62} y={65} width={26} height={19} rx={2.5} fill={S} />
      <rect x={56} y={47} width={8} height={8} fill={P2} />
      <rect x={41} y={59} width={8} height={8} fill={P2} />
      <rect x={71} y={59} width={8} height={8} fill={P2} />
      <path d="M45 77 V51 H75 V60" fill="none" stroke={T} strokeWidth={3.4} strokeDasharray="0.5 5.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={45} cy={77} r={3.6} fill={T} />
      <path d="M75 81 C66 71 65 68 65.5 65 A9.6 9.6 0 0 1 84.5 65 C85 68 84 71 75 81Z" fill={T} />
      <circle cx={75} cy={66.5} r={3.6} fill={P2} />
    </Up>
  ),

  // ----- A dois -----
  'toca-aqui': () => (
    <g>
      <g transform="translate(43 62) rotate(14) scale(0.82)">
        <Glove color={F} cuff={T} fold={T2} />
      </g>
      <g transform="translate(77 62) rotate(-14) scale(-0.82 0.82)">
        <Glove color={S} cuff={P2} fold={B2} />
      </g>
      <path d="M60 30 V21 M50 31 L46 24 M70 31 L74 24" stroke={P2} strokeWidth={3.4} strokeLinecap="round" />
    </g>
  ),
  'passo-junto': () => (
    <Up>
      {(
        [
          [31, B2, F, -5],
          [47, B2, F, 3],
          [73, T2, P2, -3],
          [89, T2, P2, 5],
        ] as const
      ).map(([x, sole, strap, tilt], i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 53 : 58}) rotate(${tilt})`}>
          <path d="M0 -20 C7 -20 8 -12 7 -4 C6.4 2 6.6 8 6.4 12 C6 20 -6 20 -6.4 12 C-6.6 8 -6.4 2 -7 -4 C-8 -12 -7 -20 0 -20Z" fill={sole} />
          <path d="M0 -12 C-3 -8 -5.5 -5 -6.4 0 M0 -12 C3 -8 5.5 -5 6.4 0" stroke={strap} strokeWidth={3} fill="none" strokeLinecap="round" />
          <circle cx={0} cy={-12.5} r={2} fill={strap} />
        </g>
      ))}
      <Heart x={60} y={84} s={0.6} fill={T} />
    </Up>
  ),
  'lado-a-lado': () => (
    <Up>
      <g transform="rotate(-13 54 60)">
        <rect x={49} y={30} width={5.6} height={42} rx={2.8} fill={F} />
        <rect x={41.5} y={29} width={8} height={15} rx={2} fill={P2} />
        <path d="M42 33.5 H49 M42 38.5 H49" stroke={O} strokeWidth={1.4} />
      </g>
      <g transform="rotate(13 66 60)">
        <rect x={65.4} y={30} width={5.6} height={42} rx={2.8} fill={B2} />
        <rect x={70.5} y={29} width={8} height={15} rx={2} fill={P2} />
        <path d="M71 33.5 H78 M71 38.5 H78" stroke={O} strokeWidth={1.4} />
      </g>
      <path d="M43 58 H77 L74 87 A4 4 0 0 1 70 90 H50 A4 4 0 0 1 46 87Z" fill={S2} />
      <rect x={41} y={55} width={38} height={6.5} rx={3.2} fill={P2} />
      <Heart x={60} y={74} s={0.75} fill={T} />
      <path d="M49 66 L50.5 80" stroke="#fff" strokeOpacity={0.7} strokeWidth={2.6} strokeLinecap="round" />
      <circle cx={60} cy={35} r={3.6} fill={P2} fillOpacity={0.3} stroke={P2} strokeWidth={1.8} />
      <circle cx={85} cy={62} r={3} fill={P2} fillOpacity={0.3} stroke={P2} strokeWidth={1.8} />
    </Up>
  ),
  'boa-noite-a-dois': () => (
    <Up>
      <circle cx={60} cy={50} r={25} fill={F2} />
      <circle cx={68} cy={38} r={4} fill={F} opacity={0.5} />
      <circle cx={52} cy={36} r={2.6} fill={F} opacity={0.5} />
      <g transform="translate(45 61)">
        <SleepyBird body={T2} wing={T} beak={F} />
      </g>
      <g transform="translate(75 61) scale(-1 1)">
        <SleepyBird body={S} wing={B2} beak={F} />
      </g>
      <path d="M20 76 C40 72 80 80 100 74" stroke={T} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M31 75 C27 70 22 70 19 72 C22 77 27 78 31 75Z M90 76 C93 81 98 82 101 80 C99 75 94 74 90 76Z" fill={S} />
      <Heart x={60} y={39} s={0.42} fill={T} />
      <Sparkle x={92} y={40} r={4.5} fill={P} />
    </Up>
  ),
  bodas: () => (
    <Up>
      <circle cx={48} cy={63} r={17} fill="none" stroke={F} strokeWidth={6.5} />
      <circle cx={72} cy={63} r={17} fill="none" stroke={F2} strokeWidth={6.5} />
      {/* passa a primeira aliança por cima da segunda, embaixo */}
      <path d={`M${polar(48, 63, 17, 95).join(' ')} A17 17 0 0 1 ${polar(48, 63, 17, 160).join(' ')}`} fill="none" stroke={F} strokeWidth={6.5} />
      <path d="M36 57 A13 13 0 0 1 42 51" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.2} fill="none" strokeLinecap="round" transform="translate(-2 -2)" />
      <path d="M64 32 H80 L85 38 L72 49 L59 38Z" fill={S2} stroke={S2} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M59 38 H85 L72 49Z" fill={S} />
      <path d="M67 38 L72 49 L77 38 L72 32Z" fill={P2} />
      <Sparkle x={44} y={34} r={6} fill={P2} />
      <Sparkle x={93} y={48} r={4} fill={P2} />
    </Up>
  ),

  // ----- Calendário -----
  natal: () => (
    <g>
      <g transform="translate(60 92) scale(1.12)">
        <Pine x={0} y={0} color={S} shade={B2} trunk={F2} />
      </g>
      <Star x={60} y={29} r={7} fill={F} />
      <path d="M47 59 Q60 66 73 59 M42 78 Q60 87 78 78" stroke={F2} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <circle cx={54} cy={49} r={2.8} fill={F} />
      <circle cx={65} cy={56} r={2.8} fill={T2} />
      <circle cx={51} cy={71} r={3} fill={T2} />
      <circle cx={67} cy={74} r={3} fill={F} />
      <rect x={76} y={84} width={16} height={13} rx={2} fill={F} />
      <path d="M84 84 V97 M76 89 H92" stroke={P2} strokeWidth={2.6} />
      <rect x={29} y={87} width={13} height={10} rx={2} fill={S2} />
      <path d="M35.5 87 V97" stroke={T2} strokeWidth={2.6} />
      <g fill={P2}>
        <circle cx={33} cy={52} r={2} />
        <circle cx={88} cy={50} r={2.2} />
        <circle cx={27} cy={70} r={1.7} />
        <circle cx={90} cy={70} r={1.7} />
        <circle cx={79} cy={35} r={1.7} />
      </g>
    </g>
  ),
  virada: () => (
    <g>
      <Spokes x={60} y={41} from={6} to={18} n={12} color={F} width={3.2} />
      <Spokes x={60} y={41} from={22} to={22.1} n={12} color={F2} width={3} start={15} />
      <circle cx={60} cy={41} r={2.6} fill={P2} />
      <Spokes x={33} y={62} from={4} to={10} n={8} color={T2} width={2.6} />
      <Spokes x={88} y={64} from={4} to={11} n={8} color={S} width={2.6} />
      <path d="M60 64 V74" stroke={F2} strokeWidth={2.2} strokeDasharray="1 5" strokeLinecap="round" />
      <path d="M12 92 H22 V84 L30 77 L38 84 V92 H46 V80 H56 V92 H64 L73 83 L82 92 H92 V86 H102 V92 H110 V116 H12Z" fill={B2} />
      <g fill={F}>
        <rect x={27.5} y={86} width={5} height={5} rx={1} />
        <rect x={48.5} y={84} width={5} height={5} rx={1} />
        <rect x={70.5} y={91} width={5} height={5} rx={1} />
        <rect x={94.5} y={90} width={5} height={5} rx={1} />
      </g>
    </g>
  ),
  segunda: () => (
    <Up>
      <Spokes x={60} y={57} from={27} to={34} n={12} color={F} width={5} />
      <circle cx={60} cy={57} r={22} fill={F} />
      <path d="M39 50 H81" stroke={A} strokeWidth={3.4} strokeLinecap="round" />
      <path d="M42 50 H58 V54 A8 8 0 0 1 42 54Z M62 50 H78 V54 A8 8 0 0 1 62 54Z" fill={A} stroke={A} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M46 53 L50 57 M66 53 L70 57" stroke={S2} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M51 68 q9 8 18 -1" stroke={T} strokeWidth={3.4} fill="none" strokeLinecap="round" />
    </Up>
  ),
  domingo: () => (
    <Up>
      <path d="M20 72 h22 a6 6 0 0 0 -9 -6 a8 8 0 0 0 -15 2 a3 3 0 0 0 2 4Z M80 44 h20 a5 5 0 0 0 -8 -5 a7 7 0 0 0 -12 1 a3 3 0 0 0 0 4Z" fill={P2} />
      <g transform="rotate(24 60 50)">
        <path d="M60 24 L79 48 L60 78 L41 48Z" fill={T2} stroke={T2} strokeWidth={2} strokeLinejoin="round" />
        <path d="M60 24 L79 48 H60Z" fill={F} />
        <path d="M60 78 L41 48 H60Z" fill={T} />
        <path d="M60 24 V78 M41 48 H79" stroke={P2} strokeWidth={2} />
      </g>
      <path d="M49 75 C46 84 58 82 62 86 C68 91 78 84 86 90" fill="none" stroke={B} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M57 79 L62 88 L66 80Z M74 84 L77 92 L82 84Z" fill={F} stroke={F} strokeWidth={1.5} strokeLinejoin="round" />
    </Up>
  ),
  'mes-dourado': () => (
    <Up>
      <rect x={44} y={27} width={32} height={9} rx={3} fill={T2} />
      <path d="M46 37 H74 V41 C82 44 85 49 85 56 V78 A11 11 0 0 1 74 89 H46 A11 11 0 0 1 35 78 V56 C35 49 38 44 46 41Z" fill={S2} fillOpacity={0.4} stroke={S2} strokeWidth={2.6} />
      {(
        [
          [45, 80],
          [60, 81],
          [75, 80],
          [52, 69],
          [68, 69],
          [44, 60],
          [60, 57],
          [76, 60],
        ] as const
      ).map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={7} fill={i % 3 === 1 ? F2 : F} />
          <circle cx={x - 2} cy={y - 2.4} r={1.7} fill="#fff" opacity={0.6} />
        </g>
      ))}
      <path d="M40 55 V70" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.6} strokeLinecap="round" />
      <Sparkle x={89} y={40} r={6} fill={F2} />
    </Up>
  ),
  'quatro-estacoes': () => (
    <g transform="translate(0 2)">
      <path d="M58 58 V26 A32 32 0 0 0 26 58Z" fill={T2} />
      <path d="M62 58 V26 A32 32 0 0 1 94 58Z" fill={F2} />
      <path d="M62 62 V94 A32 32 0 0 0 94 62Z" fill={T} />
      <path d="M58 62 V94 A32 32 0 0 1 26 62Z" fill={B2} />
      {/* primavera */}
      {around(5).map((d) => (
        <ellipse key={d} cx={45} cy={40} rx={3.6} ry={5.4} fill={P2} transform={`rotate(${d} 45 46)`} />
      ))}
      <circle cx={45} cy={46} r={3} fill={F} />
      {/* verão */}
      <circle cx={75} cy={46} r={5.6} fill={F} />
      <Spokes x={75} y={46} from={8.4} to={11} n={8} color={T} width={2.4} />
      {/* outono */}
      <path d="M66 84 C66 72 74 67 86 68 C86 80 78 86 69 81Z" fill={F} />
      <path d="M65 86 C70 79 75 75 81 72" stroke={T} strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* inverno */}
      <Spokes x={45} y={75} from={0} to={10} n={6} color={S2} width={2.4} />
      {around(6).map((d) => {
        const [x, y] = polar(45, 75, 6, d)
        const [x1, y1] = polar(x, y, 4, d - 50)
        const [x2, y2] = polar(x, y, 4, d + 50)
        return <path key={d} d={`M${x1} ${y1} L${x} ${y} L${x2} ${y2}`} stroke={S2} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      })}
    </g>
  ),
  'calendario-cheio': () => (
    <Up>
      {around(12).map((d, i) => {
        const [x, y] = polar(60, 57, 30, d)
        return <circle key={d} cx={x} cy={y} r={5} fill={[F, T2, S][i % 3]} />
      })}
      {/* o símbolo do Dia no meio */}
      <g transform="translate(60 57) scale(0.42) translate(-50 -50)">
        <path d="M 19.96 69.79 L 80.04 69.79 A 7.57 7.57 0 0 0 87.05 65.07 A 40 40 0 1 0 12.95 65.07 A 7.57 7.57 0 0 0 19.96 69.79 Z" fill={F} />
        <path d="M 22.76 75.47 L 77.24 75.47 A 1.6 1.6 0 0 1 78.37 78.2 A 40 40 0 0 1 21.63 78.2 A 1.6 1.6 0 0 1 22.76 75.47 Z" fill={P} />
      </g>
    </Up>
  ),
}
