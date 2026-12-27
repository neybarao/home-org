import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { canAnimate, EASE } from '../lib/motion'

/** Um pouco mais que os 240ms de .sheet[data-closing], para não cortar o fim da descida. */
const CLOSE_MS = 280

export interface SheetHandle {
  /** Desce a folha e só então fecha. Resolve quando ela já saiu da tela. */
  close: () => Promise<void>
}

/**
 * Folha que sobe de baixo. Cuida do movimento para quem usa:
 * - entra e sai deslizando;
 * - quando o conteúdo muda de tamanho, a altura acompanha em vez de pular;
 * - trocar `view` (ex.: detalhes → editar) troca o conteúdo na mesma folha.
 */
export function Sheet({
  ref,
  labelledBy,
  view = 'main',
  onClose,
  onBack,
  children,
}: {
  ref?: Ref<SheetHandle>
  labelledBy: string
  view?: string
  /** A folha já saiu da tela. */
  onClose: () => void
  /** Se existir, Esc e o voltar do Android voltam uma etapa em vez de fechar. */
  onBack?: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const closing = useRef<Promise<void> | null>(null)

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
      aria-labelledby={labelledBy}
      className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[32px] bg-[var(--bg-top)] p-0 text-ink backdrop:bg-black/35 backdrop:backdrop-blur-sm sm:mx-auto sm:max-w-lg"
    >
      <div ref={content} data-flip-root className="relative">
        <div key={view} className={`px-5 pt-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] ${view === 'main' ? '' : 'swap-in'}`}>
          {children}
        </div>
      </div>
    </dialog>
  )
}
