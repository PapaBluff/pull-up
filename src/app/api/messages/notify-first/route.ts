import { NextResponse } from 'next/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'

export async function POST(req: Request) {
  try {
    const { conversationId, senderId, preview } = await req.json()
    if (!conversationId || !senderId || !preview) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ skipped: true, reason: 'Missing service role env' })
    }

    const admin = createSupabaseAdmin(supabaseUrl, serviceRoleKey)

    const { data: conv } = await admin
      .from('conversations')
      .select('id, participant_one, participant_two, event_id, booking_id')
      .eq('id', conversationId)
      .single()

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    const recipientId =
      conv.participant_one === senderId ? conv.participant_two : conv.participant_one

    const [{ data: senderProfile }, { data: recipientProfile }, { data: authUser }] =
      await Promise.all([
        admin.from('profiles').select('full_name, handle').eq('id', senderId).single(),
        admin.from('profiles').select('full_name, phone').eq('id', recipientId).single(),
        admin.auth.admin.getUserById(recipientId),
      ])

    let contextTitle = 'your PULL UP thread'
    if (conv.event_id) {
      const { data: ev } = await admin
        .from('events')
        .select('title')
        .eq('id', conv.event_id)
        .single()
      if (ev?.title) contextTitle = ev.title
    }

    const senderName =
      senderProfile?.full_name || (senderProfile?.handle ? `@${senderProfile.handle}` : 'Someone')
    const origin = new URL(req.url).origin
    const inboxUrl = `${origin}/dashboard/messages`
    const snippet = String(preview).trim().slice(0, 140)

    const recipientEmail = authUser?.user?.email
    const recipientPhone = recipientProfile?.phone

    const resendKey = process.env.RESEND_API_KEY
    const resendFrom = process.env.RESEND_FROM_EMAIL || 'PULL UP <dispatch@papabluff.com>'
    if (resendKey && recipientEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [recipientEmail],
          subject: `New PULL UP message from ${senderName}`,
          text: `${senderName} messaged you about ${contextTitle}:\n\n"${snippet}"\n\nReply now: ${inboxUrl}`,
        }),
      })
    }

    const twilioSid = process.env.TWILIO_ACCOUNT_SID
    const twilioToken = process.env.TWILIO_AUTH_TOKEN
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER
    if (twilioSid && twilioToken && twilioFrom && recipientPhone) {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')
      await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: recipientPhone,
          From: twilioFrom,
          Body: `PULL UP: ${senderName} messaged you re: ${contextTitle} — "${snippet}" Reply: ${inboxUrl}`,
        }),
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Notification error' },
      { status: 500 }
    )
  }
}
