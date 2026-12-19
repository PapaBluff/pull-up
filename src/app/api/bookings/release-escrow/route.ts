import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import Stripe from 'stripe'

export async function POST(request: Request) {
  try {
    if (
      !process.env.STRIPE_SECRET_KEY ||
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      return NextResponse.json(
        { error: 'Server misconfiguration: Missing Stripe or Supabase environment variables.' },
        { status: 500 }
      )
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { bookingId } = await request.json()
    if (!bookingId) {
      return NextResponse.json({ error: 'Booking ID is required' }, { status: 400 })
    }

    const { data: booking, error: fetchError } = await supabaseAdmin
      .from('bookings')
      .select('*, creator:profiles!bookings_creator_id_fkey(stripe_account_id)')
      .eq('id', bookingId)
      .single()

    if (fetchError || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    if (booking.buyer_id !== user.id) {
      return NextResponse.json(
        { error: 'Only the booker can release escrow payout.' },
        { status: 403 }
      )
    }

    if (booking.status !== 'escrow_held') {
      return NextResponse.json(
        { error: `Cannot release escrow for booking in status: ${booking.status}` },
        { status: 400 }
      )
    }

    if (booking.status === 'completed' || booking.payout_status === 'released') {
      return NextResponse.json({ error: 'Booking is already completed.' }, { status: 400 })
    }

    // Calculate payout in cents (supports platform fee split if configured, defaults to 100% to creator)
    const totalCents = Number(booking.total_amount_cents || 0)
    const payoutCents =
      booking.creator_payout_cents != null
        ? Number(booking.creator_payout_cents)
        : booking.creator_payout != null
    ? Math.round(Number(booking.creator_payout) * 100)
    : Math.round(totalCents / 1.15)

    const creatorStripeAccount = booking.creator?.stripe_account_id
    let transferId: string | null = null

    if (creatorStripeAccount && payoutCents > 0) {
      const transfer = await stripe.transfers.create(
        {
          amount: Math.round(payoutCents),
          currency: 'usd',
          destination: creatorStripeAccount,
          transfer_group: booking.id,
          metadata: {
            booking_id: booking.id,
            creator_id: booking.creator_id,
          },
        },
        { idempotencyKey: `release_${booking.id}` }
      )
      transferId = transfer.id
    }

    const { error: updateError } = await supabaseAdmin
      .from('bookings')
      .update({
        status: 'completed',
        payout_status: creatorStripeAccount ? 'released' : 'pending_connect',
        stripe_transfer_id: transferId,
        released_at: new Date().toISOString(),
      })
      .eq('id', bookingId)

    if (updateError) {
      throw updateError
    }

    return NextResponse.json({
      success: true,
      transferId,
      payoutReleased: Boolean(transferId),
      message: transferId
        ? 'Booking completed and funds transferred to creator.'
        : 'Booking completed. Creator has not connected Stripe payouts yet.',
    })
  } catch (err: any) {
    console.error('Release escrow error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}