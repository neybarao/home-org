import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, vi } from 'vitest'
import { BADGES } from '../lib/badges'
import type { HomeData, Person, TaskTemplate } from '../lib/types'

/*
 * Abre o app inteiro no jsdom, no modo local (sem Supabase), com uma casa
 * pequena e uma data fixa. Os testes mexem na tela como uma pessoa e conferem
 * o que aparece e o que fica salvo.
 */

/** Quinta-feira, 26/11/2026. A semana vai de 23 a 29/11. */
export const TODAY = '2026-11-26'

const QUA = 3
const QUI = 4
const SAB = 6

function task(id: string, title: string, frequency: TaskTemplate['frequency'], extra: Partial<TaskTemplate> = {}): TaskTemplate {
  return { id, title, room: 'Cozinha', frequency, priority: 'normal', special: false, active: true, ...extra }
}

export function house(patch: Partial<HomeData> = {}): HomeData {
  return {
    version: 1,
    templates: [
      task('fogao', 'Limpar o fogão', { kind: 'weekly', weekdays: [QUI] }),
      task('lixo', 'Tirar o lixo', { kind: 'weekly', weekdays: [QUI] }, { owner: 'cleide' }),
      task('roupa', 'Lavar roupa', { kind: 'weekly', weekdays: [QUA] }, { room: 'Lavanderia' }), // atrasada desde ontem
      task('vidros', 'Limpar vidros', { kind: 'weekly', weekdays: [SAB] }), // ainda vai chegar
      task('louca', 'Lavar a louça', { kind: 'daily' }, { closing: true }),
    ],
    occurrences: {},
    settings: { dailyLimit: 4, startDate: '2026-11-23', showSummary: false },
    ...patch,
  }
}

/** O que está salvo no aparelho agora. */
export function saved(): HomeData {
  return JSON.parse(localStorage.getItem('home-org:data')!) as HomeData
}

export const savedTask = (id: string) => saved().templates.find((t) => t.id === id)

interface Options {
  data?: HomeData
  me?: Person | null
  /** Deixa as conquistas aparecerem. Por padrão já foram todas comemoradas. */
  celebrate?: boolean
}

/** Abre o app do zero, como depois de fechar e abrir no celular. */
export async function openApp({ data = house(), me = 'ney', celebrate = false }: Options = {}) {
  localStorage.setItem('home-org:data', JSON.stringify(data))
  if (me) localStorage.setItem('home-org:me', me)
  if (!celebrate) localStorage.setItem('home-org:badges', JSON.stringify({ earned: {}, seen: BADGES.map((b) => b.id) }))
  return startApp()
}

/** Fecha e abre de novo, com o que estiver salvo no aparelho. */
export async function reopenApp() {
  cleanup()
  return startApp()
}

async function startApp() {
  // O store lê o aparelho ao ser importado, então cada abertura importa tudo de novo.
  vi.resetModules()
  const { default: App } = await import('../App')
  const { actions } = await import('../data/store')
  const user = userEvent.setup()
  render(<App />)
  return { user, actions }
}

/** A seção de Hoje ou de Tarefas com este título. */
export function section(title: string) {
  const heading = screen.getByRole('heading', { level: 2, name: new RegExp(`^${title}`) })
  return within(heading.closest('section')!)
}

/** Simula o View Transition do navegador: a mudança entra um instante depois, não na hora. */
export function simulateViewTransitions() {
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => void) => {
      const done = Promise.resolve().then(update)
      return { ready: done, finished: done, updateCallbackDone: done, skipTransition() {} }
    },
  })
  reduceMotion = false
}

let reduceMotion = true

beforeEach(() => {
  localStorage.clear()
  // Só a data é falsa; os temporizadores continuam de verdade.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 26, 10) })
  reduceMotion = true

  // O que o jsdom não tem.
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
  window.matchMedia = (query) =>
    ({ matches: query.includes('prefers-reduced-motion') && reduceMotion, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList
  HTMLDialogElement.prototype.showModal = function () {
    if (this.open) throw new DOMException('A folha já está aberta', 'InvalidStateError')
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.open = false
    // No navegador o evento também chega depois, não na hora.
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'startViewTransition')
})
