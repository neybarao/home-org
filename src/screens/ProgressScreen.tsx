import { useEffect, useMemo, useState } from 'react'
import { BadgesCard } from '../components/Badges'
import { Icon } from '../components/Icon'
import { Rings } from '../components/Rings'
import { Avatar, Card, SectionTitle } from '../components/ui'
import { useHome } from '../data/store'
import { addDays, endOfWeek, fromISO, startOfWeek, WEEKDAYS, weekday, type ISODate } from '../lib/dates'
import { haptic } from '../lib/motion'
import { dayProgress, hasWeekBefore, ratio, weekDays, weekProgress, type Ring } from '../lib/progress'
import type { DayItem } from '../lib/schedule'
import { PEOPLE } from '../lib/types'
import { useCountUp } from '../lib/useCountUp'

const LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const dm = (iso: ISODate) => {
  const d = fromISO(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Progresso no estilo dos anéis do Fitness: dois anéis diários (Pra hoje e
 * Fechamento), a semana em mini anéis e, abaixo, o que foi feito no dia escolhido.
 * Sem placar entre os dois: o histórico mostra quem fez cada coisa, não totais por pessoa.
 */
let hasEntered = false

export function ProgressScreen({ today }: { today: ISODate }) {
  const data = useHome()
  // Entrada em cascata só na primeira vez que a aba abre.
  const [entering] = useState(() => !hasEntered)
  useEffect(() => {
    hasEntered = true
  }, [])
  const enter = (i: number) => (entering ? { className: 'enter', style: { '--i': i } as React.CSSProperties } : {})
  const [selected, setSelected] = useState<ISODate>(today)
  // Os anéis grandes só abrem quando tocam num dia. De cara, a faixa da semana já conta a história.
  const [expanded, setExpanded] = useState(false)
  // Conta as aberturas, para os anéis encherem de novo a cada uma (e não ao fechar).
  const [opened, setOpened] = useState(0)
  const toggle = (open: boolean) => {
    if (open && !expanded) setOpened((n) => n + 1)
    setExpanded(open)
  }
  const days = useMemo(() => weekDays(selected), [selected])
  const week = useMemo(() => days.map((d) => dayProgress(data, d, today)), [data, days, today])
  const day = week.find((p) => p.date === selected)!
  const weekRing = useMemo(() => weekProgress(data, selected), [data, selected])

  const isThisWeek = startOfWeek(selected) === startOfWeek(today)
  const canGoBack = hasWeekBefore(data, selected)
  const goWeek = (dir: -1 | 1) => {
    haptic()
    const target = addDays(selected, dir * 7)
    // Na semana atual, cai em hoje; nas outras, no mesmo dia da semana, sem passar de hoje.
    setSelected(startOfWeek(target) === startOfWeek(today) || target > today ? today : target)
  }

  const dayName = selected === today ? 'hoje' : WEEKDAYS[weekday(selected)].toLowerCase()

  return (
    <div>
      <h1 {...enter(0)}>
      <span className="block text-[2.125rem] leading-none font-light tracking-[-0.03em] text-ink">Progresso</span>
      </h1>

      <div {...enter(1)}>
      <section className="ring-card mt-6 rounded-[32px] p-4 pb-5" aria-label="Anéis da semana">
        <div className="flex items-center justify-between">
          <button
            onClick={() => goWeek(-1)}
            disabled={!canGoBack}
            aria-label="Semana anterior"
            className="pop grid size-10 place-items-center rounded-full disabled:opacity-0"
          >
            <Icon name="back" size={18} />
          </button>
          <p key={startOfWeek(selected)} className="swap-in text-[15px] font-semibold">{isThisWeek ? 'Esta semana' : `${dm(startOfWeek(selected))} a ${dm(endOfWeek(selected))}`}</p>
          <button
            onClick={() => goWeek(1)}
            disabled={isThisWeek}
            aria-label="Próxima semana"
            className="pop grid size-10 place-items-center rounded-full disabled:opacity-0"
          >
            <Icon name="chevron" size={18} />
          </button>
        </div>

        <ol className="mt-2 grid grid-cols-7 gap-1">
          {week.map((p, idx) => {
            const isSel = p.date === selected
            return (
              <li key={p.date}>
                <button
                  onClick={() => {
                    if (p.empty) return
                    haptic()
                    if (isSel) toggle(!expanded)
                    else {
                      setSelected(p.date)
                      toggle(true)
                    }
                  }}
                  aria-pressed={isSel}
                  aria-expanded={isSel ? expanded : undefined}
                  aria-label={`${WEEKDAYS[weekday(p.date)]}, ${dm(p.date)}${p.empty ? ', sem dados' : ''}`}
                  className="pop flex w-full flex-col items-center gap-1.5 py-1"
                >
                  <span
                    className={`grid size-6 place-items-center rounded-full text-[12px] font-semibold ${
                      isSel ? 'bg-[var(--ring-1)] text-[var(--on-ring-1)]' : p.date === today ? 'text-[var(--ring-1)]' : 'opacity-60'
                    }`}
                  >
                    {LETTERS[weekday(p.date)]}
                  </span>
                  <Rings values={[ratio(p.today), ratio(p.closing), ratio(p.extra)]} size={38} stroke={4} dim={p.empty} delay={idx * 60} />
                </button>
              </li>
            )
          })}
        </ol>

        {/* Abre e fecha pela altura, então o que vem embaixo desce e sobe junto. */}
        <div className={`fold ${expanded ? 'is-open' : ''}`} inert={!expanded}>
        <div className="flex min-h-0 justify-center overflow-hidden">
        <div className="px-3 pt-6 pb-3">
          <Rings
            key={`${selected}-${opened}`}
            values={[ratio(day.today), ratio(day.closing), ratio(day.extra)]}
            size={210}
            stroke={22}
            dim={day.empty}
            label={`Pra hoje: ${day.today.done} de ${day.today.total}. Fechamento: ${day.closing.done} de ${day.closing.total}. Extras: ${day.extra.done} de ${day.extra.total}.`}
          />
        </div>
        </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <Stat label="Pra hoje" unit="tarefas" ring={day.today} color="var(--ring-1)" />
          <Stat label="Fechamento" unit="itens" ring={day.closing} color="var(--ring-2)" />
          <Stat label="Extras" unit="tarefas" ring={day.extra} color="var(--ring-3)" />
        </div>

        <p className="tabular mt-4 border-t border-[var(--ring-line)] pt-3 text-[13px] opacity-70">
          Na semana: {weekRing.done} de {weekRing.total} tarefas semanais e mensais feitas
        </p>
        <div className={`fold ${expanded ? '' : 'is-open'}`}>
          <p className="min-h-0 overflow-hidden text-[12px]">
            <span className="block pt-1 opacity-70">Toque num dia para ver os anéis maiores.</span>
          </p>
        </div>
      </section>
      </div>

      <div {...enter(2)}>
      <BadgesCard today={today} />
      </div>

      <div {...enter(3)}>
      <div key={selected} className="swap-in">
        <DayDetail dayName={dayName} done={day.done} missed={day.missed} empty={day.empty} />
      </div>
      </div>
    </div>
  )
}

function Stat({ label, unit, ring, color }: { label: string; unit: string; ring: Ring; color: string }) {
  const done = useCountUp(ring.done)
  return (
    <div>
      <p className="flex items-center gap-2 text-[13px] opacity-70">
        <span className="size-2.5 rounded-full" style={{ background: color }} aria-hidden />
        {label}
      </p>
      <p className="tabular mt-1 text-[28px] leading-none font-light tracking-tight" style={{ color }}>
        {done}
        <span className="opacity-60">/{ring.total}</span>
      </p>
      <p className="mt-1 text-[12px] opacity-70">{unit}</p>
    </div>
  )
}

function DayDetail({ dayName, done, missed, empty }: { dayName: string; done: DayItem[]; missed: DayItem[]; empty: boolean }) {
  if (empty) return null
  return (
    <>
      <section className="mt-8">
        <SectionTitle count={done.length}>{dayName === 'hoje' ? 'Feito hoje' : `Feito na ${dayName}`.replace('na sábado', 'no sábado').replace('na domingo', 'no domingo')}</SectionTitle>
        {done.length === 0 ? (
          <p className="px-1 text-[15px] text-muted">Nada marcado como feito.</p>
        ) : (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {done.map(({ occ, task }, i) => (
                <li key={occ.key} className="list-in flex items-center gap-3 px-5 py-3" style={{ '--i': i } as React.CSSProperties}>
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-semibold">{task.title}</span>
                    <span className="block text-[13px] text-muted">{task.room}</span>
                  </span>
                  <Avatar person={occ.doneBy!} size={28} />
                  <span className="sr-only">Feita por {PEOPLE[occ.doneBy!].name}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {missed.length > 0 && (
        <section className="mt-6">
          <SectionTitle count={missed.length}>{dayName === 'hoje' ? 'Ainda falta' : 'Ficou pra depois'}</SectionTitle>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {missed.map(({ occ, task }) => (
                <li key={occ.key} className="px-5 py-3 text-muted">
                  <span className="block leading-snug">{task.title}</span>
                  <span className="block text-[13px]">{occ.doneOn ? 'Feita em outro dia' : task.room}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </>
  )
}
