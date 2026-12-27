import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BADGES } from '../lib/badges'
import { BadgeArt } from './BadgeArt'

describe('desenhos das conquistas', () => {
  it.each(BADGES.map((b) => [b.id, b] as const))('%s tem tema, desenho e fitinha certa', (id, badge) => {
    const svg = renderToStaticMarkup(<BadgeArt id={id} title={badge.name} />)
    expect(svg).toContain(`aria-label="${badge.name}"`)
    expect(svg).not.toMatch(/NaN|undefined/)
    // O número da meta só aparece na fitinha.
    expect(svg.includes(`>${badge.number}</text>`)).toBe(badge.number !== undefined)
  })
})
