// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { house, openApp, saved, savedTask, section, simulateViewTransitions, TODAY } from '../test/app'

type User = Awaited<ReturnType<typeof openApp>>['user']

/** Abre os detalhes de uma tarefa a partir de Hoje. */
async function openDetail(user: User, title: string) {
  await user.click(screen.getAllByRole('button', { name: `Ver detalhes: ${title}` })[0])
  return screen.findByRole<HTMLDialogElement>('dialog', { name: title })
}

/** Valor de uma linha dos detalhes (Quando, Agora com…). */
const row = (sheet: HTMLElement, label: string) => within(sheet).queryByText(label, { selector: 'dt' })?.nextElementSibling?.textContent
const button = (sheet: HTMLElement, name: string | RegExp) => within(sheet).getByRole('button', { name })
const noSheet = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

// Com e sem View Transition a folha tem que se comportar igual.
describe.each([
  ['sem animação', () => {}],
  ['com View Transition', simulateViewTransitions],
])('bottom sheets (%s)', (_, prepare) => {
  const open = async (...args: Parameters<typeof openApp>) => {
    prepare()
    return openApp(...args)
  }

  describe('detalhes', () => {
    it('completar e desmarcar atualiza a mesma folha, sem fechar nem abrir de novo', async () => {
      const { user } = await open()
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
      const sheet = await openDetail(user, 'Limpar o fogão')

      await user.click(button(sheet, 'Marcar como feita'))
      await waitFor(() => expect(row(sheet, 'Feita por')).toContain('Ney'))
      expect(row(sheet, 'Quando')).toBe('Feita hoje')
      expect(row(sheet, 'Agora com')).toBeUndefined()
      expect(saved().occurrences[`fogao@${TODAY}`]).toEqual({ claimedBy: 'ney', doneBy: 'ney', doneOn: TODAY })

      await user.click(button(sheet, 'Desmarcar'))
      await waitFor(() => expect(button(sheet, 'Marcar como feita')).toBeTruthy())
      expect(row(sheet, 'Quando')).toBe('Pra hoje')
      expect(saved().occurrences[`fogao@${TODAY}`].doneBy).toBeUndefined()

      expect(screen.getByRole('dialog')).toBe(sheet)
      expect(showModal).toHaveBeenCalledTimes(1)
    })

    it('assumir e soltar troca o responsável na mesma folha', async () => {
      const { user } = await open()
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
      const sheet = await openDetail(user, 'Limpar o fogão')
      expect(row(sheet, 'Agora com')).toBe('Ninguém ainda')

      await user.click(button(sheet, 'Assumir'))
      await waitFor(() => expect(row(sheet, 'Agora com')).toContain('Ney'))
      expect(saved().occurrences[`fogao@${TODAY}`].claimedBy).toBe('ney')

      await user.click(button(sheet, 'Soltar'))
      await waitFor(() => expect(row(sheet, 'Agora com')).toBe('Ninguém ainda'))
      expect(saved().occurrences[`fogao@${TODAY}`].claimedBy).toBeNull()

      expect(screen.getByRole('dialog')).toBe(sheet)
      expect(showModal).toHaveBeenCalledTimes(1)
    })

    it('pegar a tarefa do outro vale só para o dia, sem mudar quem cuida', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Tirar o lixo')
      expect(row(sheet, 'Agora com')).toContain('Cleidi')

      await user.click(button(sheet, 'Pegar de Cleidi'))
      await waitFor(() => expect(row(sheet, 'Agora com')).toContain('Ney'))
      expect(row(sheet, 'Quem cuida')).toBe('Cleidi')
      expect(savedTask('lixo')?.owner).toBe('cleide')
    })

    it('completar a tarefa que está com o outro conta para o outro', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Tirar o lixo')
      await user.click(button(sheet, 'Marcar como feita'))
      await waitFor(() => expect(row(sheet, 'Feita por')).toContain('Cleidi'))
    })

    it('completar uma atrasada muda o dia da rotina; desmarcar desfaz', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Lavar roupa')
      expect(row(sheet, 'Quando')).toBe('Era pra ontem')
      expect(row(sheet, 'Frequência')).toBe('Toda quarta')

      await user.click(button(sheet, 'Marcar como feita'))
      await waitFor(() => expect(row(sheet, 'Frequência')).toBe('Toda quinta'))

      await user.click(button(sheet, 'Desmarcar'))
      await waitFor(() => expect(row(sheet, 'Frequência')).toBe('Toda quarta'))
      expect(row(sheet, 'Quando')).toBe('Era pra ontem')
    })

    it('pular e desfazer na mesma folha', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Limpar o fogão')
      await user.click(button(sheet, 'Pular hoje'))
      await waitFor(() => expect(row(sheet, 'Pulada por')).toContain('Ney'))
      expect(within(sheet).queryByRole('button', { name: 'Marcar como feita' })).toBeNull()

      await user.click(button(sheet, 'Desfazer pulo'))
      await waitFor(() => expect(row(sheet, 'Quando')).toBe('Pra hoje'))
      expect(screen.getByRole('dialog')).toBe(sheet)
    })

    it('fechamento do dia não tem a opção de pular', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Lavar a louça')
      expect(within(sheet).queryByRole('button', { name: /^Pular/ })).toBeNull()
    })

    it('fecha no X e deixa Hoje com o que mudou', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Limpar o fogão')
      await user.click(button(sheet, 'Marcar como feita'))
      await waitFor(() => expect(row(sheet, 'Feita por')).toContain('Ney'))
      await user.click(button(sheet, 'Fechar'))
      await noSheet()
      expect(section('Pra hoje').getByRole('button', { name: 'Desmarcar: Limpar o fogão' })).toBeTruthy()
    })

    it('apagar pede confirmação', async () => {
      const { user } = await open()
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
      const sheet = await openDetail(user, 'Limpar o fogão')

      await user.click(button(sheet, 'Apagar'))
      expect(confirm).toHaveBeenCalledTimes(1)
      expect(savedTask('fogao')).toBeDefined()
      expect(screen.getByRole('dialog')).toBe(sheet)

      confirm.mockReturnValue(true)
      await user.click(button(sheet, 'Apagar'))
      await noSheet()
      expect(savedTask('fogao')).toBeUndefined()
      expect(screen.queryByText('Limpar o fogão')).toBeNull()
    })

    it('fecha sozinha se a tarefa for apagada no outro celular', async () => {
      const { user, actions } = await open()
      await openDetail(user, 'Limpar o fogão')
      actions.deleteTemplate('fogao')
      await noSheet()
    })
  })

  describe('edição', () => {
    it('trocar quem cuida e salvar volta aos detalhes com o novo responsável', async () => {
      const { user } = await open()
      const detail = await openDetail(user, 'Limpar o fogão')
      await user.click(button(detail, 'Editar'))
      const editor = await screen.findByRole('dialog', { name: 'Editar tarefa' })
      const who = within(within(editor).getByRole('group', { name: 'Quem cuida' }))
      expect(who.getByRole('button', { name: 'Quem pegar', pressed: true })).toBeTruthy()

      await user.click(who.getByRole('button', { name: 'Cleidi' }))
      await who.findByRole('button', { name: 'Cleidi', pressed: true })
      expect(who.getAllByRole('button', { pressed: true })).toHaveLength(1)
      expect(screen.getByRole('dialog')).toBe(editor)
      expect(savedTask('fogao')?.owner).toBeUndefined() // só vale ao salvar

      await user.click(button(editor, 'Salvar alterações'))
      const back = await screen.findByRole('dialog', { name: 'Limpar o fogão' })
      expect(row(back, 'Quem cuida')).toBe('Cleidi')
      expect(row(back, 'Agora com')).toContain('Cleidi')
      expect(savedTask('fogao')?.owner).toBe('cleide')
    })

    it('trocar várias opções não perde o que já foi digitado nem fecha a folha', async () => {
      const { user } = await open()
      await user.click(button(await openDetail(user, 'Limpar o fogão'), 'Editar'))
      const editor = await screen.findByRole('dialog', { name: 'Editar tarefa' })
      const title = within(editor).getByLabelText<HTMLInputElement>('O que fazer')
      await user.clear(title)
      await user.type(title, 'Limpar o forno')

      const pick = async (name: string) => {
        await user.click(button(editor, name))
        await within(editor).findByRole('button', { name, pressed: true })
      }
      await pick('Uma vez por mês')
      await pick('2ª')
      await pick('sáb')
      await user.click(within(editor).getByRole('switch', { name: /^Importante/ }))

      expect(screen.getByRole('dialog')).toBe(editor)
      expect(title.value).toBe('Limpar o forno')
      await user.click(button(editor, 'Salvar alterações'))
      const back = await screen.findByRole('dialog', { name: 'Limpar o forno' })
      expect(row(back, 'Frequência')).toBe('2º sábado do mês')
      expect(savedTask('fogao')).toMatchObject({ frequency: { kind: 'monthly', week: 2, weekday: 6 }, priority: 'alta' })
    })

    it('fechar sem salvar descarta as mudanças', async () => {
      const { user } = await open()
      const before = saved()
      await user.click(button(await openDetail(user, 'Limpar o fogão'), 'Editar'))
      const editor = await screen.findByRole('dialog', { name: 'Editar tarefa' })
      await user.click(button(editor, 'Ney'))
      await within(editor).findByRole('button', { name: 'Ney', pressed: true })
      await user.click(button(editor, 'Fechar'))
      const back = await screen.findByRole('dialog', { name: 'Limpar o fogão' })
      expect(row(back, 'Quem cuida')).toBe('Quem pegar')
      expect(saved()).toEqual(before)
    })
  })

  describe('toque fora', () => {
    // O jsdom não calcula layout: a folha fica da altura 300 para baixo.
    const tapAt = (sheet: HTMLElement, clientY: number) => {
      vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 300, 390, 544))
      fireEvent.pointerDown(sheet, { clientX: 100, clientY })
      fireEvent.click(sheet, { clientX: 100, clientY })
    }

    it('fecha os detalhes; tocar dentro não fecha', async () => {
      const { user } = await open()
      const sheet = await openDetail(user, 'Limpar o fogão')
      tapAt(sheet, 500)
      expect(sheet.dataset.closing).toBeUndefined()
      expect(screen.getByRole('dialog')).toBe(sheet)
      tapAt(sheet, 100)
      await noSheet()
    })

    it('no editor, só pergunta se algo mudou', async () => {
      const { user } = await open()
      const before = saved()
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
      await user.click(button(await openDetail(user, 'Limpar o fogão'), 'Editar'))
      const editor = await screen.findByRole('dialog', { name: 'Editar tarefa' })
      await user.type(within(editor).getByLabelText('O que fazer'), ' hoje')

      tapAt(editor, 100)
      expect(confirm).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('dialog')).toBe(editor)

      confirm.mockReturnValue(true)
      tapAt(editor, 100)
      await noSheet()
      expect(saved()).toEqual(before)
    })

    it('no editor sem mudança, fecha direto', async () => {
      const { user } = await open()
      const confirm = vi.spyOn(window, 'confirm')
      await user.click(button(await openDetail(user, 'Limpar o fogão'), 'Editar'))
      tapAt(await screen.findByRole('dialog', { name: 'Editar tarefa' }), 100)
      await noSheet()
      expect(confirm).not.toHaveBeenCalled()
    })
  })

  describe('puxar pra hoje', () => {
    it('traz a tarefa, muda a rotina e dá para devolver pelos detalhes', async () => {
      const { user } = await open()
      await user.click(screen.getByRole('button', { name: 'Puxar tarefa pra hoje' }))
      const sheet = await screen.findByRole('dialog', { name: 'Puxar pra hoje' })
      await user.click(button(sheet, /^Limpar vidros/))
      await noSheet()
      await waitFor(() => expect(section('Pra hoje').getByText('Limpar vidros')).toBeTruthy())
      expect(savedTask('vidros')?.frequency).toMatchObject({ kind: 'weekly', weekdays: [4] })

      const detail = await openDetail(user, 'Limpar vidros')
      expect(row(detail, 'Quando')).toBe('Puxada de sábado')
      await user.click(button(detail, 'Devolver pra sábado'))
      await noSheet()
      await waitFor(() => expect(section('Pra hoje').queryByText('Limpar vidros')).toBeNull())
      expect(savedTask('vidros')?.frequency).toEqual({ kind: 'weekly', weekdays: [6] })
    })

    it('sem nada para puxar, avisa', async () => {
      const data = house()
      const { user } = await open({ data: { ...data, templates: data.templates.filter((t) => t.id === 'louca') } })
      await user.click(screen.getByRole('button', { name: 'Puxar tarefa pra hoje' }))
      expect(await screen.findByText(/^Nada da rotina/)).toBeTruthy()
    })
  })
})
