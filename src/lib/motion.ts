import { flushSync } from 'react-dom'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Dá para animar por código? Não, se o navegador não tem suporte ou o celular pediu menos movimento. */
export const canAnimate = () => 'animate' in Element.prototype && 'ResizeObserver' in window && !reducedMotion()

/** Curva das folhas e das listas: sai rápido e assenta sem passar do ponto. */
export const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'

const running = new Set<Animation>()

type Box = { el: HTMLElement; x: number; y: number; w: number; h: number }

/** Posição de cada elemento com data-flip, relativa ao [data-flip-root] mais próximo. */
function measure() {
  const boxes = new Map<HTMLElement, Map<string, Box>>()
  for (const root of document.querySelectorAll<HTMLElement>('[data-flip-root]')) {
    const o = root.getBoundingClientRect()
    const found = new Map<string, Box>()
    for (const el of root.querySelectorAll<HTMLElement>('[data-flip]')) {
      // A folha aberta fica dentro da página, mas tem a própria raiz.
      if (el.closest('[data-flip-root]') !== root) continue
      // Um bloco dentro de outro já se move junto com ele.
      if (el.parentElement!.closest('[data-flip]')) continue
      const r = el.getBoundingClientRect()
      found.set(el.dataset.flip!, { el, x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height })
    }
    boxes.set(root, found)
  }
  return boxes
}

/** Cópia do que saiu da lista, só para sumir com um fade no lugar onde estava. */
function fadeOut(root: HTMLElement, { el, x, y, w, h }: Box) {
  const ghost = el.cloneNode(true) as HTMLElement
  ghost.removeAttribute('data-flip')
  ghost.classList.add('flip-ghost')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  Object.assign(ghost.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
  root.append(ghost)
  const a = ghost.animate({ opacity: [1, 0], transform: ['none', 'scale(0.97)'] }, { duration: 160, easing: 'ease-out', fill: 'forwards' })
  a.onfinish = a.oncancel = () => ghost.remove()
}

/**
 * Aplica a mudança e anima a lista se rearrumando: cada elemento com
 * `data-flip` desliza de onde estava para onde foi parar; o que entrou ou saiu
 * aparece ou some com um fade.
 *
 * São os próprios elementos que se movem, e não uma View Transition. Nela o
 * navegador tira "fotos" e desenha as fotos da lista por cima de tudo, então a
 * lista de trás atravessava a folha aberta e a navegação.
 */
export function withTransition(update: () => void) {
  if (!canAnimate()) return update()
  const before = measure()
  flushSync(update)
  running.forEach((a) => a.cancel())
  const after = measure()

  for (const [root, olds] of before) {
    const news = after.get(root)
    if (!news) continue
    for (const [key, now] of news) {
      let old = olds.get(key)
      // Longe demais (ex.: ao trocar o filtro): cruzar a tela inteira confunde, então some e aparece.
      if (old && Math.abs(old.y - now.y) > innerHeight * 0.8) {
        fadeOut(root, old)
        old = undefined
      }
      let a: Animation
      if (!old) {
        a = now.el.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 280, easing: EASE })
      } else {
        const dx = old.x - now.x
        const dy = old.y - now.y
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
        a = now.el.animate({ transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, { duration: 380, easing: EASE })
      }
      running.add(a)
      a.onfinish = a.oncancel = () => running.delete(a)
    }
    for (const [key, old] of olds) if (!news.has(key)) fadeOut(root, old)
  }
}

/** Vibração curta de confirmação (Android). No iPhone o navegador ignora. */
export function haptic(ms = 8) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* ignora */
  }
}

// Guarda onde foi o último toque, para a troca de tema abrir a partir dele.
let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
window.addEventListener('pointerdown', (e) => (lastPointer = { x: e.clientX, y: e.clientY }), { passive: true, capture: true })

/** Troca de tema com um círculo que se abre a partir do toque. */
export function revealTheme(update: () => void) {
  if (!document.startViewTransition || reducedMotion()) return update()
  const { x, y } = lastPointer
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement
  root.classList.add('theme-switch')
  const t = document.startViewTransition(() => flushSync(update))
  t.ready.then(() =>
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
    ),
  )
  t.finished.finally(() => root.classList.remove('theme-switch'))
}
