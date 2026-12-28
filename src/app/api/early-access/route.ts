import { NextResponse } from 'next/server'
import { clean, EMAIL_RE, sendForm } from '@/lib/site/forms'

const ROLES = ['parent', 'teacher', 'school-leader', 'other']

/** Early access sign-up from /early-access (adults only). */
export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'bad-request' }, { status: 400 })
  }

  // Honeypot: people never see this field, bots fill it in.
  if (clean(body.website, 200)) return NextResponse.json({ ok: true })

  const name = clean(body.name, 100)
  const email = clean(body.email, 200).toLowerCase()
  const role = clean(body.role, 30)
  const ages = clean(body.ages, 100)
  const country = clean(body.country, 80)
  const school = clean(body.school, 150)
  const adult = body.adult === true
  const updates = body.updates === true

  if (!name || !EMAIL_RE.test(email) || !ROLES.includes(role) || !country || !adult) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  }

  const result = await sendForm('early-access', { name, email, role, ages, country, school, updates: updates ? 'yes' : 'no' })
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status })
  return NextResponse.json({ ok: true })
}
