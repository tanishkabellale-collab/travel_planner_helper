import { NextResponse } from 'next/server'
import { runCentralAssistant } from '@/lib/ai/orchestrator'
import type { RegionId } from '@/lib/types'

const rateBucket = new Map<string, number[]>()

function isRateLimited(key: string): boolean {
  const now = Date.now()
  const windowMs = 5 * 60 * 1000
  const recent = (rateBucket.get(key) ?? []).filter((ts) => now - ts < windowMs)
  if (recent.length >= 20) {
    rateBucket.set(key, recent)
    return true
  }
  recent.push(now)
  rateBucket.set(key, recent)
  return false
}

export async function POST(request: Request) {
  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (isRateLimited(clientKey)) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' },
      { status: 429 },
    )
  }

  let body: { prompt?: unknown; region?: unknown; placeSlug?: unknown }
  try {
    body = (await request.json()) as { prompt?: unknown; region?: unknown; placeSlug?: unknown }
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 })
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
  if (prompt.length < 2 || prompt.length > 600) {
    return NextResponse.json(
      { ok: false, error: 'Please enter a question between 2 and 600 characters.' },
      { status: 400 },
    )
  }

  const region: RegionId = body.region === 'uttar-pradesh' ? 'uttar-pradesh' : 'kerala'
  const placeSlug = typeof body.placeSlug === 'string' ? body.placeSlug : undefined

  const reply = await runCentralAssistant({ prompt, regionId: region, placeSlug })
  return NextResponse.json({ ok: true, reply })
}
