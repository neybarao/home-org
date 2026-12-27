import { describe, expect, it } from 'vitest'
import { BADGES, cornersOf, dailyHistory, evaluateBadges, freeWeekendDates, seasonOf } from './badges'
import { addDays, rangeISO } from './dates'
import { dayProgress } from './progress'
import { buildOccurrences } from './schedule'
import { demoData, emptyData } from './seed'
import type { HomeData } from './types'

const MONDAY = '2026-11-09'

function withPast(start: string, today: string): HomeData {
  const d = emptyData(today)
  d.settings.startDate = start
  return d
}

/** Marca como feito tudo o que vence nos dias dados, no próprio dia. */
function doAll(d: HomeData, from: string, to: string, who: 'ney' | 'cleide' = 'ney') {
  for (const occ of buildOccurrences(d, from, to)) d.occurrences[occ.key] = { doneBy: who, doneOn: occ.dueDate }
}

describe('histórico', () => {
  it('dá os mesmos anéis que a tela de Progresso', () => {
    const today = '2026-11-26'
    const d = demoData(today)
    // Uma tarefa adiada e uma pulada, para cobrir os casos especiais.
    const [a, b] = buildOccurrences(d, d.settings.startDate, today).filter((o) => o.templateId === 'fogao' || o.templateId === 'roupa')
    d.occurrences[a.key] = { plannedDate: addDays(a.dueDate, 1), doneBy: 'ney', doneOn: addDays(a.dueDate, 2) }
    d.occurrences[b.key] = { skippedBy: 'cleide', skippedOn: b.dueDate }
    const history = dailyHistory(d, today)
    for (const day of history) {
      const p = dayProgress(d, day.date, today)
      expect([day.date, day.today, day.closing, day.extra]).toEqual([p.date, p.today, p.closing, p.extra])
    }
  })
})

describe('conquistas', () => {
  it('sem nada feito, nenhuma conquista', () => {
    const r = evaluateBadges(withPast(MONDAY, MONDAY), MONDAY)
    expect(BADGES.filter((b) => r[b.id].earnedOn)).toHaveLength(0)
  })

  it('primeira tarefa e dia pleno, com a data certa', () => {
    const d = withPast(MONDAY, '2026-11-11')
    d.occurrences['coco@2026-11-10'] = { doneBy: 'ney', doneOn: '2026-11-10' }
    doAll(d, '2026-11-11', '2026-11-11')
    const r = evaluateBadges(d, '2026-11-11')
    expect(r['primeiro-raio'].earnedOn).toBe('2026-11-10')
    expect(r['dia-pleno'].earnedOn).toBe('2026-11-11')
    expect(r['boa-noite'].earnedOn).toBe('2026-11-11')
    expect(r['em-dupla'].earnedOn).toBeUndefined()
  })

  it('em dupla quando os dois fazem algo no mesmo dia', () => {
    const d = withPast(MONDAY, MONDAY)
    d.occurrences['coco@2026-11-09'] = { doneBy: 'ney', doneOn: MONDAY }
    d.occurrences['louca@2026-11-09'] = { doneBy: 'cleide', doneOn: MONDAY }
    expect(evaluateBadges(d, MONDAY)['em-dupla'].earnedOn).toBe(MONDAY)
  })

  it('sequência: hoje em andamento não quebra; dia que passou quebra; a melhor fica', () => {
    const today = '2026-11-14'
    const d = withPast(MONDAY, today)
    doAll(d, MONDAY, '2026-11-11') // seg a qua plenos
    doAll(d, '2026-11-13', '2026-11-13') // quinta falhou, sexta plena
    const r = evaluateBadges(d, today)
    expect(r['embalo'].earnedOn).toBe('2026-11-11')
    expect(r['semana-redonda'].value).toBe(3)
  })

  it('dia sem nada planejado não quebra a sequência', () => {
    const today = '2026-11-11'
    const d = withPast(MONDAY, today)
    doAll(d, MONDAY, MONDAY)
    // Terça sem nenhuma tarefa ativa naquele dia: desliga tudo e marca só as de seg e qua.
    for (const occ of buildOccurrences(d, '2026-11-10', '2026-11-10')) d.occurrences[occ.key] = { skippedBy: 'ney', skippedOn: '2026-11-10' }
    // Fechamento não dá pra pular pela tela, mas aqui serve para zerar o dia.
    doAll(d, today, today)
    expect(evaluateBadges(d, today)['embalo'].value).toBe(2)
  })

  it('fim de semana livre: tudo de segunda a sábado feito até sábado', () => {
    const saturday = '2026-11-14'
    const d = withPast(MONDAY, saturday)
    expect(freeWeekendDates(d, saturday)).toHaveLength(0)
    for (const occ of buildOccurrences(d, MONDAY, saturday)) d.occurrences[occ.key] = { doneBy: 'cleide', doneOn: occ.dueDate }
    expect(freeWeekendDates(d, saturday)).toEqual([saturday])
    expect(evaluateBadges(d, saturday)['fim-de-semana'].earnedOn).toBe(saturday)
  })

  it('progresso das metas grandes fica limitado à meta', () => {
    const today = addDays(MONDAY, 13)
    const d = withPast(MONDAY, today)
    doAll(d, MONDAY, today)
    const r = evaluateBadges(d, today)
    expect(r['quinzena'].earnedOn).toBe(today)
    expect(r['lua-cheia'].value).toBe(14)
    expect(r['primeiro-raio'].value).toBe(1)
    expect(rangeISO(MONDAY, today)).toHaveLength(14)
  })

  it('ids únicos', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
    expect(BADGES).toHaveLength(60)
  })
})

describe('cantos da casa', () => {
  const corners = (room: string, title = 'x') => cornersOf({ room, title })

  it('reconhece o canto pelo cômodo, com ou sem acento', () => {
    expect(corners('Sala e cozinha')).toEqual(['cozinha'])
    expect(corners('Cachorros')).toEqual(['bichos'])
    expect(corners('Quarto do neném')).toEqual(['nenem'])
    expect(corners('SUÍTE')).toEqual(['quartos'])
    expect(corners('Área externa', 'Limpar o banheiro externo')).toEqual(['externa', 'banheiro'])
    expect(corners('Tapetes')).toEqual([])
  })

  it('soma por canto e conta os cantos diferentes da semana', () => {
    const sunday = '2026-11-15'
    const d = withPast(MONDAY, sunday)
    doAll(d, MONDAY, sunday)
    const r = evaluateBadges(d, sunday)
    // Seg: neném, bichos, cozinha, quartos, banheiro e lavanderia já no primeiro dia.
    expect(r['volta-pela-casa'].earnedOn).toBe(MONDAY)
    expect(r['espelho'].value).toBe(3)
    expect(r['varal'].value).toBe(3)
  })

  it('os cantos da semana recomeçam na segunda', () => {
    const next = addDays(MONDAY, 7)
    const d = withPast(MONDAY, next)
    d.occurrences['coco@2026-11-15'] = { doneBy: 'ney', doneOn: '2026-11-15' }
    d.occurrences[`louca@${next}`] = { doneBy: 'ney', doneOn: next }
    expect(evaluateBadges(d, next)['volta-pela-casa'].value).toBe(1)
  })
})

describe('a dois', () => {
  it('um só fazendo tudo não ganha nenhuma', () => {
    const today = addDays(MONDAY, 20)
    const d = withPast(MONDAY, today)
    doAll(d, MONDAY, today)
    const r = evaluateBadges(d, today)
    for (const b of BADGES.filter((x) => x.category === 'dupla')) expect([b.id, r[b.id].value]).toEqual([b.id, 0])
  })

  it('toca aqui pede três de cada um; lado a lado, o mesmo canto; e o fechamento, os dois', () => {
    const d = withPast(MONDAY, MONDAY)
    doAll(d, MONDAY, MONDAY)
    for (const id of ['louca', 'coco']) d.occurrences[`${id}@${MONDAY}`] = { doneBy: 'cleide', doneOn: MONDAY }
    let r = evaluateBadges(d, MONDAY)
    expect(r['toca-aqui'].value).toBe(0)
    expect(r['lado-a-lado'].value).toBe(1) // louça e brinquedos, na cozinha
    expect(r['boa-noite-a-dois'].value).toBe(1)
    d.occurrences[`mochila@${MONDAY}`] = { doneBy: 'cleide', doneOn: MONDAY }
    r = evaluateBadges(d, MONDAY)
    expect(r['toca-aqui'].earnedOn).toBe(MONDAY)
  })

  it('sequência a dois quebra num dia de um só, e a melhor fica', () => {
    const today = addDays(MONDAY, 4)
    const d = withPast(MONDAY, today)
    for (const [i, both] of [true, true, true, false, true].entries()) {
      const date = addDays(MONDAY, i)
      d.occurrences[`coco@${date}`] = { doneBy: 'ney', doneOn: date }
      if (both) d.occurrences[`louca@${date}`] = { doneBy: 'cleide', doneOn: date }
    }
    expect(evaluateBadges(d, today)['passo-junto'].value).toBe(3)
  })
})

describe('calendário', () => {
  it('Natal e virada, com a data certa', () => {
    const d = withPast('2026-12-20', '2027-01-02')
    for (const date of ['2026-12-25', '2027-01-01']) d.occurrences[`coco@${date}`] = { doneBy: 'ney', doneOn: date }
    const r = evaluateBadges(d, '2027-01-02')
    expect(r['natal'].earnedOn).toBe('2026-12-25')
    expect(r['virada'].earnedOn).toBe('2027-01-01')
    expect(r['calendario-cheio'].value).toBe(2)
  })

  it('estações do hemisfério sul', () => {
    expect(['2026-12-27', '2027-03-19', '2027-04-10', '2027-07-01', '2027-10-05'].map(seasonOf)).toEqual(['verao', 'verao', 'outono', 'inverno', 'primavera'])
  })

  it('segundas, domingos e o melhor mês contam só dias plenos', () => {
    const today = '2026-12-06' // domingo
    const d = withPast(MONDAY, today)
    doAll(d, MONDAY, today)
    delete d.occurrences['coco@2026-11-16'] // uma segunda incompleta
    const r = evaluateBadges(d, today)
    expect(r['segunda'].value).toBe(3)
    expect(r['domingo'].value).toBe(4)
    expect(r['mes-dourado'].earnedOn).toBe('2026-11-29')
  })
})

describe('primeiros passos da segunda leva', () => {
  it('tarefa que ficou pra trás conta quando é feita depois', () => {
    const d = withPast(MONDAY, '2026-11-11')
    d.occurrences[`roupa@${MONDAY}`] = { doneBy: 'ney', doneOn: '2026-11-11' }
    expect(evaluateBadges(d, '2026-11-11')['antes-tarde'].earnedOn).toBe('2026-11-11')
    d.occurrences[`roupa@${MONDAY}`] = { doneBy: 'ney', doneOn: MONDAY }
    expect(evaluateBadges(d, '2026-11-11')['antes-tarde'].earnedOn).toBeUndefined()
  })

  it('primeira especial e primeira extra', () => {
    const saturday = '2026-12-05' // 1º sábado: dia da grama
    const d = withPast(saturday, saturday)
    d.templates.push({ id: 'edredom', title: 'Lavar o edredom', room: 'Extra', frequency: { kind: 'once', date: saturday }, priority: 'normal', special: false, active: true })
    d.occurrences[`grama@${saturday}`] = { doneBy: 'ney', doneOn: saturday }
    d.occurrences[`edredom@${saturday}`] = { doneBy: 'cleide', doneOn: saturday }
    const r = evaluateBadges(d, saturday)
    expect(r['mangas'].earnedOn).toBe(saturday)
    expect(r['surpresa'].earnedOn).toBe(saturday)
  })
})
