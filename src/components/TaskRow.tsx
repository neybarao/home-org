import { useRef, useState } from 'react'
import { actions } from '../data/store'
import { haptic, withTransition } from '../lib/motion'
import { relativeDay, type ISODate } from '../lib/dates'
import { isClosing, isExtra, pulledFrom, type DayItem } from '../lib/schedule'
import { PEOPLE, type Person } from '../lib/types'
import { Icon } from './Icon'
import { useOpenDetail } from './TaskDetail'
import { Avatar } from './ui'

let lastTouch = { key: '', at: -Infinity }

/** Um bloco por tarefa. A tarefa que é sua ganha a cor de destaque. */
export function TaskRow({ item, me, today }: { item: DayItem; me: Person; today: ISODate }) {
  const { occ, task } = item
  const skipped = !occ.doneBy && !!occ.skippedBy
  const done = !!occ.doneBy
  const closed = done || skipped
  const mine = !closed && occ.claimedBy === me
  const late = !closed && occ.plannedDate < today
  const moved = occ.plannedDate !== occ.dueDate
  // Só anima a tarefa que foi tocada, nunca a lista inteira ao abrir a tela.
  // Ao ser feita ela muda de grupo e é montada de novo, por isso a memória fora do componente.
  const touched = useRef(lastTouch.key === occ.key && performance.now() - lastTouch.at < 400)
  const touch = () => {
    touched.current = true
    lastTouch = { key: occ.key, at: performance.now() }
  }
  const openDetail = useOpenDetail()
  const anim = (cls: string) => (touched.current ? cls : '')

  const pulled = pulledFrom(task, occ.key)
  let when: string | null = null
  if (late) when = `Era pra ${relativeDay(occ.dueDate, today)}`
  else if (moved && !closed) when = `Veio de ${relativeDay(occ.dueDate, today)}`
  else if (pulled && !closed) when = `Puxada de ${relativeDay(pulled, today)}`
  if (skipped) when = `Pulada por ${PEOPLE[occ.skippedBy!].name}`

  // Deslizar para a esquerda tira a tarefa só do dia (a rotina continua igual).
  // Pulada: volta pro dia. Extra: apaga (ela só existe nesse dia). Feita e fechamento não deslizam.
  let swipe: { label: string; run: () => void } | null = null
  if (skipped) swipe = { label: 'Voltar pro dia', run: () => actions.toggleSkip(occ.key, me, today) }
  else if (!done && isExtra(task)) {
    swipe = {
      label: 'Apagar',
      run: () => {
        if (window.confirm(`Apagar a tarefa extra "${task.title}"?`)) actions.removeExtra(task.id)
      },
    }
  } else if (!done && !isClosing(task)) swipe = { label: 'Tirar do dia', run: () => actions.toggleSkip(occ.key, me, today) }
  const drag = useSwipe(swipe && (() => withTransition(swipe.run)))

  return (
    <li
      data-flip={`t-${occ.key}`}
      style={{ touchAction: swipe ? 'pan-y' : undefined }}
      className="relative"
      {...drag.handlers}
    >
      {drag.dx < 0 && swipe && (
        <div
          aria-hidden
          className={`absolute inset-y-0 right-0 flex items-center justify-end gap-2 overflow-hidden rounded-[26px] pr-5 font-semibold whitespace-nowrap ${skipped ? 'bg-solid text-on-solid' : 'bg-late text-white'}`}
          // Só a parte descoberta, com um respiro: o bloco é translúcido e não pode mostrar o vermelho por trás.
          style={{ width: Math.max(0, -drag.dx - 8), opacity: Math.min(1, -drag.dx / SWIPE_AT) }}
        >
          <span className={`transition-transform duration-150 ${drag.armed ? 'scale-110' : 'scale-90'}`}>
            <Icon name={skipped ? 'back' : isExtra(task) ? 'close' : 'skip'} size={20} />
          </span>
          {swipe.label}
        </div>
      )}
      <div
        style={
          swipe
            ? {
                transform: drag.dx ? `translateX(${drag.dx}px)` : undefined,
                // Soltou: volta ao lugar com a mesma transição de cor do bloco.
                transition: drag.dragging ? 'none' : 'transform 220ms ease-out, background-color 280ms ease-out, box-shadow 280ms ease-out, opacity 280ms',
              }
            : undefined
        }
        className={`task relative flex items-center gap-3 rounded-[26px] py-3 pr-3 pl-2 ${
          mine ? 'bg-mine text-on-mine shadow-[0_8px_24px_rgb(255_177_98/0.25)] dark:border dark:border-accent/40 dark:shadow-none' : 'glass'
        } ${closed && !drag.dx ? 'opacity-70' : ''}`}
      >
      {skipped ? (
        <button
          onClick={() => withTransition(() => actions.toggleSkip(occ.key, me, today))}
          aria-label={`Desfazer pulo: ${task.title}`}
          className="pop grid size-12 shrink-0 place-items-center rounded-full"
        >
          <span className="grid size-10 place-items-center rounded-full bg-black/[0.06] text-muted dark:bg-white/10">
            <Icon name="skip" size={18} />
          </span>
        </button>
      ) : (
      <button
        onClick={() => {
          touch()
          if (!done) haptic(12)
          withTransition(() => actions.toggleDone(occ.key, me, today, occ.claimedBy))
        }}
        aria-pressed={done}
        aria-label={done ? `Desmarcar: ${task.title}` : `Marcar como feita: ${task.title}`}
        className="pop relative grid size-12 shrink-0 place-items-center rounded-full"
      >
        {done && touched.current && <span key="ring" className="done-ring pointer-events-none absolute inset-1 rounded-full bg-solid" aria-hidden />}
        <span
          key={done ? 'done' : 'todo'}
          className={`grid size-10 place-items-center rounded-full ${done ? anim('done-pop ') : ''}${
            done
              ? 'bg-solid text-on-solid'
              : mine
                ? 'bg-white/80 ring-[1.5px] ring-ink/40 dark:bg-white/10 dark:ring-white/45'
                : 'bg-white/80 ring-[1.5px] ring-ink/30 dark:bg-white/[0.06] dark:ring-white/35'
          }`}
        >
          {done && (
            <span className={anim('check-draw')}>
              <Icon name="check" size={18} />
            </span>
          )}
        </span>
      </button>
      )}

      <button
        type="button"
        onClick={() => openDetail({ templateId: task.id, dueDate: occ.dueDate })}
        aria-label={`Ver detalhes: ${task.title}`}
        className="min-w-0 flex-1 text-left"
      >
        <p className={`text-[16px] leading-snug ${done ? 'text-muted line-through decoration-1' : skipped ? 'text-muted' : 'font-semibold'}`}>{task.title}</p>
        {task.note && !closed && (
          <p className={`mt-0.5 line-clamp-2 text-[14px] leading-snug whitespace-pre-line ${mine ? 'opacity-80' : 'text-ink/75'}`}>{task.note}</p>
        )}
        <p className={`mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] ${mine ? 'opacity-70' : 'text-muted'}`}>
          {task.priority === 'alta' && !closed && <span className={mine ? '' : 'text-ink'}>Importante</span>}
          <span>{task.room}</span>
          {when && <span className={late ? (mine ? 'font-semibold' : 'font-semibold text-late') : ''}>{when}</span>}
        </p>
      </button>

      {skipped ? null : done ? (
        <span className={`${anim('chip-in')} flex items-center gap-1.5 text-[13px] text-muted`}>
          <Avatar person={occ.doneBy!} size={26} />
          <span className="sr-only">Feita por {PEOPLE[occ.doneBy!].name}</span>
        </span>
      ) : (
        <ClaimButton
          claimedBy={occ.claimedBy}
          me={me}
          title={task.title}
          animate={touched.current}
          onClick={() => {
            touch()
            haptic()
            withTransition(() => actions.claim(occ.key, me, occ.claimedBy))
          }}
        />
      )}
      </div>
      {swipe && (
        <button type="button" onClick={() => withTransition(swipe.run)} className="sr-only">
          {swipe.label}: {task.title}
        </button>
      )}
    </li>
  )
}

/** Quanto precisa arrastar para valer. */
const SWIPE_AT = 140

/**
 * Arrastar a linha para a esquerda. Só começa quando o gesto é claramente
 * horizontal, para não brigar com a rolagem nem com o puxar para atualizar.
 */
function useSwipe(onCommit: (() => void) | null) {
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; y: number; id: number; mode: 'idle' | 'swipe' | 'scroll' } | null>(null)
  const justSwiped = useRef(false)
  const armed = dx <= -SWIPE_AT

  const end = (commit: boolean) => {
    const s = start.current
    start.current = null
    if (!s || s.mode !== 'swipe') return
    setDragging(false)
    setDx(0)
    if (commit && armed) {
      haptic(12)
      onCommit?.()
    }
  }

  if (!onCommit) return { dx: 0, dragging: false, armed: false, handlers: {} }
  return {
    dx,
    dragging,
    armed,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, mode: 'idle' }
        justSwiped.current = false
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const s = start.current
        if (!s || s.id !== e.pointerId) return
        const mx = e.clientX - s.x
        const my = e.clientY - s.y
        if (s.mode === 'idle') {
          if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) s.mode = 'scroll'
          else if (mx < -10 && Math.abs(mx) > Math.abs(my) * 1.5) {
            s.mode = 'swipe'
            justSwiped.current = true
            setDragging(true)
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              /* sem captura, segue arrastando do mesmo jeito */
            }
          }
          return
        }
        if (s.mode !== 'swipe') return
        // Passou do ponto: fica mais pesado de arrastar.
        const raw = Math.min(0, mx + 10)
        const next = raw < -SWIPE_AT ? -SWIPE_AT + (raw + SWIPE_AT) * 0.35 : raw
        if ((next <= -SWIPE_AT) !== (dx <= -SWIPE_AT)) haptic()
        setDx(next)
      },
      onPointerUp: () => end(true),
      onPointerCancel: () => end(false),
      // Depois de arrastar, o soltar não vale como toque nos botões da linha.
      onClickCapture: (e: React.MouseEvent) => {
        if (!justSwiped.current) return
        justSwiped.current = false
        e.stopPropagation()
        e.preventDefault()
      },
    },
  }
}

function ClaimButton({
  claimedBy,
  me,
  onClick,
  title,
  animate,
}: {
  claimedBy?: Person
  me: Person
  onClick: () => void
  title: string
  animate: boolean
}) {
  const base = `pop flex h-10 shrink-0 items-center justify-center rounded-full text-[14px] ${animate ? 'chip-in' : ''}`
  if (!claimedBy) {
    return (
      <button key="free" onClick={onClick} aria-label={`Assumir: ${title}`} className={`${base} bg-white/80 px-4 font-medium text-ink ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10`}>
        Assumir
      </button>
    )
  }
  if (claimedBy === me) {
    return (
      <button key="mine" onClick={onClick} aria-label={`Você assumiu. Toque para soltar: ${title}`} className={`${base} bg-solid px-4 font-semibold text-on-solid`}>
        Comigo
      </button>
    )
  }
  return (
    <button
      key="other"
      onClick={onClick}
      aria-label={`${PEOPLE[claimedBy].name} assumiu. Toque para pegar pra você: ${title}`}
      className={`${base} gap-1.5 bg-white/80 pr-3.5 pl-1 font-medium ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10`}
    >
      <Avatar person={claimedBy} size={30} />
      {PEOPLE[claimedBy].name}
    </button>
  )
}
