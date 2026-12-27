import { useEffect, useRef, useState, type RefObject } from 'react'
import { actions } from '../data/store'
import { WEEKDAYS_SHORT, todayISO } from '../lib/dates'
import { PEOPLE, type Frequency, type Person, type TaskTemplate } from '../lib/types'
import { withTransition } from '../lib/motion'
import { Icon } from './Icon'
import { Sheet, type SheetHandle } from './Sheet'
import { Segmented, Switch } from './ui'

const ORDER = [1, 2, 3, 4, 5, 6, 0] // segunda a domingo

// 'extra' = tarefa de uma vez, só pra hoje (frequência 'once').
type Kind = Exclude<Frequency['kind'], 'once'> | 'extra'

/** Fechar sem querer (toque fora, arrasto) não joga fora o que foi mudado sem perguntar. */
export const confirmDiscard = (dirty: RefObject<boolean>) => !dirty.current || window.confirm('Sair sem salvar as mudanças?')

/** O editor numa folha só dele (aba Tarefas). Nos detalhes, o TaskForm entra na folha que já está aberta. */
export function TaskEditor({ task, rooms, onClose }: { task: TaskTemplate | null; rooms: string[]; onClose: () => void }) {
  const sheet = useRef<SheetHandle>(null)
  const dirty = useRef(false)
  const close = () => sheet.current?.close() ?? Promise.resolve()
  return (
    <Sheet ref={sheet} labelledBy="editor-title" onClose={onClose} canLeave={() => confirmDiscard(dirty)}>
      <TaskForm task={task} rooms={rooms} onDone={() => void close()} close={close} dirty={dirty} />
    </Sheet>
  )
}

export function TaskForm({
  task,
  rooms,
  onDone,
  close,
  dirty,
}: {
  task: TaskTemplate | null
  rooms: string[]
  /** Salvou ou desistiu: volta para onde estava. */
  onDone: () => void
  /** Fecha a folha inteira (ao apagar não há para onde voltar). */
  close: () => Promise<void>
  /** Avisa a folha se há mudança não salva. */
  dirty: RefObject<boolean>
}) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [room, setRoom] = useState(task?.room ?? '')
  const [kind, setKind] = useState<Kind>(task ? (task.frequency.kind === 'once' ? 'extra' : task.frequency.kind) : 'weekly')
  const [weekdays, setWeekdays] = useState<number[]>(
    task?.frequency.kind === 'weekly' ? task.frequency.weekdays : task && 'weekday' in task.frequency ? [task.frequency.weekday] : [1],
  )
  const [week, setWeek] = useState(task?.frequency.kind === 'monthly' ? task.frequency.week : 1)
  const [important, setImportant] = useState(task?.priority === 'alta')
  const [special, setSpecial] = useState(task?.special ?? false)
  const [active, setActive] = useState(task?.active ?? true)
  const [closing, setClosing] = useState(task?.closing ?? false)
  const [owner, setOwner] = useState<Person | ''>(task?.owner ?? '')
  const [note, setNote] = useState(task?.note ?? '')
  const [error, setError] = useState<string | null>(null)

  const fields = JSON.stringify([title, room, kind, weekdays, week, important, special, active, closing, owner, note])
  const [initial] = useState(fields)
  useEffect(() => {
    dirty.current = fields !== initial
    return () => {
      dirty.current = false
    }
  }, [dirty, fields, initial])

  // Os campos mudam com a frequência; os que ficam deslizam até o lugar novo.
  const chooseKind = (k: Kind) =>
    withTransition(() => {
      setKind(k)
      if (k !== 'weekly' && weekdays.length > 1) setWeekdays([weekdays[0]])
    })

  const toggleDay = (d: number) => {
    if (kind === 'weekly') setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]))
    else setWeekdays([d])
  }

  // O aviso empurra os botões, então entra com a mesma animação do resto.
  const fail = (msg: string) => withTransition(() => setError(msg))

  const save = () => {
    if (!title.trim()) return fail('Dê um nome para a tarefa.')
    if (kind === 'extra') {
      withTransition(() => {
        if (task) actions.saveTemplate({ ...task, title: title.trim(), owner: owner || undefined, note: note.trim() || undefined })
        else actions.addExtra(title, todayISO(), owner || undefined, note)
      })
      return onDone()
    }
    if (!room.trim()) return fail('Diga em que parte da casa ela fica.')
    if (kind !== 'daily' && weekdays.length === 0) return fail('Escolha pelo menos um dia da semana.')
    let frequency: Frequency
    if (kind === 'daily') frequency = { kind }
    else if (kind === 'weekly') frequency = { kind, weekdays }
    else if (kind === 'biweekly') {
      // Mesmo dia de antes: mantém a quinzena (que pode ter mudado ao puxar a tarefa).
      const prev = task?.frequency.kind === 'biweekly' && task.frequency.weekday === weekdays[0] ? task.frequency.anchor : undefined
      frequency = prev ? { kind, weekday: weekdays[0], anchor: prev } : { kind, weekday: weekdays[0] }
    } else frequency = { kind, week, weekday: weekdays[0] }
    // Mudanças de dia anteriores continuam valendo para o histórico.
    if (task?.frequency.history?.length) frequency = { ...frequency, history: task.frequency.history }
    withTransition(() => actions.saveTemplate({
      id: task?.id ?? `t-${Date.now().toString(36)}`,
      title: title.trim(),
      room: room.trim(),
      frequency,
      priority: important ? 'alta' : 'normal',
      // Fechamento só existe para diárias e não combina com tarefa especial.
      special: kind === 'daily' && closing ? false : special,
      active,
      closing: kind === 'daily' && closing ? true : undefined,
      owner: owner || undefined,
      note: note.trim() || undefined,
    }))
    onDone()
  }

  const remove = () => {
    if (task && window.confirm(`Apagar "${task.title}"? O histórico dela também some.`)) {
      void close().then(() =>
        withTransition(() => {
          if (task.frequency.kind === 'once') actions.removeExtra(task.id)
          else actions.deleteTemplate(task.id)
        }),
      )
    }
  }

  const field = 'glass mt-2 h-14 w-full rounded-[20px] px-4 text-[16px] text-ink placeholder:text-muted'
  const label = 'px-1 text-[13px] font-medium text-muted'

  return (
    <>
        <div className="flex items-center justify-between">
          <h2 id="editor-title" className="text-[24px] font-normal tracking-[-0.02em]">
            {task ? 'Editar tarefa' : 'Nova tarefa'}
          </h2>
          <button onClick={onDone} aria-label="Fechar" className="pop glass-btn grid size-12 place-items-center rounded-full">
            <Icon name="close" size={20} />
          </button>
        </div>

        <label className="mt-5 block">
          <span className={label}>O que fazer</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={field} placeholder="Ex.: Limpar o fogão" />
        </label>

        <label className="mt-4 block">
          <span className={label}>Nota (opcional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="glass mt-2 w-full resize-none rounded-[20px] px-4 py-3 text-[16px] text-ink placeholder:text-muted"
            placeholder="Detalhes: produto, onde fica, como fazer…"
          />
        </label>

        {kind !== 'extra' && (
        <label data-flip="room" className="mt-4 block">
          <span className={label}>Parte da casa</span>
          <input value={room} onChange={(e) => setRoom(e.target.value)} list="rooms" className={field} placeholder="Ex.: Sala e cozinha" />
          <datalist id="rooms">
            {rooms.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </label>
        )}

        {!(task && kind === 'extra') && (
        <div data-flip="kind" className="mt-5">
          <p className={label}>Com que frequência</p>
          <div className="mt-2">
            <Segmented
              label="Frequência"
              columns={2}
              value={kind}
              onChange={chooseKind}
              options={[
                ['daily', 'Todo dia'],
                ['weekly', 'Toda semana'],
                ['biweekly', 'A cada 15 dias'],
                ['monthly', 'Uma vez por mês'],
                ...(task ? [] : [['extra', 'Só hoje (extra)'] as const]),
              ]}
            />
          </div>
        </div>
        )}

        {kind === 'extra' && (
          <p data-flip="extra-hint" className="mt-2 px-1 text-[13px] text-muted">Aparece em Hoje, conta no dia e fica fora do limite. Não se repete.</p>
        )}

        {kind !== 'daily' && kind !== 'extra' && (
          <div data-flip="days" className="mt-5">
            <p className={label}>{kind === 'weekly' ? 'Em quais dias' : 'Em que dia da semana'}</p>
            <div className="mt-2">
              <Segmented label="Dias da semana" value={weekdays} onChange={toggleDay} options={ORDER.map((d) => [d, WEEKDAYS_SHORT[d]] as const)} />
            </div>
          </div>
        )}

        {kind === 'monthly' && (
          <div data-flip="week" className="mt-5">
            <p className={label}>Qual semana do mês</p>
            <div className="mt-2">
              <Segmented label="Semana do mês" value={week} onChange={setWeek} options={[1, 2, 3, 4, 5].map((w) => [w, w === 5 ? 'Última' : `${w}ª`] as const)} />
            </div>
          </div>
        )}

        <div data-flip="owner" className="mt-5">
          <p className={label}>Quem cuida</p>
          <div className="mt-2">
            <Segmented
              label="Quem cuida"
              value={owner}
              onChange={(o) => withTransition(() => setOwner(o))}
              options={[['', 'Quem pegar'], ...(Object.keys(PEOPLE) as Person[]).map((p) => [p, PEOPLE[p].name] as const)]}
            />
          </div>
          <p className="mt-2 px-1 text-[13px] text-muted">
            {owner ? `Já aparece como de ${PEOPLE[owner].name}. Dá pra passar pro outro no dia, se precisar.` : 'Fica livre. Quem for fazer toca em "Assumir".'}
          </p>
        </div>

        {kind !== 'extra' && (
        <div data-flip="toggles" className="glass mt-5 divide-y divide-line rounded-[24px]">
          <Toggle label="Importante" hint="Vai primeiro quando o dia estiver cheio." checked={important} onChange={setImportant} />
          {kind === 'daily' && (
            <Toggle label="Fechamento do dia" hint="Rotina antes de dormir. Fica fora do limite." checked={closing} onChange={(v) => withTransition(() => setClosing(v))} />
          )}
          {!(kind === 'daily' && closing) && (
            <Toggle label="Tarefa especial" hint="Grande demais para o dia. Fica fora do limite." checked={special} onChange={setSpecial} />
          )}
          {task && <Toggle label="Ativa" hint="Desligue para pausar sem apagar." checked={active} onChange={setActive} />}
        </div>
        )}

        {error && (
          <p role="alert" data-flip="error" className="mt-4 px-1 font-semibold text-late">
            {error}
          </p>
        )}

        <button data-flip="save" onClick={save} className="pop mt-6 h-14 w-full rounded-full bg-solid text-[16px] font-semibold text-on-solid">
          {task ? 'Salvar alterações' : kind === 'extra' ? 'Adicionar em Hoje' : 'Criar tarefa'}
        </button>
        {task && (
          <button data-flip="delete" onClick={remove} className="mt-2 h-12 w-full rounded-full font-semibold text-muted">
            Apagar tarefa
          </button>
        )}
    </>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-4 px-4 py-3.5">
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-[13px] text-muted">{hint}</span>
      </span>
      <Switch checked={checked} onChange={onChange} />
    </label>
  )
}
