import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { notifyReceiverOfDispatch } from '../../../../lib/notifications/dispatch'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, { apiVersion: '2026-09-30.endive' })
  : null

const PLATFORM_FEE_PERCENT = 0.15
const DEFAULT_ATLANTA_LAT = 33.749
const DEFAULT_ATLANTA_LNG = -84.388

function generatePinCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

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
    const venueName = String(body.venueName || '').trim()
    const eventAddress = String(body.eventAddress || body.location || '').trim()
    const mode = body.mode === 'schedule' || body.scheduledAt ? 'schedule' : 'now'
    const hours = Math.min(24, Math.max(1, Number(body.hours) || 1))

    const parsedLat = Number(body.eventLat)
    const parsedLng = Number(body.eventLng)
    const eventLat = Number.isFinite(parsedLat) && body.eventLat !== '' && body.eventLat !== null
      ? parsedLat
      : DEFAULT_ATLANTA_LAT
    const eventLng = Number.isFinite(parsedLng) && body.eventLng !== '' && body.eventLng !== null
      ? parsedLng
      : DEFAULT_ATLANTA_LNG

    const scheduledAt = body.scheduledAt
      ? new Date(String(body.scheduledAt)).toISOString()
      : new Date().toISOString()

    if (!creatorId || !eventAddress) {
      return NextResponse.json(
        { error: 'Creator and street address are required.' },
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

    const requestedPayout = Number(body.creatorPayout)
    const baseAmount =
      Number.isFinite(requestedPayout) && requestedPayout > 0
        ? Math.round(requestedPayout * 100) / 100
        : Math.round((Number(creator.hourly_rate) || 0) * hours * 100) / 100

    const platformFee = Math.round(baseAmount * PLATFORM_FEE_PERCENT * 100) / 100
    const totalAmount = Math.round((baseAmount + platformFee) * 100) / 100
    const totalAmountCents = Math.round(totalAmount * 100)
    const pinCode = generatePinCode()

    const requiresStripeRedirect = Boolean(stripe && totalAmountCents > 0)

    const { data: booking, error: insertError } = await supabase
      .from('bookings')
      .insert({
        buyer_id: user.id,
        creator_id: creator.id,
        status: requiresStripeRedirect ? 'pending_payment' : 'escrow_held',
        amount: baseAmount,
        platform_fee: platformFee,
        creator_payout: baseAmount,
        total_amount: totalAmount,
        event_lat: eventLat,
        event_lng: eventLng,
        event_address: eventAddress,
        venue_name: venueName || 'Private Venue',
        scheduled_at: scheduledAt,
        pin_code: pinCode,
        arrival_status: 'pending',
        payout_status: requiresStripeRedirect ? 'pending' : 'escrow_held',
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
    const displayLocation = venueName ? `${venueName} — ${eventAddress}` : eventAddress
    const scheduledDate = scheduledAt.slice(0, 10)
    const scheduledTime = scheduledAt.slice(11, 16)

    if (!requiresStripeRedirect || !stripe) {
      await notifyReceiverOfDispatch({
        bookingId: booking.id,
        creatorId: creator.id,
        creatorName,
        creatorPhone: creator.phone_number,
        buyerEmail: user.email,
        mode,
        location: displayLocation,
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

    const applicationFeeAmount = Math.round(platformFee * 100)

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'payment',
      success_url: `${origin}/dashboard/booking/${booking.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard/book?canceled=${booking.id}`,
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
              name: `PULL UP with ${creatorName}`,
              description: `${venueName || 'Event'} · ${eventAddress}`,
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

    await notifyReceiverOfDispatch({
      bookingId: booking.id,
      creatorId: creator.id,
      creatorName,
      creatorPhone: creator.phone_number,
      buyerEmail: user.email,
      mode,
      location: displayLocation,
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