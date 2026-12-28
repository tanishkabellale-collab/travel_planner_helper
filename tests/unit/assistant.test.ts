import { describe, expect, it } from 'vitest'
import { getAssistantReply } from '@/lib/assistant'

const slugs = (prompt: string) => getAssistantReply(prompt).matches?.map((match) => match.slug) ?? []

describe('assistant', () => {
  it('answers about the named place', () => {
    expect(slugs('Is there a lift at Mattancherry Palace?')).toEqual(['mattancherry-palace'])
    expect(slugs('Does Fort Kochi have an accessible toilet?')).toEqual(['fort-kochi'])
    expect(slugs('Is Cherai Beach wheelchair accessible?')).toEqual(['cherai-beach'])
    expect(getAssistantReply('Is Cherai Beach wheelchair accessible?').matches?.[0].reason).toContain('Unknown')
  })
  it('compares the places asked for', () => {
    expect(slugs('Compare Fort Kochi and Mattancherry Palace')).toEqual(['fort-kochi', 'mattancherry-palace'])
  })
  it('admits what it does not know', () => {
    expect(getAssistantReply('What is the ferry fare from Alappuzha?').answer).toContain('do not know')
    expect(getAssistantReply('How crowded is Lulu Mall right now?').answer).toContain('no live')
    expect(slugs('Is the Taj Mahal in Uttar Pradesh wheelchair accessible?')).toEqual([])
    expect(getAssistantReply('Book me a hotel').answer).toContain("can't make bookings")
  })
  it('matches whole words only', () => {
    expect(slugs('great beaches')).toEqual(['kovalam-beach', 'cherai-beach'])
    expect(getAssistantReply('Can I visit Fort Kochi?').answer).not.toContain('seating')
  })
  it('separates "not available" from "unknown"', () => {
    const reply = getAssistantReply('Which places have no lift?')
    expect(reply.matches?.map((m) => m.slug)).toContain('mattancherry-palace')
    expect(reply.matches?.map((m) => m.slug)).not.toContain('lulu-mall-kochi')
  })
})
