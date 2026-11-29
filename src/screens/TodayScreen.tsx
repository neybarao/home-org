import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { TaskRow } from '../components/TaskRow'
import { Avatar, Card, SectionTitle, Switch } from '../components/ui'
import { actions, useHome } from '../data/store'
import { haptic, withTransition } from '../lib/motion'
import { WEEKDAYS, longDate, relativeDay, weekday, type ISODate } from '../lib/dates'
import { PULL_DAYS, dayView, describeFrequency, isClosing, isExtra, isOpen, pickOne, pullCandidates, suggestRedistribution, type DayItem, type PullCandidate } from '../lib/schedule'
import { PEOPLE, type Person } from '../lib/types'

/** Um sim/não que vale só para o dia de hoje neste aparelho. */
function useDailyFlag(key: string, today: ISODate): [boolean, (v: boolean) => void] {
  const read = () => {
    try {
      return localStorage.getItem(key) === today
    } catch {
      return false
    }
  }
  const [value, setValue] = useState(read)
  const [forDay, setForDay] = useState(today)
  if (forDay !== today) {
    setForDay(today)
    setValue(read())
  }
  const set = (v: boolean) => {
    setValue(v)
    try {
      if (v) localStorage.setItem(key, today)
      else localStorage.removeItem(key)
    } catch {
      /* ignora */
    }
  }
  return [value, set]
}

let hasEntered = false

type Filter = 'todas' | 'hoje' | 'extras' | 'fechamento'
// Lembra o filtro ao trocar de aba; volta para Todas quando o app abre de novo.
let lastFilter: Filter = 'todas'

export function TodayScreen({ me, today }: { me: Person; today: ISODate }) {
  const data = useHome()
  const [entering] = useState(() => !hasEntered)
  useEffect(() => {
    hasEntered = true
  }, [])
  const enter = (i: number) => (entering ? { className: 'enter', style: { '--i': i } as React.CSSProperties } : {})
  const [solo, setSolo] = useDailyFlag('home-org:solo', today)
  const [dismissed, setDismissed] = useDailyFlag('home-org:dismissed', today)
  const [justMoved, setJustMoved] = useState<number | null>(null)
  const [extraOpen, setExtraOpen] = useState(false)
  const [filter, setFilterState] = useState<Filter>(lastFilter)
  const setFilter = (f: Filter) => {
    lastFilter = f
    setFilterState(f)
  }
  const extraRef = useRef<HTMLLIElement>(null)
  const openExtra = () => {
    haptic()
    withTransition(() => {
      setExtraOpen(true)
      if (filter !== 'todas' && filter !== 'extras') setFilter('todas')
    })
    // O formulário fica no fim de "Extras"; rola até ele.
    window.setTimeout(() => extraRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const view = useMemo(() => dayView(data, today), [data, today])
  const suggestion = useMemo(() => suggestRedistribution(data, today, solo), [data, today, solo])

  const regularToday = view.today.filter((i) => !i.task.special && !isClosing(i.task) && !isExtra(i.task) && !i.occ.skippedBy)
  const special = [...view.overdue, ...view.today].filter((i) => i.task.special && !i.occ.skippedBy)
  const overdue = view.overdue.filter((i) => !i.task.special && !isExtra(i.task))
  // Extras: as de hoje e as que ficaram pra trás, pendentes primeiro.
  const extras = [...view.overdue, ...view.today].filter((i) => isExtra(i.task) && !i.occ.skippedBy)
  const extrasPending = extras.filter((i) => isOpen(i.occ))
  const extrasDone = extras.filter((i) => i.occ.doneBy)
  const closing = view.today.filter((i) => isClosing(i.task) && !i.occ.skippedBy)
  const closingDone = closing.filter((i) => i.occ.doneBy).length
  const pendingToday = regularToday.filter((i) => isOpen(i.occ))
  const doneToday = regularToday.filter((i) => i.occ.doneBy)
  // Puladas hoje: aparecem no fim, apagadas, para dar para desfazer.
  const skippedToday = view.today.filter((i) => i.occ.skippedBy && !isClosing(i.task) && !isExtra(i.task))
  const show = (f: Exclude<Filter, 'todas'>) => filter === 'todas' || filter === f
  const nothingLeft = pendingToday.length === 0 && overdue.length === 0 && special.every((i) => !isOpen(i.occ))

  return (
    <div>
      <header {...enter(0)}>
      <div className="flex items-center justify-between">
        <span className="glass-btn rounded-full p-1" aria-label={`Usando como ${PEOPLE[me].name}`}>
          <Avatar person={me} size={48} />
        </span>
        <span className="flex items-center gap-2">
          <span className="glass-btn rounded-full px-4 py-2.5 text-[14px] font-medium">{longDate(today)}</span>
          <button onClick={openExtra} aria-label="Adicionar tarefa extra" className="pop glass-edge grid size-11 place-items-center rounded-full bg-solid text-on-solid">
            <Icon name="plus" size={20} />
          </button>
        </span>
      </div>
      </header>

      <h1 {...enter(1)}>
        <span className="mt-6 block text-[3rem] leading-none font-light tracking-[-0.035em] text-ink">{WEEKDAYS[weekday(today)]}</span>
      </h1>

      <div {...enter(2)}>
      <label className="glass mt-6 flex items-center gap-3 rounded-full py-2 pr-2.5 pl-2">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/90 dark:bg-white/10">
          <Icon name="solo" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted">{solo ? 'Prioridades primeiro, o resto vai pra frente' : 'Hoje os dois fazem'}</span>
          <span className="block font-semibold">Só um de nós hoje</span>
        </span>
        <Switch
          checked={solo}
          onChange={(v) => {
            haptic()
            setSolo(v)
          }}
        />
      </label>
      </div>

      <div {...enter(3)}>
        <PickOne me={me} today={today} />
      </div>

      {data.settings.showSummary && <Summary items={[...regularToday, ...overdue]} />}

      {justMoved !== null && (
        <p role="status" className="rise glass mt-3 flex items-center justify-between rounded-[22px] px-4 py-3 text-[15px]">
          {justMoved === 1 ? '1 tarefa foi reorganizada.' : `${justMoved} tarefas foram reorganizadas.`}
          <button className="font-semibold underline underline-offset-4" onClick={() => setJustMoved(null)}>
            Ok
          </button>
        </p>
      )}

      {suggestion && (!dismissed || solo) && (
        <section aria-labelledby="sug-title" style={{ viewTransitionName: 'suggestion' }} className="rise mt-3 rounded-[28px] bg-mine p-5 text-on-mine dark:border dark:border-accent/40">
          <span className="grid size-11 place-items-center rounded-full bg-black/10 dark:bg-accent dark:text-on-accent">
            <Icon name="swap" />
          </span>
          <h2 id="sug-title" className="mt-4 text-[21px] leading-tight font-medium tracking-[-0.01em]">
            Tem mais tarefa do que o combinado
          </h2>
          <p className="mt-1.5 text-[15px] leading-snug opacity-75">
            São {suggestion.pending} tarefas para {suggestion.capacity} {solo ? 'de uma pessoa' : 'dos dois'}. A sugestão é fazer as mais importantes hoje e
            passar estas pra frente:
          </p>
          <ul className="mt-3 divide-y divide-black/10 text-[15px] dark:divide-white/10">
            {suggestion.moves.map((m) => (
              <li key={m.key} className="flex justify-between gap-3 py-2">
                <span className="min-w-0 truncate">{m.item.task.title}</span>
                <span className="shrink-0 font-semibold">{relativeDay(m.to, today)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <button
              className="pop h-12 flex-1 rounded-full bg-solid font-semibold text-on-solid"
              onClick={() => {
                haptic(12)
                withTransition(() => {
                  actions.applyMoves(suggestion.moves)
                  setJustMoved(suggestion.moves.length)
                })
              }}
            >
              Reorganizar assim
            </button>
            {!solo && (
              <button className="pop h-12 rounded-full px-4 font-semibold" onClick={() => withTransition(() => setDismissed(true))}>
                Agora não
              </button>
            )}
          </div>
        </section>
      )}

      <FilterBar
        value={filter}
        onChange={(f) => {
          haptic()
          withTransition(() => setFilter(f))
        }}
        counts={{
          hoje: pendingToday.length + overdue.length + special.filter((i) => isOpen(i.occ)).length,
          extras: extrasPending.length,
          fechamento: closing.length - closingDone,
        }}
      />

      {show('hoje') && overdue.length > 0 && (
        <TaskSection title="Ficou pra trás" count={overdue.length} tone="late" motion={enter(4)}>
          {overdue.map((i) => (
            <TaskRow key={i.occ.key} item={i} me={me} today={today} />
          ))}
        </TaskSection>
      )}

      {show('hoje') && (
      <TaskSection title="Pra hoje" count={pendingToday.length} motion={enter(5)}>
        {pendingToday.map((i) => (
          <TaskRow key={i.occ.key} item={i} me={me} today={today} />
        ))}
        {nothingLeft && (
          <li className="rise glass flex items-center gap-4 rounded-[26px] px-5 py-5" style={{ viewTransitionName: 'all-done' }}>
            <svg width="34" height="34" viewBox="0 0 24 24" className="twinkle shrink-0 text-ink/70" aria-hidden>
              <path d="M12 2c.6 5 2.4 8.2 10 10-7.6 1.8-9.4 5-10 10-.6-5-2.4-8.2-10-10 7.6-1.8 9.4-5 10-10z" fill="currentColor" />
            </svg>
            <span>
              <span className="block font-semibold">Tudo feito por hoje.</span>
              <span className="block text-muted">Aproveitem o resto do dia.</span>
            </span>
          </li>
        )}
        {doneToday.map((i) => (
          <TaskRow key={i.occ.key} item={i} me={me} today={today} />
        ))}
        {skippedToday.map((i) => (
          <TaskRow key={i.occ.key} item={i} me={me} today={today} />
        ))}
        <PullToToday today={today} />
      </TaskSection>
      )}

      {show('extras') && (
        <TaskSection title="Extras" count={extrasPending.length} hint={extras.length === 0 ? 'Coisas que aparecem no dia. Ficam fora do limite.' : undefined} motion={enter(6)}>
          {extrasPending.map((i) => (
            <TaskRow key={i.occ.key} item={i} me={me} today={today} />
          ))}
          {extrasDone.map((i) => (
            <TaskRow key={i.occ.key} item={i} me={me} today={today} />
          ))}
          <AddExtra me={me} today={today} open={extraOpen} setOpen={setExtraOpen} innerRef={extraRef} onOpen={openExtra} />
        </TaskSection>
      )}

      {show('fechamento') && closing.length > 0 && (
        <TaskSection
          title="Fechamento do dia"
          count={closing.length}
          progress={`${closingDone} de ${closing.length}`}
          hint="Antes de dormir, pro dia seguinte começar leve. Fica fora do limite."
          motion={enter(6)}
        >
          {closingDone === closing.length && (
            <li className="rise glass flex items-center gap-4 rounded-[26px] px-5 py-4" style={{ viewTransitionName: 'closing-done' }}>
              <svg width="30" height="30" viewBox="0 0 24 24" className="moon-in shrink-0 text-ink/70" aria-hidden>
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
              </svg>
              <span>
                <span className="block font-semibold">Fechamento feito.</span>
                <span className="block text-muted">Amanhã começa leve. Boa noite.</span>
              </span>
            </li>
          )}
          {closing.map((i) => (
            <TaskRow key={i.occ.key} item={i} me={me} today={today} />
          ))}
        </TaskSection>
      )}

      {show('hoje') && special.length > 0 && (
        <TaskSection title="Tarefa especial" hint="Leva mais tempo, fica fora do limite do dia." motion={enter(7)}>
          {special.map((i) => (
            <TaskRow key={i.occ.key} item={i} me={me} today={today} />
          ))}
        </TaskSection>
      )}
    </div>
  )
}

/** Filtro de Hoje: cada opção mostra quantas tarefas ainda faltam. */
function FilterBar({
  value,
  onChange,
  counts,
}: {
  value: Filter
  onChange: (f: Filter) => void
  counts: Record<Exclude<Filter, 'todas'>, number>
}) {
  const options: [Filter, string, number][] = [
    ['todas', 'Todas', counts.hoje + counts.extras + counts.fechamento],
    ['hoje', 'Pra hoje', counts.hoje],
    ['extras', 'Extras', counts.extras],
    ['fechamento', 'Fechamento', counts.fechamento],
  ]
  return (
    <div role="tablist" aria-label="Filtrar tarefas" className="glass mt-6 grid grid-cols-4 gap-1 rounded-[22px] p-1">
      {options.map(([f, label, n]) => {
        const on = value === f
        return (
          <button
            key={f}
            role="tab"
            aria-selected={on}
            aria-label={`${label}: ${n === 1 ? '1 tarefa faltando' : `${n} tarefas faltando`}`}
            onClick={() => !on && onChange(f)}
            className={`pop relative flex flex-col items-center rounded-[18px] px-1 py-1.5 ${on ? 'text-ink' : 'text-muted'}`}
          >
            {on && (
              <span aria-hidden className="absolute inset-0 rounded-[18px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.1)] dark:bg-white/15" style={{ viewTransitionName: 'today-filter' }} />
            )}
            <span className={`tabular relative text-[19px] leading-tight ${on ? 'font-semibold' : 'font-medium'}`}>{n}</span>
            <span className={`relative truncate text-[12px] ${on ? 'font-semibold' : ''}`}>{label}</span>
          </button>
        )
      })}
    </div>
  )
}

function TaskSection({
  title,
  count,
  progress,
  hint,
  tone,
  motion,
  children,
}: {
  title: string
  count?: number
  /** Ex.: "2 de 3". Substitui a contagem simples. */
  progress?: string
  hint?: string
  tone?: 'late'
  motion?: { className?: string; style?: React.CSSProperties }
  children: React.ReactNode
}) {
  return (
    <section className={`mt-8 ${motion?.className ?? ''}`} style={motion?.style}>
      <SectionTitle count={progress ? undefined : count} tone={tone}>
        {title}
        {progress && (
          <span key={progress} className="tabular tick-up inline-block font-normal">
            {progress}
          </span>
        )}
      </SectionTitle>
      {hint && <p className="-mt-1.5 mb-2 px-1 text-[13px] text-muted">{hint}</p>}
      <ul className="space-y-2">{children}</ul>
    </section>
  )
}

/** Tarefa extra: coisa que apareceu no dia (ex.: lavar o edredom). Sem frequência, fora do limite. */
function AddExtra({
  me,
  today,
  open,
  setOpen,
  innerRef,
  onOpen,
}: {
  me: Person
  today: ISODate
  open: boolean
  setOpen: (v: boolean) => void
  innerRef: React.Ref<HTMLLIElement>
  onOpen: () => void
}) {
  const [title, setTitle] = useState('')
  const [who, setWho] = useState<Person | ''>('')
  const [note, setNote] = useState('')
  const other: Person = me === 'ney' ? 'cleide' : 'ney'

  if (!open) {
    return (
      <li>
        <button
          onClick={onOpen}
          style={{ viewTransitionName: 'add-extra' }}
          className="pop flex w-full items-center gap-3 rounded-[26px] py-3 pr-4 pl-2 text-left text-muted ring-1 ring-line ring-inset"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-full">
            <Icon name="plus" size={20} />
          </span>
          <span className="font-semibold">Tarefa extra</span>
        </button>
      </li>
    )
  }

  const add = () => {
    if (!title.trim()) return
    haptic(12)
    withTransition(() => {
      actions.addExtra(title, today, who || undefined, note)
      setTitle('')
      setNote('')
      setWho('')
      setOpen(false)
    })
  }
  const chip = (active: boolean) =>
    `pop h-10 rounded-full px-4 text-[14px] font-semibold ${active ? 'bg-solid text-on-solid' : 'bg-white/80 ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'}`

  return (
    <li ref={innerRef} style={{ viewTransitionName: 'add-extra' }} className="rise glass rounded-[26px] p-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Lavar o edredom"
          aria-label="Tarefa extra"
          enterKeyHint="done"
          className="h-12 w-full rounded-[18px] bg-white/70 px-4 text-[16px] text-ink placeholder:text-muted dark:bg-white/[0.06]"
        />
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Nota (opcional)"
          aria-label="Nota da tarefa extra"
          className="mt-2 w-full resize-none rounded-[18px] bg-white/70 px-4 py-3 text-[16px] text-ink placeholder:text-muted dark:bg-white/[0.06]"
        />
        <p className="mt-3 px-1 text-[13px] text-muted">Só pra hoje. Conta no dia, mas fica fora do limite.</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quem faz">
          <button type="button" className={chip(who === '')} onClick={() => setWho('')}>
            Quem pegar
          </button>
          <button type="button" className={chip(who === me)} onClick={() => setWho(me)}>
            Eu
          </button>
          <button type="button" className={chip(who === other)} onClick={() => setWho(other)}>
            {PEOPLE[other].name}
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <button type="submit" disabled={!title.trim()} className="pop h-12 flex-1 rounded-full bg-solid font-semibold text-on-solid disabled:opacity-40">
            Adicionar
          </button>
          <button
            type="button"
            onClick={() =>
              withTransition(() => {
                setOpen(false)
                setTitle('')
              })
            }
            className="pop h-12 rounded-full px-4 font-semibold text-muted"
          >
            Cancelar
          </button>
        </div>
      </form>
    </li>
  )
}

/** Quanto do dia já foi feito, e por quem. */
function Summary({ items }: { items: DayItem[] }) {
  const done = items.filter((i) => i.occ.doneBy)
  const count = (p: Person) => done.filter((i) => i.occ.doneBy === p).length
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {(['ney', 'cleide'] as Person[]).map((p) => (
        <Card key={p} className="p-4">
          <Avatar person={p} size={36} />
          <p className="tabular mt-6 text-[28px] leading-none font-light">{count(p)}</p>
          <p className="mt-1 text-[13px] text-muted">feitas por {PEOPLE[p].name}</p>
        </Card>
      ))}
      <p className="tabular col-span-2 px-1 text-[13px] text-muted">
        {done.length} de {items.length} tarefas do dia feitas.
      </p>
    </div>
  )
}

/**
 * "Por onde começo?": mostra uma tarefa só, para quando a lista paralisa.
 * "Outra" pula para a próxima sugestão; marcar como feita já traz a seguinte.
 */
function PickOne({ me, today }: { me: Person; today: ISODate }) {
  const data = useHome()
  const [open, setOpen] = useState(false)
  const [skip, setSkip] = useState(0)
  const item = useMemo(() => (open ? pickOne(data, today, me, skip) : null), [open, data, today, me, skip])

  if (!open) {
    return (
      <button
        onClick={() => {
          haptic()
          withTransition(() => {
            setSkip(0)
            setOpen(true)
          })
        }}
        style={{ viewTransitionName: 'pick-one' }}
        className="pop glass mt-2 flex w-full items-center gap-3 rounded-full py-2 pr-5 pl-2 text-left"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/90 dark:bg-white/10">
          <Icon name="target" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted">Mostra uma tarefa só</span>
          <span className="block font-semibold">Por onde começo?</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    )
  }

  return (
    <section aria-label="Por onde começo" style={{ viewTransitionName: 'pick-one' }} className="rise glass mt-2 rounded-[28px] p-3">
      <div className="flex items-center justify-between px-2 pt-1 pb-3">
        <p className="font-semibold">{item ? 'Comece por esta' : 'Nada pendente pra você agora'}</p>
        <button onClick={() => withTransition(() => setOpen(false))} aria-label="Fechar sugestão" className="pop grid size-10 place-items-center rounded-full">
          <Icon name="close" size={18} />
        </button>
      </div>
      {item ? (
        <>
          <ul>
            <TaskRow key={item.occ.key} item={item} me={me} today={today} vt="pick" />
          </ul>
          <button
            onClick={() => {
              haptic()
              withTransition(() => setSkip((n) => n + 1))
            }}
            className="pop mt-2 h-11 w-full rounded-full font-semibold text-muted"
          >
            Outra sugestão
          </button>
        </>
      ) : (
        <p className="px-2 pb-2 text-[15px] text-muted">O que sobrou já está com a outra pessoa ou é do fechamento do dia.</p>
      )}
    </section>
  )
}

/**
 * Puxar para hoje uma tarefa que estava planejada para outro dia (ex.: o
 * fogão era quinta, mas vão limpar hoje). A rotina muda junto: a próxima vez
 * passa a contar a partir de hoje.
 */
function PullToToday({ today }: { today: ISODate }) {
  const data = useHome()
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const items = useMemo(() => (open ? pullCandidates(data, today) : []), [open, data, today])

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  const pull = (c: PullCandidate) => {
    haptic(12)
    dialog.current?.close()
    withTransition(() => {
      if (c.kind === 'pull') actions.pullToToday(c.item.task.id, c.item.occ.dueDate, today)
      else actions.planToday(c.item.occ.key, today)
    })
  }

  return (
    <li>
      <button
        onClick={() => {
          haptic()
          setOpen(true)
        }}
        className="pop flex w-full items-center gap-3 rounded-[26px] py-3 pr-4 pl-2 text-left text-muted ring-1 ring-line ring-inset"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full">
          <Icon name="back" size={20} />
        </span>
        <span className="font-semibold">Puxar tarefa pra hoje</span>
      </button>

      {open && (
        <dialog
          ref={dialog}
          onClose={() => setOpen(false)}
          aria-labelledby="pull-title"
          className="sheet-in m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[32px] bg-[#f7f4ee] p-0 text-ink backdrop:bg-black/35 backdrop:backdrop-blur-sm sm:mx-auto sm:max-w-lg dark:bg-[#2c3b4d]"
        >
          <div className="px-5 pt-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 pt-1">
                <h2 id="pull-title" className="text-[26px] leading-tight font-normal tracking-[-0.02em]">
                  Puxar pra hoje
                </h2>
                <p className="mt-1.5 text-[15px] leading-snug text-muted">
                  A rotina muda junto: a próxima vez passa a contar a partir de hoje. Se era toda quinta e vocês fizerem hoje, volta no mesmo dia da semana que vem.
                </p>
              </div>
              <button onClick={() => dialog.current?.close()} aria-label="Fechar" className="pop glass-btn grid size-12 shrink-0 place-items-center rounded-full">
                <Icon name="close" size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <p className="glass mt-5 rounded-[24px] p-4 text-[15px] text-muted">Nada da rotina para os próximos {PULL_DAYS} dias.</p>
            ) : (
              <ul className="glass mt-5 divide-y divide-line overflow-hidden rounded-[24px]">
                {items.map((c) => (
                  <li key={c.item.occ.key}>
                    <button onClick={() => pull(c)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-black/5 dark:active:bg-white/5">
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug font-semibold">{c.item.task.title}</span>
                        <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-muted">
                          <span>{c.item.task.room}</span>
                          <span>{c.kind === 'pull' ? describeFrequency(c.item.task.frequency) : `Era pra ${relativeDay(c.item.occ.dueDate, today)}`}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-[15px] font-semibold">{relativeDay(c.item.occ.plannedDate, today)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </dialog>
      )}
    </li>
  )
}
