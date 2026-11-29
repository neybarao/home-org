import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { buildOccurrences, dayView, occursOn, pullCandidates, pulledFrom, reschedule, shiftFrequency, undoReschedule } from './schedule'
import { emptyData } from './seed'
import type { TaskTemplate } from './types'

const SUN = '2026-11-29'
const THU_BEFORE = '2026-11-26'
const THU_AFTER = '2026-12-03'
const NEXT_SUN = '2026-12-06'

const fogao: TaskTemplate = {
  id: 'fogao',
  title: 'Limpar o fogão',
  room: 'Cozinha',
  frequency: { kind: 'weekly', weekdays: [4] },
  priority: 'normal',
  special: false,
  active: true,
}

describe('fazer em outro dia muda a rotina', () => {
  it('quinta atrasada feita no domingo: a próxima vem no domingo seguinte', () => {
    const t = reschedule(fogao, THU_BEFORE, SUN, addDays(SUN, 1), 'done', `fogao@${THU_BEFORE}`)!
    expect(occursOn(t.frequency, THU_BEFORE)).toBe(true) // histórico continua
    expect(occursOn(t.frequency, SUN)).toBe(false) // não nasce outra hoje
    expect(occursOn(t.frequency, THU_AFTER)).toBe(false)
    expect(occursOn(t.frequency, NEXT_SUN)).toBe(true)
  })

  it('desmarcar desfaz a mudança', () => {
    const key = `fogao@${THU_BEFORE}`
    const t = reschedule(fogao, THU_BEFORE, SUN, addDays(SUN, 1), 'done', key)!
    expect(undoReschedule(t, key, 'done')!.frequency).toEqual(fogao.frequency)
    expect(undoReschedule(t, 'outra@2026-11-26', 'done')).toBeNull()
  })

  it('feita no próprio dia não muda nada', () => {
    expect(reschedule(fogao, THU_BEFORE, THU_BEFORE, addDays(THU_BEFORE, 1), 'done', 'x')).toBeNull()
  })
})

describe('puxar para hoje', () => {
  const data = () => {
    const d = emptyData(SUN)
    d.templates = [fogao]
    return d
  }

  it('lista a próxima quinta e, ao puxar, a tarefa nasce hoje', () => {
    const d = data()
    const cands = pullCandidates(d, SUN)
    expect(cands.map((c) => [c.item.task.id, c.item.occ.dueDate, c.kind])).toEqual([['fogao', THU_AFTER, 'pull']])

    const key = `fogao@${SUN}`
    const t = reschedule(fogao, THU_AFTER, SUN, SUN, 'pull', key)!
    d.templates = [t]
    expect(dayView(d, SUN).today.map((i) => i.occ.key)).toEqual([key])
    expect(occursOn(t.frequency, THU_BEFORE)).toBe(true)
    expect(occursOn(t.frequency, THU_AFTER)).toBe(false)
    expect(occursOn(t.frequency, NEXT_SUN)).toBe(true)
    expect(pulledFrom(t, key)).toBe(THU_AFTER)
    // Já está em Hoje: não aparece de novo para puxar.
    expect(pullCandidates(d, SUN)).toEqual([])
    // Devolver volta para quinta.
    expect(undoReschedule(t, key, 'pull')!.frequency).toEqual(fogao.frequency)
  })

  it('não lista diárias nem o que já está atrasado em Hoje', () => {
    const d = emptyData(SUN)
    d.settings.startDate = '2026-11-23'
    d.templates = [fogao, { ...fogao, id: 'coco', frequency: { kind: 'daily' } }]
    expect(pullCandidates(d, SUN)).toEqual([])
  })

  it('traz de volta atrasada que tinha sido passada pra frente', () => {
    const d = emptyData(SUN)
    d.settings.startDate = '2026-11-23'
    d.templates = [fogao]
    d.occurrences[`fogao@${THU_BEFORE}`] = { plannedDate: '2026-12-01' }
    const cands = pullCandidates(d, SUN)
    expect(cands.map((c) => [c.item.occ.key, c.kind])).toEqual([[`fogao@${THU_BEFORE}`, 'move']])
  })

  it('o histórico de antes não muda', () => {
    const d = emptyData(SUN)
    d.settings.startDate = '2026-11-01'
    d.templates = [fogao]
    const before = buildOccurrences(d, '2026-11-01', addDays(SUN, -1)).map((o) => o.key)
    d.templates = [reschedule(fogao, THU_AFTER, SUN, SUN, 'pull', `fogao@${SUN}`)!]
    expect(buildOccurrences(d, '2026-11-01', addDays(SUN, -1)).map((o) => o.key)).toEqual(before)
  })
})

describe('outras frequências', () => {
  it('semanal de dois dias troca só o dia puxado', () => {
    expect(shiftFrequency({ kind: 'weekly', weekdays: [1, 4] }, '2026-11-30', SUN)).toEqual({ kind: 'weekly', weekdays: [0, 4] })
  })

  it('quinzenal passa a contar de hoje', () => {
    const f = shiftFrequency({ kind: 'biweekly', weekday: 2 }, '2026-12-01', SUN)!
    expect(occursOn(f, SUN)).toBe(true)
    expect(occursOn(f, NEXT_SUN)).toBe(false)
    expect(occursOn(f, addDays(SUN, 14))).toBe(true)
  })

  it('mensal no fim do mês vira "último"', () => {
    const f = shiftFrequency({ kind: 'monthly', week: 1, weekday: 6 }, '2026-12-05', SUN)!
    expect(f).toEqual({ kind: 'monthly', week: 5, weekday: 0 })
    expect(occursOn(f, SUN)).toBe(true)
    expect(occursOn(f, '2026-12-27')).toBe(true) // dezembro tem 4 domingos depois do dia 6
    expect(occursOn(f, '2026-12-20')).toBe(false)
  })
})
