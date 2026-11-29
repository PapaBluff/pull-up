import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { notifyReceiverOfDispatch } from '../../../../lib/notifications/dispatch'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, { apiVersion: '2026-09-30.endive' })
  : null

const PLATFORM_FEE_PERCENT = 0.15

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Please log in before booking a pull up.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const creatorId = String(body.creatorId || '').trim()
    const mode = body.mode === 'schedule' ? 'schedule' : 'now'
    const scheduledDate = body.scheduledDate ? String(body.scheduledDate) : null
    const scheduledTime = body.scheduledTime ? String(body.scheduledTime) : null
    const hours = Math.min(24, Math.max(1, Number(body.hours) || 1))
    const location = String(body.location || '').trim()
    const notes = body.notes ? String(body.notes).trim() : null

    if (!creatorId || !location) {
      return NextResponse.json(
        { error: 'Creator and location are required.' },
        { status: 400 }
      )
    }

    if (creatorId === user.id) {
      return NextResponse.json(
        { error: 'You cannot book your own profile.' },
        { status: 400 }
      )
    }

    const { data: creator, error: creatorError } = await supabase
      .from('profiles')
      .select('id, username, full_name, hourly_rate, stripe_account_id, phone_number')
      .eq('id', creatorId)
      .maybeSingle()

    if (creatorError || !creator) {
      return NextResponse.json(
        { error: 'Talent profile not found.' },
        { status: 404 }
      )
    }

    const hourlyRateDollars = Number(creator.hourly_rate) || 0
    const hourlyRateCents = Math.round(hourlyRateDollars * 100)
    const totalAmountCents = hourlyRateCents * hours

    const { data: booking, error: insertError } = await supabase
      .from('bookings')
      .insert({
        buyer_id: user.id,
        creator_id: creator.id,
        mode,
        scheduled_date: mode === 'schedule' ? scheduledDate : null,
        scheduled_time: mode === 'schedule' ? scheduledTime : null,
        hours,
        location,
        notes,
        hourly_rate_cents: hourlyRateCents,
        total_amount_cents: totalAmountCents,
        status: totalAmountCents > 0 ? 'pending_payment' : 'requested',
      })
      .select('id')
      .single()

    if (insertError || !booking) {
      return NextResponse.json(
        { error: insertError?.message || 'Could not save booking.' },
        { status: 500 }
      )
    }

    const origin =
      request.headers.get('origin') ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'http://localhost:3000'

    const creatorName = creator.full_name || creator.username || 'PULL UP Talent'

    // Notify receiver immediately when no Stripe checkout redirect is required
    if (!stripe || totalAmountCents <= 0) {
      await notifyReceiverOfDispatch({
        bookingId: booking.id,
        creatorId: creator.id,
        creatorName,
        creatorPhone: creator.phone_number,
        buyerEmail: user.email,
        mode,
        location,
        hours,
        totalAmountCents,
        scheduledDate,
        scheduledTime,
        origin,
      })

      return NextResponse.json({
        bookingId: booking.id,
        checkoutUrl: null,
      })
    }

    const applicationFeeAmount = Math.round(totalAmountCents * PLATFORM_FEE_PERCENT)

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'payment',
      success_url: `${origin}/u/${creator.username || creator.id}?booked=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/u/${creator.username || creator.id}?canceled=${booking.id}`,
      customer_email: user.email,
      metadata: {
        booking_id: booking.id,
        buyer_id: user.id,
        creator_id: creator.id,
      },
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `PULL UP with ${creatorName} (${hours} hr${hours > 1 ? 's' : ''})`,
              description: `${mode === 'now' ? 'Immediate dispatch' : `Scheduled ${scheduledDate || ''} ${scheduledTime || ''}`} · ${location}`,
            },
            unit_amount: totalAmountCents,
          },
          quantity: 1,
        },
      ],
    }

    if (creator.stripe_account_id) {
      sessionParams.payment_intent_data = {
        application_fee_amount: applicationFeeAmount,
        transfer_data: {
          destination: creator.stripe_account_id,
        },
      }
    }

    const session = await stripe.checkout.sessions.create(sessionParams)

    await supabase
      .from('bookings')
      .update({ stripe_session_id: session.id })
      .eq('id', booking.id)

    // Also notify receiver of incoming request
    await notifyReceiverOfDispatch({
      bookingId: booking.id,
      creatorId: creator.id,
      creatorName,
      creatorPhone: creator.phone_number,
      buyerEmail: user.email,
      mode,
      location,
      hours,
      totalAmountCents,
      scheduledDate,
      scheduledTime,
      origin,
    })

    return NextResponse.json({
      bookingId: booking.id,
      checkoutUrl: session.url,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}