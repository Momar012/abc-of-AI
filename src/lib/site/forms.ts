/**
 * Where the website's forms go (early access sign-ups and in-app feedback).
 *
 * Every submission is POSTed as JSON to ABITA_FORMS_WEBHOOK_URL: a Google Apps Script web app that adds a row to a
 * Google Sheet the team owns, emails the team, and (for early access) sends the welcome email.
 * Set-up steps and the script: docs/forms-setup.md.
 *
 * Without the variable: in development the submission is printed to the server console and accepted, so the forms
 * can be tried locally; in production the form says it couldn't send and offers the contact email instead.
 */

export type FormKind = 'early-access' | 'feedback'

export type SendResult = { ok: true } | { ok: false; status: number; error: string }

export async function sendForm(kind: FormKind, data: Record<string, string>): Promise<SendResult> {
  const url = process.env.ABITA_FORMS_WEBHOOK_URL
  const payload = { kind, submittedAt: new Date().toISOString(), ...data }

  if (!url) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[forms] ${kind} (no ABITA_FORMS_WEBHOOK_URL set, not sent anywhere):`, payload)
      return { ok: true }
    }
    return { ok: false, status: 503, error: 'not-configured' }
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, secret: process.env.ABITA_FORMS_SECRET ?? '' }),
      // Apps Script answers with a redirect to the result.
      redirect: 'follow',
      cache: 'no-store',
    })
    if (!res.ok) return { ok: false, status: 502, error: 'upstream' }
    return { ok: true }
  } catch {
    return { ok: false, status: 502, error: 'upstream' }
  }
}

/** Trimmed text, cut to a maximum length; anything else becomes ''. */
export function clean(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const CONTACT_EMAIL = 'omar.afzal@planetbeyond.co.uk'
