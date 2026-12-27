import { addDays, rangeISO, startOfWeek, weekday, type ISODate } from './dates'
import { buildOccurrences, carriesOver, isClosing, isExtra, isRegular } from './schedule'
import type { HomeData, Person, TaskTemplate } from './types'

/*
 * Conquistas do casal. Tudo sai do histórico que os dois celulares já dividem
 * (tarefas e ocorrências), então não precisa de tabela nova no banco: os dois
 * chegam às mesmas conquistas. Uma vez ganha, a conquista fica guardada no
 * aparelho e não some mais, mesmo que uma tarefa antiga seja apagada.
 *
 * Sequência aqui não é castigo: dia sem nada planejado não quebra, hoje ainda
 * em andamento não quebra, e o app mostra a melhor sequência, não um contador
 * que volta a zero.
 */

export type BadgeCategory = 'inicio' | 'sequencia' | 'constancia' | 'volume' | 'ritmo' | 'casa' | 'dupla' | 'calendario'

export const CATEGORIES: Record<BadgeCategory, { name: string; hint: string }> = {
  inicio: { name: 'Primeiros passos', hint: 'Para começar com o pé direito' },
  sequencia: { name: 'Sequência', hint: 'Dias plenos seguidos. Dia sem tarefa não quebra.' },
  constancia: { name: 'Constância', hint: 'Dias plenos no total, sem pressa' },
  volume: { name: 'Mãos à obra', hint: 'Tarefas feitas pelos dois, somadas' },
  ritmo: { name: 'Ritmo da casa', hint: 'Jeitos diferentes de cuidar da casa' },
  casa: { name: 'Cantos da casa', hint: 'Cada canto com o seu carinho' },
  dupla: { name: 'A dois', hint: 'Só saem com os dois juntos' },
  calendario: { name: 'Calendário', hint: 'Datas, meses e estações' },
}

/**
 * Cantos da casa, reconhecidos pelo nome do cômodo escrito na tarefa. O banheiro
 * também vale pelo título, porque costuma ficar dentro de outro cômodo.
 */
export type Corner = 'cozinha' | 'bichos' | 'nenem' | 'lavanderia' | 'quartos' | 'externa' | 'banheiro'

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export function cornersOf(task: Pick<TaskTemplate, 'room' | 'title'>): Corner[] {
  const room = plain(task.room)
  const out: Corner[] = []
  const baby = /nenem|bebe|crianca/.test(room)
  if (/cozinha|copa/.test(room)) out.push('cozinha')
  if (/cachorr|\bcao\b|\bcaes\b|\bgat[oa]s?\b|\bpets?\b|bicho/.test(room)) out.push('bichos')
  if (baby) out.push('nenem')
  if (/lavander|area de servico/.test(room)) out.push('lavanderia')
  if (!baby && /suite|quarto/.test(room)) out.push('quartos')
  if (/extern|quintal|jardim|varanda|garagem/.test(room)) out.push('externa')
  if (/banheiro|lavabo/.test(`${room} ${plain(task.title)}`)) out.push('banheiro')
  return out
}

/** Qual número do histórico cada conquista acompanha. */
export type Metric =
  | 'tasksDone' // tarefas feitas (qualquer tipo)
  | 'fullDays' // dias plenos no total
  | 'bestStreak' // maior sequência de dias plenos
  | 'closingDays' // dias com o fechamento completo
  | 'duoDays' // dias em que os dois fizeram alguma coisa
  | 'threeRingDays' // dias com os três anéis fechados
  | 'freeWeekends' // semanas com tudo de segunda a sábado feito até sábado
  | 'extrasDone' // tarefas extras feitas
  | 'specialsDone' // tarefas especiais feitas
  | 'lateDone' // tarefas que tinham ficado pra trás e foram feitas
  | 'cornersInWeek' // mais cantos da casa cuidados numa mesma semana
  | `corner:${Corner}` // tarefas feitas naquele canto da casa
  | 'bestDuoStreak' // maior sequência de dias em que os dois fizeram algo
  | 'bigDuoDays' // dias em que cada um fez três ou mais
  | 'sideBySideDays' // dias em que os dois cuidaram do mesmo canto
  | 'duoClosingDays' // fechamentos completos com a mão dos dois
  | 'christmas' // dias 24 e 25/12 com alguma tarefa feita
  | 'newYear' // dias 31/12 e 1º/1 com alguma tarefa feita
  | 'fullMondays' // segundas plenas
  | 'fullSundays' // domingos plenos
  | 'bestMonth' // mais dias plenos num mesmo mês
  | 'seasons' // estações do ano com pelo menos um dia pleno
  | 'activeMonths' // meses diferentes com alguma tarefa feita

/** Metas que guardam o melhor resultado, e não uma soma: como explicar na barra. */
export const BEST_OF: Partial<Record<Metric, string>> = {
  bestStreak: 'melhor sequência até agora',
  bestDuoStreak: 'melhor sequência até agora',
  cornersInWeek: 'melhor semana até agora',
  bestMonth: 'melhor mês até agora',
}

export interface BadgeDef {
  id: string
  name: string
  /** Como ganhar, em uma frase. */
  how: string
  /** Frase de comemoração quando ganham. */
  cheer: string
  category: BadgeCategory
  metric: Metric
  target: number
  /** Número em destaque no desenho (fitinha), quando faz sentido. */
  number?: number
}

export const BADGES: BadgeDef[] = [
  // Primeiros passos
  { id: 'primeiro-raio', name: 'Primeiro raio', category: 'inicio', metric: 'tasksDone', target: 1, how: 'Marquem a primeira tarefa como feita.', cheer: 'O primeiro raio de sol da casa. Começou!' },
  { id: 'dia-pleno', name: 'Dia pleno', category: 'inicio', metric: 'fullDays', target: 1, how: 'Fechem um dia com 100% do Pra hoje e do Fechamento.', cheer: 'Um dia inteirinho em dia. Que sensação boa.' },
  { id: 'boa-noite', name: 'Boa noite', category: 'inicio', metric: 'closingDays', target: 1, how: 'Completem o Fechamento do dia pela primeira vez.', cheer: 'Casa arrumada antes de dormir. Amanhã começa leve.' },
  { id: 'em-dupla', name: 'Em dupla', category: 'inicio', metric: 'duoDays', target: 1, how: 'Os dois fazem pelo menos uma tarefa no mesmo dia.', cheer: 'Time completo. A casa é dos dois.' },
  { id: 'surpresa', name: 'Surpresa resolvida', category: 'inicio', metric: 'extrasDone', target: 1, how: 'Façam a primeira tarefa extra.', cheer: 'Apareceu do nada e já foi. Nada pega vocês de surpresa.' },
  { id: 'mangas', name: 'Mangas arregaçadas', category: 'inicio', metric: 'specialsDone', target: 1, how: 'Façam a primeira tarefa especial (as grandes).', cheer: 'A primeira das grandes. Luva calçada e mão na massa.' },
  { id: 'antes-tarde', name: 'Antes tarde', category: 'inicio', metric: 'lateDone', target: 1, how: 'Façam uma tarefa que tinha ficado pra trás.', cheer: 'Feito é feito, e hoje também é um ótimo dia.' },

  // Sequência
  { id: 'embalo', name: 'Embalo', category: 'sequencia', metric: 'bestStreak', target: 3, number: 3, how: '3 dias plenos seguidos.', cheer: 'Três dias seguidos. Pegaram o embalo!' },
  { id: 'cinco-estrelas', name: 'Cinco estrelas', category: 'sequencia', metric: 'bestStreak', target: 5, number: 5, how: '5 dias plenos seguidos.', cheer: 'Cinco dias seguidos. Atendimento cinco estrelas.' },
  { id: 'semana-redonda', name: 'Semana redonda', category: 'sequencia', metric: 'bestStreak', target: 7, number: 7, how: '7 dias plenos seguidos.', cheer: 'Uma semana inteira redondinha.' },
  { id: 'quinzena', name: 'Quinzena brilhante', category: 'sequencia', metric: 'bestStreak', target: 14, number: 14, how: '14 dias plenos seguidos.', cheer: 'Duas semanas brilhando. Isso já é hábito.' },
  { id: 'no-automatico', name: 'No automático', category: 'sequencia', metric: 'bestStreak', target: 21, number: 21, how: '21 dias plenos seguidos.', cheer: 'Três semanas seguidas. Agora vai no automático.' },
  { id: 'lua-cheia', name: 'Lua cheia', category: 'sequencia', metric: 'bestStreak', target: 30, number: 30, how: '30 dias plenos seguidos.', cheer: 'Um ciclo inteiro da lua com a casa em dia.' },
  { id: 'mare-boa', name: 'Maré boa', category: 'sequencia', metric: 'bestStreak', target: 60, number: 60, how: '60 dias plenos seguidos.', cheer: 'Sessenta dias de vento a favor. Que maré boa.' },
  { id: 'estacao', name: 'Estação', category: 'sequencia', metric: 'bestStreak', target: 90, number: 90, how: '90 dias plenos seguidos.', cheer: 'Uma estação inteira. Vocês são lenda.' },
  { id: 'farol', name: 'Farol', category: 'sequencia', metric: 'bestStreak', target: 180, number: 180, how: '180 dias plenos seguidos.', cheer: 'Quase meio ano sem apagar a luz. Vocês são farol.' },
  { id: 'volta-ao-sol', name: 'Volta ao sol', category: 'sequencia', metric: 'bestStreak', target: 365, number: 365, how: '365 dias plenos seguidos.', cheer: 'A Terra deu uma volta inteira, e a casa em dia o tempo todo.' },

  // Constância
  { id: 'broto', name: 'Broto', category: 'constancia', metric: 'fullDays', target: 10, number: 10, how: '10 dias plenos no total.', cheer: 'Dez dias plenos. O hábito brotou.' },
  { id: 'girassol', name: 'Girassol', category: 'constancia', metric: 'fullDays', target: 25, number: 25, how: '25 dias plenos no total.', cheer: 'Vinte e cinco dias plenos. Sempre virados para o sol.' },
  { id: 'jardim', name: 'Jardim', category: 'constancia', metric: 'fullDays', target: 50, number: 50, how: '50 dias plenos no total.', cheer: 'Cinquenta dias plenos. Já é um jardim.' },
  { id: 'centenario', name: 'Centenário', category: 'constancia', metric: 'fullDays', target: 100, number: 100, how: '100 dias plenos no total.', cheer: 'Cem dias plenos. Árvore de raiz funda.' },
  { id: 'bosque', name: 'Bosque', category: 'constancia', metric: 'fullDays', target: 200, number: 200, how: '200 dias plenos no total.', cheer: 'Duzentos dias plenos. Dá até para passear na sombra.' },
  { id: 'colmeia', name: 'Colmeia', category: 'constancia', metric: 'fullDays', target: 365, number: 365, how: '365 dias plenos no total.', cheer: 'Um ano inteiro em dias plenos. Trabalho doce, feito em equipe.' },

  // Mãos à obra
  { id: 'balde', name: 'Balde cheio', category: 'volume', metric: 'tasksDone', target: 50, number: 50, how: '50 tarefas feitas pelos dois.', cheer: 'Cinquenta tarefas. O balde encheu!' },
  { id: 'espanador', name: 'Poeira no chinelo', category: 'volume', metric: 'tasksDone', target: 100, number: 100, how: '100 tarefas feitas pelos dois.', cheer: 'Cem tarefas. A poeira já sabe quem manda.' },
  { id: 'espuma', name: 'Espuma', category: 'volume', metric: 'tasksDone', target: 250, number: 250, how: '250 tarefas feitas pelos dois.', cheer: 'Duzentas e cinquenta. Bolha de sabão pra todo lado.' },
  { id: 'avental', name: 'Avental de ouro', category: 'volume', metric: 'tasksDone', target: 500, number: 500, how: '500 tarefas feitas pelos dois.', cheer: 'Quinhentas tarefas. Esse avental merece moldura.' },
  { id: 'mil-sois', name: 'Mil sóis', category: 'volume', metric: 'tasksDone', target: 1000, number: 1000, how: '1.000 tarefas feitas pelos dois.', cheer: 'Mil tarefas. Mil sóis nascendo na casa.' },
  { id: 'constelacao', name: 'Constelação', category: 'volume', metric: 'tasksDone', target: 2000, number: 2000, how: '2.000 tarefas feitas pelos dois.', cheer: 'Duas mil tarefas. Dá para ver a casa brilhando lá do céu.' },
  { id: 'taca', name: 'Taça da casa', category: 'volume', metric: 'tasksDone', target: 5000, number: 5000, how: '5.000 tarefas feitas pelos dois.', cheer: 'Cinco mil. A taça é de vocês, e já vem limpa.' },

  // Ritmo da casa
  { id: 'sono-tranquilo', name: 'Sono tranquilo', category: 'ritmo', metric: 'closingDays', target: 30, number: 30, how: 'Completem o Fechamento em 30 dias.', cheer: 'Trinta noites de casa em ordem. Durmam bem.' },
  { id: 'tres-aneis', name: 'Três anéis', category: 'ritmo', metric: 'threeRingDays', target: 1, how: 'Fechem Pra hoje, Fechamento e Extras no mesmo dia.', cheer: 'Os três anéis fechados. Dia de ouro.' },
  { id: 'fim-de-semana', name: 'Fim de semana livre', category: 'ritmo', metric: 'freeWeekends', target: 1, how: 'Terminem até sábado tudo o que era de segunda a sábado.', cheer: 'Fim de semana livre. Era isso que a gente queria.' },
  { id: 'jogo-de-cintura', name: 'Jogo de cintura', category: 'ritmo', metric: 'extrasDone', target: 10, number: 10, how: 'Façam 10 tarefas extras.', cheer: 'Dez imprevistos resolvidos. Que jogo de cintura.' },
  { id: 'cume', name: 'Cume', category: 'ritmo', metric: 'specialsDone', target: 5, number: 5, how: 'Façam 5 tarefas especiais (as grandes).', cheer: 'Cinco tarefas grandes. Vista lá de cima!' },
  { id: 'ceu-estrelado', name: 'Céu estrelado', category: 'ritmo', metric: 'closingDays', target: 100, number: 100, how: 'Completem o Fechamento em 100 dias.', cheer: 'Cem noites de casa em ordem. Apaguem a luz e olhem o céu.' },
  { id: 'medalha', name: 'Dez de ouro', category: 'ritmo', metric: 'threeRingDays', target: 10, number: 10, how: 'Fechem os três anéis em 10 dias.', cheer: 'Dez dias com os três anéis fechados. Medalha no peito.' },
  { id: 'rede', name: 'Rede na varanda', category: 'ritmo', metric: 'freeWeekends', target: 4, number: 4, how: 'Conquistem 4 fins de semana livres.', cheer: 'Quatro fins de semana livres. A rede já tem o formato de vocês.' },
  { id: 'malabarista', name: 'Malabarista', category: 'ritmo', metric: 'extrasDone', target: 50, number: 50, how: 'Façam 50 tarefas extras.', cheer: 'Cinquenta imprevistos no ar e nenhum caiu.' },
  { id: 'cordilheira', name: 'Cordilheira', category: 'ritmo', metric: 'specialsDone', target: 20, number: 20, how: 'Façam 20 tarefas especiais (as grandes).', cheer: 'Vinte das grandes. Já não é um cume, é uma cordilheira.' },

  // Cantos da casa
  { id: 'cozinha', name: 'Cozinha brilhando', category: 'casa', metric: 'corner:cozinha', target: 100, number: 100, how: 'Façam 100 tarefas da cozinha.', cheer: 'Cem vezes cozinha em ordem. Dá até gosto de cozinhar.' },
  { id: 'melhor-amigo', name: 'Melhor amigo', category: 'casa', metric: 'corner:bichos', target: 50, number: 50, how: 'Façam 50 tarefas dos cachorros.', cheer: 'Cinquenta cuidados com quem abana o rabo para vocês.' },
  { id: 'patinho', name: 'Patinho', category: 'casa', metric: 'corner:nenem', target: 100, number: 100, how: 'Façam 100 tarefas do neném.', cheer: 'Cem cuidados com quem mais importa. Quac!' },
  { id: 'varal', name: 'Varal cheio', category: 'casa', metric: 'corner:lavanderia', target: 25, number: 25, how: 'Façam 25 tarefas da lavanderia.', cheer: 'Vinte e cinco vezes roupa em ordem. Cheirinho de sol.' },
  { id: 'cama-de-hotel', name: 'Cama de hotel', category: 'casa', metric: 'corner:quartos', target: 30, number: 30, how: 'Façam 30 tarefas dos quartos.', cheer: 'Trinta cuidados com os quartos. Só falta o chocolate no travesseiro.' },
  { id: 'quintal', name: 'Quintal em flor', category: 'casa', metric: 'corner:externa', target: 10, number: 10, how: 'Façam 10 tarefas da área externa.', cheer: 'Dez cuidados lá fora. O quintal agradece.' },
  { id: 'espelho', name: 'Espelho, espelho meu', category: 'casa', metric: 'corner:banheiro', target: 30, number: 30, how: 'Limpem os banheiros 30 vezes.', cheer: 'Trinta banheiros limpos. Existe casa mais brilhante?' },
  { id: 'volta-pela-casa', name: 'Volta pela casa', category: 'casa', metric: 'cornersInWeek', target: 5, number: 5, how: 'Cuidem de 5 cantos diferentes na mesma semana.', cheer: 'Cinco cantos numa semana só. Nenhum ficou de fora do passeio.' },

  // A dois
  { id: 'toca-aqui', name: 'Toca aqui', category: 'dupla', metric: 'bigDuoDays', target: 1, how: 'Cada um faz pelo menos 3 tarefas no mesmo dia.', cheer: 'Três ou mais de cada lado. Toca aqui!' },
  { id: 'passo-junto', name: 'Passo junto', category: 'dupla', metric: 'bestDuoStreak', target: 7, number: 7, how: 'Os dois fazem alguma tarefa por 7 dias seguidos.', cheer: 'Uma semana inteira no mesmo passo.' },
  { id: 'lado-a-lado', name: 'Lado a lado', category: 'dupla', metric: 'sideBySideDays', target: 5, number: 5, how: 'Em 5 dias, os dois cuidam do mesmo canto da casa.', cheer: 'Cinco dias no mesmo canto. Tarefa com companhia rende mais.' },
  { id: 'boa-noite-a-dois', name: 'Boa noite a dois', category: 'dupla', metric: 'duoClosingDays', target: 10, number: 10, how: 'Completem 10 Fechamentos com a mão dos dois.', cheer: 'Dez noites fechadas a quatro mãos. Bons sonhos.' },
  { id: 'bodas', name: 'Bodas de casa', category: 'dupla', metric: 'duoDays', target: 100, number: 100, how: 'Os dois fazem alguma tarefa em 100 dias.', cheer: 'Cem dias cuidando juntos. Isso também é romance.' },

  // Calendário
  { id: 'natal', name: 'Natal em dia', category: 'calendario', metric: 'christmas', target: 1, how: 'Façam uma tarefa no dia 24 ou 25 de dezembro.', cheer: 'Até no Natal a casa teve carinho. Boas festas!' },
  { id: 'virada', name: 'Virada limpa', category: 'calendario', metric: 'newYear', target: 1, how: 'Façam uma tarefa no dia 31 de dezembro ou 1º de janeiro.', cheer: 'Ano novo, casa em dia. Que venha coisa boa.' },
  { id: 'segunda', name: 'Segunda sem drama', category: 'calendario', metric: 'fullMondays', target: 5, number: 5, how: 'Tenham 5 segundas plenas.', cheer: 'Cinco segundas plenas. Quem tem medo de segunda?' },
  { id: 'domingo', name: 'Domingo leve', category: 'calendario', metric: 'fullSundays', target: 5, number: 5, how: 'Tenham 5 domingos plenos.', cheer: 'Cinco domingos plenos, com tempo de sobra para soltar pipa.' },
  { id: 'mes-dourado', name: 'Mês dourado', category: 'calendario', metric: 'bestMonth', target: 20, number: 20, how: 'Tenham 20 dias plenos no mesmo mês.', cheer: 'Vinte dias plenos num mês só. O pote encheu de sol.' },
  { id: 'quatro-estacoes', name: 'Quatro estações', category: 'calendario', metric: 'seasons', target: 4, how: 'Tenham um dia pleno em cada estação do ano.', cheer: 'Flor, sol, folha e frio. A casa em dia em todas.' },
  { id: 'calendario-cheio', name: 'Calendário cheio', category: 'calendario', metric: 'activeMonths', target: 12, number: 12, how: 'Façam tarefas em 12 meses diferentes.', cheer: 'Doze meses de Dia. Obrigado por cuidarem da casa juntos.' },
]

// ---------- Histórico dia a dia ----------

interface RingCount {
  done: number
  total: number
}

export interface DayStats {
  date: ISODate
  today: RingCount
  closing: RingCount
  extra: RingCount
  tasksDone: number
  extrasDone: number
  specialsDone: number
  /** Feitas neste dia depois da data em que venciam. */
  lateDone: number
  /** Quantas cada um fez. Serve só para ver se foi a dois, nunca para comparar. */
  doers: Map<Person, number>
  closingDoers: Set<Person>
  /** Cantos cuidados: quantas tarefas e quem participou. */
  corners: Map<Corner, { done: number; doers: Set<Person> }>
}

/**
 * Todos os dias do início do app até hoje, numa passada só. Os anéis seguem
 * exatamente a regra de `dayProgress` (testado em badges.test.ts), mas sem
 * recalcular as ocorrências do zero para cada dia.
 */
export function dailyHistory(data: HomeData, today: ISODate): DayStats[] {
  const start = data.settings.startDate
  if (start > today) return []
  const days = rangeISO(start, today)
  const byDate = new Map<ISODate, DayStats>()
  for (const date of days) {
    byDate.set(date, {
      date,
      today: { done: 0, total: 0 },
      closing: { done: 0, total: 0 },
      extra: { done: 0, total: 0 },
      tasksDone: 0,
      extrasDone: 0,
      specialsDone: 0,
      lateDone: 0,
      doers: new Map(),
      closingDoers: new Set(),
      corners: new Map(),
    })
  }

  const map = new Map(data.templates.map((t) => [t.id, t]))
  for (const occ of buildOccurrences(data, start, today)) {
    const task = map.get(occ.templateId)!
    if (occ.skippedBy) continue
    const dates = new Set([occ.plannedDate, occ.doneOn].filter(Boolean) as ISODate[])
    for (const date of dates) {
      const day = byDate.get(date)
      // Fora do intervalo, ou contado num dia antes de a tarefa existir (igual a dayProgress).
      if (!day || occ.dueDate > date) continue
      const doneHere = occ.doneOn === date
      const plannedHere = occ.plannedDate === date
      if (!plannedHere && !carriesOver(task)) continue

      if (isClosing(task)) {
        day.closing.total++
        if (occ.doneBy) day.closing.done++
      } else if (isExtra(task)) {
        day.extra.total++
        if (doneHere) day.extra.done++
      } else if (isRegular(task)) {
        day.today.total++
        if (doneHere) day.today.done++
      }

      if (doneHere && occ.doneBy) {
        day.tasksDone++
        day.doers.set(occ.doneBy, (day.doers.get(occ.doneBy) ?? 0) + 1)
        if (isClosing(task)) day.closingDoers.add(occ.doneBy)
        if (date > occ.dueDate) day.lateDone++
        for (const corner of isExtra(task) ? [] : cornersOf(task)) {
          const c = day.corners.get(corner) ?? { done: 0, doers: new Set<Person>() }
          c.done++
          c.doers.add(occ.doneBy)
          day.corners.set(corner, c)
        }
        if (isExtra(task)) day.extrasDone++
        else if (task.special) day.specialsDone++
      }
    }
  }
  return days.map((d) => byDate.get(d)!)
}

const complete = (r: RingCount) => r.done === r.total

/** Dia pleno: tudo do Pra hoje e do Fechamento feito (e havia algo para fazer). */
export function isFullDay(d: DayStats): boolean {
  return d.today.total + d.closing.total > 0 && complete(d.today) && complete(d.closing)
}

/** Dia que não conta nem quebra a sequência: nada planejado. */
const isNeutral = (d: DayStats) => d.today.total + d.closing.total === 0

/**
 * Semanas com tudo o que estava planejado de segunda a sábado (fora as diárias)
 * feito até o sábado. Devolve a data em que cada uma ficou completa.
 */
export function freeWeekendDates(data: HomeData, today: ISODate): ISODate[] {
  const start = data.settings.startDate
  if (start > today) return []
  const map = new Map(data.templates.map((t) => [t.id, t]))
  const occs = buildOccurrences(data, start, today)
  const out: ISODate[] = []
  for (let monday = startOfWeek(start); monday <= today; monday = addDays(monday, 7)) {
    const saturday = addDays(monday, 5)
    let count = 0
    let lastDone: ISODate = monday
    let ok = true
    for (const occ of occs) {
      const t = map.get(occ.templateId)!
      if (!carriesOver(t) || isExtra(t) || occ.skippedBy) continue
      if (occ.plannedDate < monday || occ.plannedDate > saturday) continue
      count++
      if (!occ.doneBy || !occ.doneOn || occ.doneOn > saturday) {
        ok = false
        break
      }
      if (occ.doneOn > lastDone) lastDone = occ.doneOn
    }
    if (ok && count > 0) out.push(lastDone)
  }
  return out.sort()
}

/** Estação do ano no hemisfério sul, pelas datas aproximadas de virada. */
export function seasonOf(date: ISODate): 'verao' | 'outono' | 'inverno' | 'primavera' {
  const md = date.slice(5)
  if (md >= '12-21' || md < '03-20') return 'verao'
  if (md < '06-21') return 'outono'
  if (md < '09-22') return 'inverno'
  return 'primavera'
}

// ---------- Avaliação ----------

export interface BadgeStatus {
  /** Data em que a meta foi batida pela primeira vez. Sem data = ainda não. */
  earnedOn?: ISODate
  /** Onde estão agora (para a barra de progresso), limitado à meta. */
  value: number
}

export type BadgeResults = Record<string, BadgeStatus>

/**
 * Percorre o histórico em ordem e anota em que dia cada meta foi batida.
 * As sequências usam a melhor de todas, então nunca "desfazem".
 */
export function evaluateBadges(data: HomeData, today: ISODate): BadgeResults {
  const history = dailyHistory(data, today)
  const weekends = freeWeekendDates(data, today)
  const totals: Record<Metric, number> = {
    tasksDone: 0,
    fullDays: 0,
    bestStreak: 0,
    closingDays: 0,
    duoDays: 0,
    threeRingDays: 0,
    freeWeekends: 0,
    extrasDone: 0,
    specialsDone: 0,
    lateDone: 0,
    cornersInWeek: 0,
    'corner:cozinha': 0,
    'corner:bichos': 0,
    'corner:nenem': 0,
    'corner:lavanderia': 0,
    'corner:quartos': 0,
    'corner:externa': 0,
    'corner:banheiro': 0,
    bestDuoStreak: 0,
    bigDuoDays: 0,
    sideBySideDays: 0,
    duoClosingDays: 0,
    christmas: 0,
    newYear: 0,
    fullMondays: 0,
    fullSundays: 0,
    bestMonth: 0,
    seasons: 0,
    activeMonths: 0,
  }
  const results: BadgeResults = Object.fromEntries(BADGES.map((b) => [b.id, { value: 0 }]))
  const check = (date: ISODate) => {
    for (const b of BADGES) {
      const r = results[b.id]
      if (!r.earnedOn && totals[b.metric] >= b.target) r.earnedOn = date
    }
  }

  let streak = 0
  let duoStreak = 0
  const weekCorners = new Set<Corner>()
  const fullByMonth = new Map<string, number>()
  const seasons = new Set<string>()
  const months = new Set<string>()
  let w = 0
  for (const d of history) {
    totals.tasksDone += d.tasksDone
    totals.extrasDone += d.extrasDone
    totals.specialsDone += d.specialsDone
    totals.lateDone += d.lateDone

    if (d.doers.size >= 2) {
      totals.duoDays++
      duoStreak++
      totals.bestDuoStreak = Math.max(totals.bestDuoStreak, duoStreak)
      if ([...d.doers.values()].every((n) => n >= 3)) totals.bigDuoDays++
    } else if (!isNeutral(d) && d.date !== today) {
      duoStreak = 0
    }

    if (weekday(d.date) === 1) weekCorners.clear()
    for (const [corner, c] of d.corners) {
      totals[`corner:${corner}`] += c.done
      weekCorners.add(corner)
    }
    totals.cornersInWeek = Math.max(totals.cornersInWeek, weekCorners.size)
    if ([...d.corners.values()].some((c) => c.doers.size >= 2)) totals.sideBySideDays++

    if (d.tasksDone > 0) {
      const md = d.date.slice(5)
      if (md === '12-24' || md === '12-25') totals.christmas++
      if (md === '12-31' || md === '01-01') totals.newYear++
      months.add(d.date.slice(0, 7))
      totals.activeMonths = months.size
    }

    if (d.closing.total > 0 && complete(d.closing)) {
      totals.closingDays++
      if (d.closingDoers.size >= 2) totals.duoClosingDays++
    }
    if (d.today.total > 0 && d.closing.total > 0 && d.extra.total > 0 && complete(d.today) && complete(d.closing) && complete(d.extra))
      totals.threeRingDays++

    if (isFullDay(d)) {
      totals.fullDays++
      streak++
      totals.bestStreak = Math.max(totals.bestStreak, streak)
      if (weekday(d.date) === 1) totals.fullMondays++
      if (weekday(d.date) === 0) totals.fullSundays++
      const month = d.date.slice(0, 7)
      fullByMonth.set(month, (fullByMonth.get(month) ?? 0) + 1)
      totals.bestMonth = Math.max(totals.bestMonth, fullByMonth.get(month)!)
      seasons.add(seasonOf(d.date))
      totals.seasons = seasons.size
    } else if (!isNeutral(d) && d.date !== today) {
      // Hoje ainda pode virar pleno; só um dia que já passou interrompe.
      streak = 0
    }
    while (w < weekends.length && weekends[w] <= d.date) {
      totals.freeWeekends++
      w++
    }
    check(d.date)
  }

  for (const b of BADGES) results[b.id].value = Math.min(b.target, totals[b.metric])
  return results
}
