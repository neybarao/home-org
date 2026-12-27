import { useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { TaskEditor } from '../components/TaskEditor'
import { Card, SectionTitle } from '../components/ui'
import { useHome } from '../data/store'
import { describeFrequency, isClosing, isExtra } from '../lib/schedule'
import { PEOPLE, type TaskTemplate } from '../lib/types'

export function HouseScreen() {
  const data = useHome()
  const [editing, setEditing] = useState<TaskTemplate | 'new' | null>(null)

  const rooms = useMemo(() => {
    const groups = new Map<string, TaskTemplate[]>()
    // Tarefas extras (de uma vez) ficam só em Hoje.
    for (const t of data.templates.filter((x) => !isExtra(x))) groups.set(t.room, [...(groups.get(t.room) ?? []), t])
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
  }, [data.templates])

  return (
    <div>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[2.125rem] leading-none font-light tracking-[-0.03em] text-ink">Tarefas</h1>
        <button onClick={() => setEditing('new')} aria-label="Nova tarefa" className="pop glass-edge grid size-11 place-items-center rounded-full bg-solid text-on-solid">
          <Icon name="plus" size={20} />
        </button>
      </header>
      <p className="mt-3 px-1 text-[15px] text-muted">
        Começou com uma sugestão de rotina. Toquem numa tarefa para mudar o dia, a frequência ou a prioridade.
      </p>

      {rooms.map(([room, tasks]) => (
        <section key={room} data-flip={`room-${room}`} className="mt-7">
          <SectionTitle>{room}</SectionTitle>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {tasks.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setEditing(t)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left active:bg-black/5 dark:active:bg-white/5">
                    <span className="min-w-0 flex-1">
                      <span className={`block leading-snug ${t.active ? 'font-semibold' : 'text-muted line-through'}`}>{t.title}</span>
                      <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-muted">
                        <span>{describeFrequency(t.frequency)}</span>
                        {t.priority === 'alta' && <span className="text-ink">Importante</span>}
                        {t.special && <span className="text-ink">Especial</span>}
                        {isClosing(t) && <span className="text-ink">Fechamento do dia</span>}
                        {t.owner && <span>Com {PEOPLE[t.owner].name}</span>}
                        {!t.active && <span>Pausada</span>}
                      </span>
                    </span>
                    <span className="text-muted">
                      <Icon name="chevron" size={18} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}

      {editing && <TaskEditor task={editing === 'new' ? null : editing} rooms={rooms.map(([r]) => r)} onClose={() => setEditing(null)} />}
    </div>
  )
}
