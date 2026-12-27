// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { house, openApp, reopenApp, saved, savedTask, section, TODAY } from './test/app'

const goTo = (user: Awaited<ReturnType<typeof openApp>>['user'], tab: string) =>
  user.click(within(screen.getByRole('navigation', { name: 'Seções' })).getByRole('button', { name: tab }))

describe('abrir o app', () => {
  it('na primeira vez pergunta quem está usando e lembra a resposta', async () => {
    const { user } = await openApp({ me: null })
    await user.click(screen.getByRole('button', { name: 'Cleidi' }))
    expect(screen.getByLabelText('Usando como Cleidi')).toBeTruthy()

    await reopenApp()
    expect(screen.getByLabelText('Usando como Cleidi')).toBeTruthy()
  })

  it('o que foi marcado continua lá depois de fechar e abrir', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' }))
    await reopenApp()
    expect(screen.getByRole('button', { name: 'Desmarcar: Limpar o fogão' })).toBeTruthy()
  })

  it('navega pelas quatro abas', async () => {
    const { user } = await openApp()
    for (const [tab, title] of [
      ['Progresso', 'Progresso'],
      ['Tarefas', 'Tarefas'],
      ['Ajustes', 'Ajustes'],
      ['Hoje', 'Quinta'],
    ]) {
      await goTo(user, tab)
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy()
    }
  })

  it('a primeira tarefa feita mostra a conquista uma vez só', async () => {
    const { user } = await openApp({ celebrate: true })
    await user.click(screen.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' }))
    const dialog = await screen.findByRole('dialog', {}, { timeout: 3000 })
    expect(within(dialog).getByText(/^Nova conquista/)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: /^(Que bom!|Ver depois na galeria)$/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await reopenApp()
    await new Promise((r) => setTimeout(r, 900)) // a comemoração espera 700 ms para abrir
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Hoje', () => {
  it('separa atrasadas, de hoje e fechamento', async () => {
    await openApp()
    expect(section('Ficou pra trás').getByText('Lavar roupa')).toBeTruthy()
    expect(section('Pra hoje').getByText('Limpar o fogão')).toBeTruthy()
    expect(section('Pra hoje').getByText('Tirar o lixo')).toBeTruthy()
    expect(section('Fechamento do dia').getByText('Lavar a louça')).toBeTruthy()
    expect(screen.queryByText('Limpar vidros')).toBeNull()
  })

  it('assumir, soltar e pegar do outro direto na lista', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: 'Assumir: Limpar o fogão' }))
    await user.click(screen.getByRole('button', { name: 'Você assumiu. Toque para soltar: Limpar o fogão' }))
    expect(screen.getByRole('button', { name: 'Assumir: Limpar o fogão' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Cleidi assumiu. Toque para pegar pra você: Tirar o lixo' }))
    expect(screen.getByRole('button', { name: 'Você assumiu. Toque para soltar: Tirar o lixo' })).toBeTruthy()
  })

  it('completar tudo mostra que o dia acabou e atualiza o filtro', async () => {
    const { user } = await openApp()
    expect(screen.getByRole('tab', { name: 'Pra hoje: 3 tarefas faltando' })).toBeTruthy()
    for (const title of ['Lavar roupa', 'Limpar o fogão', 'Tirar o lixo']) {
      await user.click(screen.getByRole('button', { name: `Marcar como feita: ${title}` }))
    }
    expect(screen.getByText('Tudo feito por hoje.')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Pra hoje: 0 tarefas faltando' })).toBeTruthy()
    expect(screen.queryByText('Fechamento feito.')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Marcar como feita: Lavar a louça' }))
    expect(screen.getByText('Fechamento feito.')).toBeTruthy()
  })

  it('tirar do dia não muda a rotina e dá para voltar', async () => {
    const { user } = await openApp()
    const before = savedTask('fogao')
    await user.click(screen.getByRole('button', { name: 'Tirar do dia: Limpar o fogão' }))
    expect(screen.getByText('Pulada por Ney')).toBeTruthy()
    expect(savedTask('fogao')).toEqual(before)
    await user.click(screen.getByRole('button', { name: 'Desfazer pulo: Limpar o fogão' }))
    expect(screen.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' })).toBeTruthy()
  })

  it('filtra por tipo de tarefa', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('tab', { name: /^Fechamento/ }))
    expect(screen.getByText('Lavar a louça')).toBeTruthy()
    expect(screen.queryByText('Limpar o fogão')).toBeNull()
    await user.click(screen.getByRole('tab', { name: /^Todas/ }))
    expect(screen.getByText('Limpar o fogão')).toBeTruthy()
  })

  it('cria e apaga uma tarefa extra', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: 'Adicionar tarefa extra' }))
    await user.type(screen.getByRole('textbox', { name: 'Tarefa extra' }), 'Lavar o edredom')
    await user.click(within(screen.getByRole('group', { name: 'Quem faz' })).getByRole('button', { name: 'Cleidi' }))
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(section('Extras').getByText('Lavar o edredom')).toBeTruthy()
    expect(saved().templates.at(-1)).toMatchObject({ title: 'Lavar o edredom', owner: 'cleide', frequency: { kind: 'once', date: TODAY } })

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Apagar: Lavar o edredom' }))
    expect(screen.queryByText('Lavar o edredom')).toBeNull()
  })

  it('com tarefa demais, reorganizar passa o excesso pra frente', async () => {
    const data = house()
    const { user } = await openApp({ data: { ...data, settings: { ...data.settings, dailyLimit: 1 } } })
    expect(screen.getByText('Tem mais tarefa do que o combinado')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Reorganizar assim' }))
    expect(screen.getByRole('status').textContent).toContain('1 tarefa foi reorganizada.')
    expect(screen.queryByText('Tem mais tarefa do que o combinado')).toBeNull()
    expect(Object.values(saved().occurrences).filter((o) => o.plannedDate && o.plannedDate > TODAY)).toHaveLength(1)
  })

  it('"Por onde começo?" sugere uma, troca e segue depois de completar', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: /Por onde começo\?/ }))
    const pick = within(screen.getByRole('region', { name: 'Por onde começo' }))
    expect(pick.getByText('Lavar roupa')).toBeTruthy() // a mais antiga
    await user.click(pick.getByRole('button', { name: 'Outra sugestão' }))
    expect(pick.getByText('Limpar o fogão')).toBeTruthy()
    await user.click(pick.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' }))
    expect(pick.getByText('Lavar roupa')).toBeTruthy()
  })
})

describe('Tarefas', () => {
  it('criar confere o que falta e depois salva', async () => {
    const { user } = await openApp()
    await goTo(user, 'Tarefas')
    await user.click(screen.getByRole('button', { name: 'Nova tarefa' }))
    const editor = within(await screen.findByRole('dialog', { name: 'Nova tarefa' }))

    await user.click(editor.getByRole('button', { name: 'Criar tarefa' }))
    expect(editor.getByRole('alert').textContent).toBe('Dê um nome para a tarefa.')
    await user.type(editor.getByLabelText('O que fazer'), 'Regar as plantas')
    await user.click(editor.getByRole('button', { name: 'Criar tarefa' }))
    expect(editor.getByRole('alert').textContent).toBe('Diga em que parte da casa ela fica.')
    await user.type(editor.getByLabelText('Parte da casa'), 'Varanda')
    await user.click(editor.getByRole('button', { name: 'seg' })) // desmarca o único dia
    await user.click(editor.getByRole('button', { name: 'Criar tarefa' }))
    expect(editor.getByRole('alert').textContent).toBe('Escolha pelo menos um dia da semana.')
    await user.click(editor.getByRole('button', { name: 'ter' }))
    await user.click(editor.getByRole('button', { name: 'qui' }))
    await user.click(editor.getByRole('button', { name: 'Criar tarefa' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(section('Varanda').getByText('Terça e quinta')).toBeTruthy()
    await goTo(user, 'Hoje')
    expect(section('Pra hoje').getByText('Regar as plantas')).toBeTruthy()
  })

  it('pausar tira de Hoje sem apagar', async () => {
    const { user } = await openApp()
    await goTo(user, 'Tarefas')
    await user.click(screen.getByRole('button', { name: /^Limpar o fogão/ }))
    const editor = within(await screen.findByRole('dialog', { name: 'Editar tarefa' }))
    await user.click(editor.getByRole('switch', { name: /^Ativa/ }))
    await user.click(editor.getByRole('button', { name: 'Salvar alterações' }))
    expect(screen.getByText('Pausada')).toBeTruthy()
    await goTo(user, 'Hoje')
    expect(screen.queryByText('Limpar o fogão')).toBeNull()
  })
})

describe('Ajustes', () => {
  it('muda limite, resumo, pessoa e tema', async () => {
    const { user } = await openApp()
    await goTo(user, 'Ajustes')
    await user.click(screen.getByRole('button', { name: 'Aumentar' }))
    await user.click(screen.getByRole('switch', { name: /^Resumo do dia/ }))
    await user.click(screen.getByRole('button', { name: 'Escuro' }))
    await user.click(screen.getByRole('button', { name: 'Cleidi' }))
    expect(saved().settings).toMatchObject({ dailyLimit: 5, showSummary: true })
    expect(document.documentElement.dataset.theme).toBe('dark')

    await goTo(user, 'Hoje')
    expect(screen.getByText('0 de 3 tarefas do dia feitas.')).toBeTruthy()
    expect(screen.getByLabelText('Usando como Cleidi')).toBeTruthy()
  })

  it('começar do zero só apaga o histórico, e só depois de confirmar', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' }))
    await goTo(user, 'Ajustes')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: 'Começar do zero a partir de hoje' }))
    expect(Object.keys(saved().occurrences)).toHaveLength(1)

    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Começar do zero a partir de hoje' }))
    expect(saved().occurrences).toEqual({})
    expect(saved().settings.startDate).toBe(TODAY)
    expect(saved().templates).toHaveLength(5)
  })
})

describe('Progresso', () => {
  it('separa o que foi feito hoje do que ainda falta', async () => {
    const { user } = await openApp()
    await user.click(screen.getByRole('button', { name: 'Marcar como feita: Limpar o fogão' }))
    await goTo(user, 'Progresso')
    const done = section('Feito hoje')
    expect(done.getByText('Limpar o fogão')).toBeTruthy()
    expect(done.getByText('Feita por Ney')).toBeTruthy()
    expect(done.queryByText('Tirar o lixo')).toBeNull()
    expect(section('Ainda falta').getByText('Tirar o lixo')).toBeTruthy()
  })
})
