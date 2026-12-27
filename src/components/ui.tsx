import { useRef, type ReactNode } from 'react'
import { PEOPLE, type Person } from '../lib/types'

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 z-10 cursor-pointer opacity-0"
      />
      <span
        className="h-8 w-14 rounded-full bg-black/10 transition-colors peer-checked:bg-solid peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink dark:bg-white/10 dark:peer-checked:bg-accent"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute top-1 left-1 size-6 rounded-full bg-white shadow-sm transition-[transform,background-color] peer-checked:translate-x-6 dark:peer-checked:bg-on-accent"
        aria-hidden
      />
    </span>
  )
}

export function Avatar({ person, size = 40 }: { person: Person; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-bold text-on-person"
      style={{ width: size, height: size, background: `var(--${person})`, fontSize: size * 0.42 }}
      aria-hidden
    >
      {PEOPLE[person].initial}
    </span>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  columns,
  label,
  slide = true,
}: {
  options: readonly (readonly [T, string])[]
  value: T | T[]
  onChange: (v: T) => void
  columns?: number
  label?: string
  /** Indicador desliza até a opção escolhida. Só em escolha única. */
  slide?: boolean
}) {
  const multi = Array.isArray(value)
  const selected = (v: T) => (multi ? value.includes(v) : value === v)
  const sliding = slide && !multi
  const cols = columns ?? options.length
  const index = sliding ? options.findIndex(([v]) => v === value) : -1
  return (
    <div
      role="group"
      aria-label={label}
      className="glass relative grid gap-1 rounded-[22px] p-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {index >= 0 && <SegPill col={index % cols} row={Math.floor(index / cols)} cols={cols} className="h-11" />}
      {options.map(([v, text]) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={selected(v)}
          onClick={() => onChange(v)}
          className={`pop relative h-11 rounded-[18px] px-1 text-[15px] ${selected(v) ? 'font-semibold text-ink' : 'text-muted'}`}
        >
          {!sliding && (
            <span
              aria-hidden
              className={`absolute inset-0 rounded-[18px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.1)] transition-opacity duration-200 dark:bg-white/15 ${selected(v) ? '' : 'opacity-0'}`}
            />
          )}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Destaque que desliza até a opção escolhida, atrás dos textos. O pai é um grid
 * com p-1 e gap-1 (4px), daí as contas; `className` traz a altura de uma linha.
 */
export function SegPill({ col, row = 0, cols, className }: { col: number; row?: number; cols: number; className: string }) {
  return (
    <span
      aria-hidden
      className={`seg-pill absolute top-1 left-1 rounded-[18px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.1)] dark:bg-white/15 ${className}`}
      style={{
        width: `calc((100% - ${8 + 4 * (cols - 1)}px) / ${cols})`,
        transform: `translate(calc(${col} * (100% + 4px)), calc(${row} * (100% + 4px)))`,
      }}
    />
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`glass rounded-[28px] ${className}`}>{children}</div>
}

export function SectionTitle({ children, count, tone }: { children: ReactNode; count?: number; tone?: 'late' }) {
  return (
    <h2 className={`mb-2 flex items-baseline gap-2 px-1 text-[15px] font-semibold ${tone === 'late' ? 'text-late' : 'text-muted'}`}>
      {children}
      {count !== undefined && count > 0 && (
        <span className="tabular font-normal">
          <Swap id={String(count)}>{count}</Swap>
        </span>
      )}
    </h2>
  )
}

/** Texto que troca no lugar: o novo entra com um fade curto. Na primeira vez, fica parado. */
export function Swap({ id, children }: { id: string; children: ReactNode }) {
  const first = useRef(id)
  const changed = useRef(false)
  if (first.current !== id) changed.current = true
  return (
    <span key={id} className={`inline-block ${changed.current ? 'swap-in' : ''}`}>
      {children}
    </span>
  )
}
