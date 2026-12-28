import { NextResponse } from 'next/server'
import { clean, sendForm } from '@/lib/site/forms'

const WHO = ['student', 'teacher', 'parent', 'other']
const FEELINGS = ['love', 'ok', 'stuck']

/** Feedback from the 💬 button inside ABITA. No names or emails: children use this too. */
export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'bad-request' }, { status: 400 })
  }
  if (clean(body.website, 200)) return NextResponse.json({ ok: true })

  const message = clean(body.message, 2000)
  const who = clean(body.who, 20)
  const feeling = clean(body.feeling, 10)
  const where = clean(body.where, 200)

  if (!message || !WHO.includes(who) || (feeling && !FEELINGS.includes(feeling))) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  }

  const result = await sendForm('feedback', { message, who, feeling, where })
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status })
  return NextResponse.json({ ok: true })
}
