import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';

  let event: Stripe.Event;

  try {
    event = await stripe.webhooks.constructEventAsync(body, signature!, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400 });
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const memberId = paymentIntent.metadata?.member_id;
      const paymentType = paymentIntent.metadata?.payment_type ?? 'other';

      if (memberId) {
        await supabase.from('payments').insert({
          member_id: memberId,
          stripe_payment_intent_id: paymentIntent.id,
          amount: paymentIntent.amount / 100,
          payment_type: paymentType,
          status: 'succeeded',
          paid_at: new Date().toISOString(),
        });
      }
      break;
    }

    case 'payment_intent.payment_failed': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const memberId = paymentIntent.metadata?.member_id;
      const paymentType = paymentIntent.metadata?.payment_type ?? 'other';

      if (memberId) {
        await supabase.from('payments').insert({
          member_id: memberId,
          stripe_payment_intent_id: paymentIntent.id,
          amount: paymentIntent.amount / 100,
          payment_type: paymentType,
          status: 'failed',
        });
      }
      break;
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      const { data: member } = await supabase
        .from('members')
        .select('id')
        .eq('stripe_customer_id', customerId)
        .single();

      if (member) {
        const isActive = subscription.status === 'active';
        await supabase
          .from('members')
          .update({ membership_status: isActive ? 'active' : 'inactive' })
          .eq('id', member.id);
      }
      break;
    }
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});
