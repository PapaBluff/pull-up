import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'

interface DispatchAlertInput {
  bookingId: string
  creatorId: string
  creatorName: string
  creatorPhone?: string | null
  buyerEmail?: string | null
  mode: 'now' | 'schedule'
  location: string
  hours: number
  totalAmountCents: number
  scheduledDate?: string | null
  scheduledTime?: string | null
  origin: string
}

export async function notifyReceiverOfDispatch(input: DispatchAlertInput) {
  const {
    bookingId,
    creatorId,
    creatorPhone,
    buyerEmail,
    mode,
    location,
    hours,
    totalAmountCents,
    scheduledDate,
    scheduledTime,
    origin,
  } = input

  const amountDollars = (totalAmountCents / 100).toFixed(2)
  const timingLabel =
    mode === 'now'
      ? 'IMMEDIATE PULL UP'
      : `Scheduled (${[scheduledDate, scheduledTime].filter(Boolean).join(' ') || 'TBD'})`
  const dashboardUrl = `${origin}/dashboard`

  // 1. Insert in-app notification row (safe no-op if table isn't created yet)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  let creatorAuthEmail: string | null = null

  if (supabaseUrl && serviceRoleKey) {
    try {
      const admin = createSupabaseAdmin(supabaseUrl, serviceRoleKey)

      await admin.from('notifications').insert({
        user_id: creatorId,
        booking_id: bookingId,
        type: mode === 'now' ? 'immediate_dispatch' : 'scheduled_booking',
        title: mode === 'now' ? 'Immediate Dispatch Request' : 'New Booking Request',
        body: `${timingLabel} at ${location} · $${amountDollars} (${hours} hr${hours > 1 ? 's' : ''})`,
        read: false,
      })

      const { data: userRecord } = await admin.auth.admin.getUserById(creatorId)
      creatorAuthEmail = userRecord?.user?.email || null
    } catch (err) {
      console.error('In-app notification insert skipped:', err)
    }
  }

  // 2. Send SMS via Twilio if configured and receiver saved a phone number
  const twilioSid = process.env.TWILIO_ACCOUNT_SID
  const twilioToken = process.env.TWILIO_AUTH_TOKEN
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER

  if (twilioSid && twilioToken && twilioFrom && creatorPhone) {
    try {
      const cleanTo = creatorPhone.startsWith('+')
        ? creatorPhone
        : `+1${creatorPhone.replace(/\D/g, '')}`

      const smsBody = `PULL UP: ${timingLabel} at ${location} ($${amountDollars} / ${hours}h). Respond now: ${dashboardUrl}`
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')

      await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: cleanTo,
            From: twilioFrom,
            Body: smsBody,
          }),
        }
      )
    } catch (err) {
      console.error('Twilio SMS alert failed:', err)
    }
  }

  // 3. Send Email via Resend if configured
  const resendKey = process.env.RESEND_API_KEY
  const resendFrom = process.env.RESEND_FROM_EMAIL || 'PULL UP <dispatch@papabluff.com>'

  if (resendKey && creatorAuthEmail) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [creatorAuthEmail],
          subject: `PULL UP: ${timingLabel} — $${amountDollars}`,
          html: `
            <div style="font-family: sans-serif; background: #000; color: #fff; padding: 24px; border-radius: 12px;">
              <p style="font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: #34d399; font-weight: 700;">
                ${timingLabel}
              </p>
              <h2 style="margin: 8px 0 12px;">You have a new PULL UP request</h2>
              <p style="color: #d4d4d4; font-size: 14px; line-height: 1.5;">
                <strong>Location:</strong> ${location}<br/>
                <strong>Duration:</strong> ${hours} hr${hours > 1 ? 's' : ''}<br/>
                <strong>Total:</strong> $${amountDollars}<br/>
                ${buyerEmail ? `<strong>From:</strong> ${buyerEmail}<br/>` : ''}
              </p>
              <a href="${dashboardUrl}" style="display: inline-block; margin-top: 16px; background: #fff; color: #000; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 12px; text-transform: uppercase;">
                Open Operations Board
              </a>
            </div>
          `,
        }),
      })
    } catch (err) {
      console.error('Resend email alert failed:', err)
    }
  }
}