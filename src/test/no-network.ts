import { afterEach, beforeEach, expect } from 'vitest'

// Trava de segurança: o Supabase do Dia guarda os dados reais da casa.
// Qualquer tentativa de usar a rede é barrada e derruba o teste.
const attempts: string[] = []

function block(what: string): never {
  attempts.push(what)
  throw new Error(`Teste tentou usar a rede: ${what}`)
}

beforeEach(() => {
  attempts.length = 0
  globalThis.fetch = async (input) => block(input instanceof Request ? input.url : String(input))
  globalThis.WebSocket = class {
    constructor(url: string | URL) {
      block(String(url))
    }
  } as unknown as typeof WebSocket
})

afterEach(() => {
  expect(attempts, 'o teste tentou usar a rede').toEqual([])
})
