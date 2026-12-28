import { addDays, daysBetween, endOfWeek, rangeISO, startOfWeek, weekOfMonth, weekday, type ISODate } from './dates.ts'
import type { BaseFrequency, Frequency, HomeData, Move, Occurrence, OccurrenceState, Person, ScheduleChange, TaskTemplate } from './types.ts'

const BIWEEKLY_ANCHOR = '2026-01-05' // uma segunda-feira qualquer, só para definir semanas pares e ímpares

export function occursOn(frequency: Frequency, date: ISODate): boolean {
  // Antes de uma mudança de dia, vale a rotina antiga (lista em ordem de data).
  const freq: BaseFrequency = frequency.history?.find((h) => date < h.until)?.frequency ?? frequency
  const wd = weekday(date)
  switch (freq.kind) {
    case 'daily':
      return true
    case 'weekly':
      return freq.weekdays.includes(wd)
    case 'biweekly': {
      if (wd !== freq.weekday) return false
      const anchor = startOfWeek(freq.anchor ?? BIWEEKLY_ANCHOR)
      const weeks = Math.floor(daysBetween(anchor, startOfWeek(date)) / 7)
      return Math.abs(weeks) % 2 === 0
    }
    case 'monthly':
      if (wd !== freq.weekday) return false
      // 5 = o último do mês (tem mês com quatro, tem mês com cinco).
      return freq.week >= 5 ? addDays(date, 7).slice(5, 7) !== date.slice(5, 7) : weekOfMonth(date) === freq.week
    case 'once':
      return date === freq.date
  }
}

/** Ainda por fazer: nem feita, nem pulada. */
export function isOpen(s: OccurrenceState): boolean {
  return !s.doneBy && !s.skippedBy
}

/** Tarefa extra: de uma vez só, criada direto em Hoje. Conta no dia, mas fora do limite e da reorganização. */
export function isExtra(t: TaskTemplate): boolean {
  return t.frequency.kind === 'once'
}

/** Tarefas diárias não acumulam: a de hoje substitui a de ontem. */
export function carriesOver(t: TaskTemplate): boolean {
  return t.frequency.kind !== 'daily'
}

/** Fechamento do dia: só vale para diárias. */
export function isClosing(t: TaskTemplate): boolean {
  return !!t.closing && t.frequency.kind === 'daily'
}

/** Entra no limite do dia: nem especial, nem fechamento. */
export function isRegular(t: TaskTemplate): boolean {
  return !t.special && !isClosing(t)
}

export function occurrenceKey(templateId: string, dueDate: ISODate) {
  return `${templateId}@${dueDate}`
}

export function buildOccurrences(data: HomeData, from: ISODate, to: ISODate): Occurrence[] {
  const out: Occurrence[] = []
  const start = from < data.settings.startDate ? data.settings.startDate : from
  if (start > to) return out
  const templates = data.templates.filter((t) => t.active)
  for (const date of rangeISO(start, to)) {
    for (const t of templates) {
      if (!occursOn(t.frequency, date)) continue
      const key = occurrenceKey(t.id, date)
      const state = data.occurrences[key] ?? {}
      // Sem ninguém ter mexido, a tarefa já nasce com o dono. null = soltaram de propósito.
      const claimedBy = state.claimedBy === undefined ? t.owner : (state.claimedBy ?? undefined)
      out.push({ ...state, claimedBy, key, templateId: t.id, dueDate: date, plannedDate: state.plannedDate ?? date })
    }
  }
  return out
}

export interface DayItem {
  occ: Occurrence
  task: TaskTemplate
}

export interface DayView {
  /** Planejadas para hoje (pendentes e feitas). */
  today: DayItem[]
  /** De dias anteriores, ainda não feitas. */
  overdue: DayItem[]
}

const byPriority = (a: DayItem, b: DayItem) =>
  (a.task.priority === 'alta' ? 0 : 1) - (b.task.priority === 'alta' ? 0 : 1) ||
  a.occ.plannedDate.localeCompare(b.occ.plannedDate) ||
  a.task.title.localeCompare(b.task.title)

export function dayView(data: HomeData, today: ISODate): DayView {
  const map = new Map(data.templates.map((t) => [t.id, t]))
  // Puxar para hoje muda a rotina (a ocorrência nasce hoje), então basta olhar do início até hoje.
  const occs = buildOccurrences(data, data.settings.startDate, today)
  const todayItems: DayItem[] = []
  const overdue: DayItem[] = []
  for (const occ of occs) {
    const task = map.get(occ.templateId)!
    if (occ.doneOn === today || occ.skippedOn === today || (occ.plannedDate === today && isOpen(occ))) {
      todayItems.push({ occ, task })
    } else if (isOpen(occ) && !occ.clearedOn && occ.plannedDate < today && carriesOver(task)) {
      overdue.push({ occ, task })
    }
  }
  return { today: todayItems.sort(byPriority), overdue: overdue.sort(byPriority) }
}

/**
 * Atrasadas da rotina que dá para tirar da lista de Hoje: elas voltam na próxima vez.
 * Extra fica de fora, porque é de uma vez só e sumiria sem ter sido feita.
 */
export function clearableOverdue(data: HomeData, today: ISODate): DayItem[] {
  return dayView(data, today).overdue.filter((i) => !isExtra(i.task))
}

/** Quantas tarefas regulares (não especiais) estão planejadas para cada dia. */
export function loadByDay(data: HomeData, days: ISODate[]): Map<ISODate, number> {
  const load = new Map(days.map((d) => [d, 0]))
  if (days.length === 0) return load
  const map = new Map(data.templates.map((t) => [t.id, t]))
  for (const occ of buildOccurrences(data, data.settings.startDate, days[days.length - 1])) {
    if (!isOpen(occ) || !load.has(occ.plannedDate)) continue
    const t = map.get(occ.templateId)!
    if (!isRegular(t) || isExtra(t)) continue
    load.set(occ.plannedDate, load.get(occ.plannedDate)! + 1)
  }
  return load
}

/**
 * Dias que podem receber tarefas: o resto desta semana, de segunda a sábado.
 * O domingo fica livre. Se não sobrar dia na semana, vai para a próxima.
 */
export function destinationDays(today: ISODate): ISODate[] {
  const notSunday = (d: ISODate) => weekday(d) !== 0
  const rest = rangeISO(addDays(today, 1), endOfWeek(today)).filter(notSunday)
  if (rest.length > 0) return rest
  const nextMonday = addDays(endOfWeek(today), 1)
  return rangeISO(nextMonday, endOfWeek(nextMonday)).filter(notSunday)
}

export interface Suggestion {
  capacity: number
  pending: number
  keep: DayItem[]
  moves: (Move & { item: DayItem })[]
}

/**
 * Quando há mais tarefas do que o combinado para hoje, sugere quais ficam
 * (prioridade alta e as mais antigas primeiro) e espalha o resto pelos dias
 * menos carregados. Diárias, especiais, fechamento e tarefas assumidas não se movem.
 * O dono padrão não prende a tarefa: ela pode ir para outro dia e continua dele.
 */
export function suggestRedistribution(data: HomeData, today: ISODate, solo: boolean): Suggestion | null {
  const view = dayView(data, today)
  const capacity = data.settings.dailyLimit * (solo ? 1 : 2)
  // Tarefa extra entra na contagem do dia, mas não no limite combinado nem na reorganização.
  const pending = [...view.overdue, ...view.today].filter((i) => isOpen(i.occ) && isRegular(i.task) && !isExtra(i.task))
  if (pending.length <= capacity) return null

  const claimedOnPurpose = (i: DayItem) => !!data.occurrences[i.occ.key]?.claimedBy
  const fixed = pending.filter((i) => !carriesOver(i.task) || claimedOnPurpose(i))
  const movable = pending.filter((i) => !fixed.includes(i)).sort(byPriority)
  const keepCount = Math.max(0, capacity - fixed.length)
  const keep = [...fixed, ...movable.slice(0, keepCount)]
  const toMove = movable.slice(keepCount)
  if (toMove.length === 0) return null

  const days = destinationDays(today)
  const load = loadByDay(data, days)
  const moves = toMove.map((item) => {
    let best = days[0]
    for (const d of days) if (load.get(d)! < load.get(best)!) best = d
    load.set(best, load.get(best)! + 1)
    return { key: item.occ.key, to: best, item }
  })
  return { capacity, pending: pending.length, keep, moves }
}

/**
 * "Por onde começo?": uma tarefa só. Primeiro as que já são suas, depois as
 * livres; entre elas, importantes e mais antigas primeiro. As do outro ficam
 * de fora. `skip` pula sugestões já recusadas e volta ao começo no fim da fila.
 */
export function pickOne(data: HomeData, today: ISODate, me: Person, skip = 0): DayItem | null {
  const view = dayView(data, today)
  const pending = [...view.overdue, ...view.today].filter(
    (i) => isOpen(i.occ) && isRegular(i.task) && (!i.occ.claimedBy || i.occ.claimedBy === me),
  )
  if (pending.length === 0) return null
  const mineFirst = (a: DayItem, b: DayItem) => (a.occ.claimedBy === me ? 0 : 1) - (b.occ.claimedBy === me ? 0 : 1) || byPriority(a, b)
  pending.sort(mineFirst)
  return pending[skip % pending.length]
}

export function describeFrequency(f: Frequency): string {
  const names = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  switch (f.kind) {
    case 'daily':
      return 'Todo dia'
    case 'weekly': {
      const days = [...f.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => names[d])
      if (days.length === 1) return `Toda ${days[0]}`.replace('Toda sábado', 'Todo sábado').replace('Toda domingo', 'Todo domingo')
      return `${days.slice(0, -1).join(', ')} e ${days[days.length - 1]}`.replace(/^./, (c) => c.toUpperCase())
    }
    case 'biweekly':
      return `A cada 15 dias, ${names[f.weekday]}`
    case 'monthly':
      return f.week >= 5 ? `Último ${names[f.weekday]} do mês` : `${f.week}º ${names[f.weekday]} do mês`
    case 'once':
      return 'Uma vez só'
  }
}

// ---------- Puxar para hoje e mudar o dia da rotina ----------

/** Quantos dias para frente dá para puxar uma tarefa. */
export const PULL_DAYS = 14

function stripHistory(f: Frequency): BaseFrequency {
  const { history: _h, ...rest } = f
  return rest as BaseFrequency
}

/**
 * A mesma rotina, mas caindo em `to` no lugar de `from`. Semanal troca o dia
 * da semana; quinzenal e mensal passam a contar a partir de `to`.
 * Retorna null quando não muda nada (diária, extra ou já cai em `to`).
 */
export function shiftFrequency(f: Frequency, from: ISODate, to: ISODate): BaseFrequency | null {
  const cur = stripHistory(f)
  if (cur.kind === 'daily' || cur.kind === 'once' || occursOn(cur, to)) return null
  const wdFrom = weekday(from)
  const wdTo = weekday(to)
  switch (cur.kind) {
    case 'weekly': {
      const weekdays = cur.weekdays.includes(wdFrom) ? cur.weekdays.map((d) => (d === wdFrom ? wdTo : d)) : [...cur.weekdays, wdTo]
      return { kind: 'weekly', weekdays }
    }
    case 'biweekly':
      return { kind: 'biweekly', weekday: wdTo, anchor: to }
    case 'monthly': {
      const week = weekOfMonth(to)
      // 4ª semana que também é a última vira "último", para não pular mês.
      const last = addDays(to, 7).slice(5, 7) !== to.slice(5, 7)
      return { kind: 'monthly', weekday: wdTo, week: last ? 5 : week }
    }
  }
}

/**
 * Muda o dia da rotina: a tarefa que caía em `from` passa a cair em `to`, e as
 * próximas seguem a partir dele. Antes de `until` continua valendo a rotina antiga.
 */
export function reschedule(
  t: TaskTemplate,
  from: ISODate,
  to: ISODate,
  until: ISODate,
  reason: ScheduleChange['reason'],
  key: string,
): TaskTemplate | null {
  const next = shiftFrequency(t.frequency, from, to)
  if (!next) return null
  const history = (t.frequency.history ?? []).filter((h) => h.until < until)
  const change: ScheduleChange = { until, frequency: stripHistory(t.frequency), reason, key, from }
  return { ...t, frequency: { ...next, history: [...history, change] } }
}

/** Desfaz a última mudança de dia, se foi esta ocorrência que causou. */
export function undoReschedule(t: TaskTemplate, key: string, reason: ScheduleChange['reason']): TaskTemplate | null {
  const history = t.frequency.history ?? []
  const last = history[history.length - 1]
  if (!last || last.key !== key || last.reason !== reason) return null
  const rest = history.slice(0, -1)
  return { ...t, frequency: rest.length ? { ...last.frequency, history: rest } : { ...last.frequency } }
}

/** Se esta ocorrência foi puxada para o dia dela, de que dia ela veio. */
export function pulledFrom(t: TaskTemplate, key: string): ISODate | undefined {
  const history = t.frequency.history ?? []
  const last = history[history.length - 1]
  return last && last.reason === 'pull' && last.key === key ? last.from : undefined
}

export interface PullCandidate {
  item: DayItem
  /** 'pull' muda o dia da rotina; 'move' só traz de volta uma tarefa que tinha sido passada pra frente. */
  kind: 'pull' | 'move'
}

/**
 * O que dá para puxar para hoje: a próxima vez de cada tarefa da rotina nos
 * próximos dias, e as atrasadas que a reorganização tinha passado pra frente.
 * Diárias, extras e tarefas que já estão em Hoje ficam de fora.
 */
export function pullCandidates(data: HomeData, today: ISODate): PullCandidate[] {
  const map = new Map(data.templates.map((t) => [t.id, t]))
  const view = dayView(data, today)
  const busy = new Set([...view.today, ...view.overdue].filter((i) => isOpen(i.occ)).map((i) => i.task.id))
  const out: PullCandidate[] = []

  // Já venceram, mas foram passadas para um dia que ainda não chegou.
  for (const occ of buildOccurrences(data, data.settings.startDate, today)) {
    const task = map.get(occ.templateId)!
    if (!isOpen(occ) || occ.plannedDate <= today || !carriesOver(task) || isExtra(task)) continue
    out.push({ item: { occ, task }, kind: 'move' })
    busy.add(task.id)
  }

  const seen = new Set<string>()
  for (const occ of buildOccurrences(data, addDays(today, 1), addDays(today, PULL_DAYS))) {
    const task = map.get(occ.templateId)!
    if (busy.has(task.id) || seen.has(task.id) || !carriesOver(task) || isExtra(task) || !isOpen(occ)) continue
    seen.add(task.id)
    if (!shiftFrequency(task.frequency, occ.dueDate, today)) continue
    out.push({ item: { occ, task }, kind: 'pull' })
  }
  return out.sort((a, b) => a.item.occ.plannedDate.localeCompare(b.item.occ.plannedDate) || a.item.task.title.localeCompare(b.item.task.title))
}
