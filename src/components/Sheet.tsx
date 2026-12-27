import { useEffect, useImperativeHandle, useRef, type MouseEvent, type ReactNode, type Ref } from 'react'
import { canAnimate, EASE } from '../lib/motion'

/** Um pouco mais que os 240ms de .sheet[data-closing], para não cortar o fim da descida. */
const CLOSE_MS = 280

/** Arrastar além disso (ou soltar com impulso) fecha. */
const DRAG_CLOSE = 110
const FLICK = 0.5 // px por ms

export interface SheetHandle {
  /** Desce a folha e só então fecha. Resolve quando ela já saiu da tela. */
  close: () => Promise<void>
}

/**
 * Folha que sobe de baixo. Cuida do movimento para quem usa:
 * - entra e sai deslizando;
 * - quando o conteúdo muda de tamanho, a altura acompanha em vez de pular;
 * - toque fora e arrastar para baixo fecham;
 * - trocar `view` (ex.: detalhes → editar) troca o conteúdo na mesma folha.
 */
export function Sheet({
  ref,
  labelledBy,
  view = 'main',
  onClose,
  onBack,
  canLeave,
  children,
}: {
  ref?: Ref<SheetHandle>
  labelledBy: string
  view?: string
  /** A folha já saiu da tela. */
  onClose: () => void
  /** Se existir, Esc e o voltar do Android voltam uma etapa em vez de fechar. */
  onBack?: () => void
  /** Perguntado antes de fechar por toque fora ou arrasto, que acontecem sem querer. */
  canLeave?: () => boolean
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const closing = useRef<Promise<void> | null>(null)

  /** Onde o dedo ou o mouse encostou: só vale como toque fora se começou fora. */
  const downOutside = useRef(false)

  const close = () =>
    (closing.current ??= new Promise<void>((resolve) => {
      if (dialog.current) dialog.current.dataset.closing = ''
      window.setTimeout(
        () => {
          dialog.current?.close()
          resolve()
        },
        canAnimate() ? CLOSE_MS : 0,
      )
    }))
  useImperativeHandle(ref, () => ({ close }))

  useEffect(() => {
    const d = dialog.current!
    if (!d.open) d.showModal()
    if (!('ResizeObserver' in window)) return
    let height = d.offsetHeight
    let anim: Animation | null = null
    // Roda depois do layout e antes da pintura, então a altura nova nunca aparece de repente.
    const ro = new ResizeObserver(() => {
      const from = anim?.playState === 'running' ? d.offsetHeight : height
      anim?.cancel()
      height = d.offsetHeight
      if (Math.abs(from - height) < 1 || !canAnimate()) return
      anim = d.animate({ height: [`${from}px`, `${height}px`] }, { duration: 360, easing: EASE })
    })
    ro.observe(content.current!)
    return () => ro.disconnect()
  }, [])

  const leave = () => {
    if (canLeave && !canLeave()) return false
    void close()
    return true
  }
  const leaveRef = useRef(leave)
  useEffect(() => {
    leaveRef.current = leave
  })

  // Arrastar para baixo, só com a folha rolada até o topo; senão é rolagem comum.
  // Direto no elemento porque o touchmove do React é passivo e não deixa segurar a rolagem.
  useEffect(() => {
    const d = dialog.current!
    let start: { x: number; y: number } | null = null
    let dragging = false
    let dy = 0
    // Últimos ~100ms do dedo, para medir o impulso sem depender de um movimento só.
    let trail: { y: number; at: number }[] = []

    const onStart = (e: TouchEvent) => {
      start = null
      dragging = false
      const field = (e.target as Element).closest('input, textarea, select')
      if (e.touches.length !== 1 || field || d.scrollTop > 0 || closing.current) return
      const t = e.touches[0]
      if (t.clientY < d.getBoundingClientRect().top) return
      start = { x: t.clientX, y: t.clientY }
      trail = [{ y: t.clientY, at: e.timeStamp }]
      dy = 0
    }
    const onMove = (e: TouchEvent) => {
      if (!start) return
      const t = e.touches[0]
      const my = t.clientY - start.y
      if (!dragging) {
        if (my < 0 || Math.abs(t.clientX - start.x) > Math.abs(my)) {
          start = null
          return
        }
        if (e.cancelable) e.preventDefault()
        if (my < 6) return
        dragging = true
        d.dataset.dragged = ''
        d.dataset.dragging = ''
      }
      if (e.cancelable) e.preventDefault()
      trail = [...trail.filter((p) => e.timeStamp - p.at < 100), { y: t.clientY, at: e.timeStamp }]
      dy = Math.max(0, my - 6)
      d.style.transform = `translateY(${dy}px)`
      d.style.setProperty('--dim', String(Math.max(0, 1 - dy / d.offsetHeight)))
    }
    const release = (e: TouchEvent) => {
      if (!start || !dragging) return
      start = null
      dragging = false
      delete d.dataset.dragging
      const first = trail[0]
      const last = trail[trail.length - 1]
      // Parou o dedo antes de soltar: não é impulso.
      const flick = e.timeStamp - last.at < 80 && last.at > first.at && (last.y - first.y) / (last.at - first.at) > FLICK
      if (e.type === 'touchend' && (dy > DRAG_CLOSE || flick) && leaveRef.current()) return
      d.style.transform = ''
      d.style.removeProperty('--dim')
      if (canAnimate()) d.animate({ transform: [`translateY(${dy}px)`, 'none'] }, { duration: 320, easing: EASE })
    }
    d.addEventListener('touchstart', onStart, { passive: true })
    d.addEventListener('touchmove', onMove, { passive: false })
    d.addEventListener('touchend', release)
    d.addEventListener('touchcancel', release)
    return () => {
      d.removeEventListener('touchstart', onStart)
      d.removeEventListener('touchmove', onMove)
      d.removeEventListener('touchend', release)
      d.removeEventListener('touchcancel', release)
    }
  }, [])

  /** O fundo escurecido faz parte do <dialog>, então o toque nele chega aqui. */
  const isOutside = (e: MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return e.target === e.currentTarget && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)
  }

  // Conteúdo novo começa do topo.
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0
  }, [view])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        if (onBack) onBack()
        else void close()
      }}
      onPointerDown={(e) => {
        downOutside.current = isOutside(e)
      }}
      onClick={(e) => {
        if (downOutside.current && isOutside(e)) leave()
        downOutside.current = false
      }}
      aria-labelledby={labelledBy}
      className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[32px] bg-[var(--bg-top)] p-0 text-ink backdrop:bg-black/35 backdrop:backdrop-blur-sm sm:mx-auto sm:max-w-lg"
    >
      <div ref={content} data-flip-root className="relative">
        <span aria-hidden className="absolute top-2 left-1/2 z-10 h-1 w-9 -translate-x-1/2 rounded-full bg-ink/20" />
        <div key={view} className={`px-5 pt-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] ${view === 'main' ? '' : 'swap-in'}`}>
          {children}
        </div>
      </div>
    </dialog>
  )
}
