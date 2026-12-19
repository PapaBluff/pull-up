import { NextResponse } from 'next/server'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}))
    const eventId = typeof body?.eventId === 'string' ? body.eventId : null
    const guestId = typeof body?.guestId === 'string' ? body.guestId : null

    if (!eventId || !guestId) {
      return NextResponse.json(
        { error: 'eventId and guestId are required' },
        { status: 400 }
      )
    }

    // 1. Verify caller is authenticated and is the event host
    const supabase = await createServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: evt, error: evtErr } = await supabase
      .from('dispatch_events')
      .select('id, creator_id, title, event_date, city, category')
      .eq('id', eventId)
      .single()

    if (evtErr || !evt) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (evt.creator_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: host only' }, { status: 403 })
    }

    // 2. Load guest email & phone using service role
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Missing Supabase service role configuration' },
        { status: 500 }
      )
    }

    const admin = createAdminClient(supabaseUrl, serviceRoleKey)

    const [{ data: guestAuth }, { data: guestProfile }] = await Promise.all([
      admin.auth.admin.getUserById(guestId),
      admin
        .from('profiles')
        .select('full_name, username, phone')
        .eq('id', guestId)
        .single(),
    ])

    const guestEmail = guestAuth?.user?.email || null
    const guestPhone =
      (guestProfile?.phone as string | null) || guestAuth?.user?.phone || null
    const guestName =
      guestProfile?.full_name || guestProfile?.username || 'there'

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get('origin') ||
      'https://pullup.app'
    const eventUrl = `${origin.replace(/\/$/, '')}/e/${evt.id}`

    const results = {
      emailSent: false,
      smsSent: false,
      errors: [] as string[],
    }

    // 3. Send Resend Email Confirmation
    const resendKey = process.env.RESEND_API_KEY
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || 'PULL UP <noreply@pullup.app>'

    if (resendKey && guestEmail) {
      try {
        const emailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: resendFrom,
            to: [guestEmail],
            subject: `You're in! Spot approved for ${evt.title}`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 32px; border-radius: 16px; border: 1px solid #262626;">
                <p style="font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #34d399; margin: 0 0 12px;">
                  PULL UP · SPOT CONFIRMED
                </p>
                <h1 style="font-size: 24px; font-weight: 900; margin: 0 0 16px; line-height: 1.2;">
                  You're approved for ${evt.title}
                </h1>
                <p style="font-size: 15px; color: #d4d4d4; line-height: 1.5; margin: 0 0 24px;">
                  Hey ${guestName}, the host just confirmed your spot. Here are your details:
                </p>
                <div style="background: #171717; border: 1px solid #262626; border-radius: 12px; padding: 16px; margin: 0 0 24px;">
                  <p style="margin: 0 0 8px; font-size: 14px;"><strong>Event:</strong> ${evt.title}</p>
                  <p style="margin: 0 0 8px; font-size: 14px;"><strong>When:</strong> ${evt.event_date || 'Date TBA'}</p>
                  <p style="margin: 0; font-size: 14px;"><strong>Where:</strong> ${evt.city}</p>
                </div>
                <a href="${eventUrl}" style="display: inline-block; background: #ffffff; color: #000000; font-weight: 800; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; text-decoration: none; padding: 12px 24px; border-radius: 10px;">
                  View Event Flyer →
                </a>
                <p style="font-size: 12px; color: #737373; margin: 24px 0 0;">
                  You can message the host anytime from your PULL UP inbox.
                </p>
              </div>
            `,
          }),
        })
        if (emailRes.ok) {
          results.emailSent = true
        } else {
          results.errors.push(`Resend ${emailRes.status}`)
        }
      } catch (err) {
        results.errors.push(`Resend error: ${String(err)}`)
      }
    }

    // 4. Send Twilio SMS Confirmation
    const twilioSid = process.env.TWILIO_ACCOUNT_SID
    const twilioToken = process.env.TWILIO_AUTH_TOKEN
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER

    if (twilioSid && twilioToken && twilioFrom && guestPhone) {
      try {
        const smsBody = `PULL UP: Your spot is confirmed for ${evt.title} (${evt.event_date || 'Date TBA'} · ${evt.city}). Flyer & details: ${eventUrl}`
        const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')
        const params = new URLSearchParams({
          To: guestPhone,
          From: twilioFrom,
          Body: smsBody,
        })

        const smsRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authHeader}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        )
        if (smsRes.ok) {
          results.smsSent = true
        } else {
          results.errors.push(`Twilio ${smsRes.status}`)
        }
      } catch (err) {
        results.errors.push(`Twilio error: ${String(err)}`)
      }
    }

    return NextResponse.json({ ok: true, ...results })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Notification failed' },
      { status: 500 }
    )
  }
}
