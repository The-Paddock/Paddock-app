-- ============================================================
-- The Paddock — Seed Data (Development Only)
-- ============================================================
-- NOTE: Run this ONLY in development. Never in production.

-- Sample events
insert into events (title, description, event_date, location, capacity, is_members_only, is_ticketed)
values
  (
    'Sunday Morning Drive',
    'Join us for a scenic drive through the Indian River County countryside. Meet at The Paddock at 7:30am. Coffee and donuts provided.',
    now() + interval '7 days',
    'The Paddock, Vero Beach, FL',
    30,
    true,
    false
  ),
  (
    'Track Day — Sebring International Raceway',
    'Exclusive track day for Paddock members at Sebring. All experience levels welcome. Helmets required. Loaner helmets available.',
    now() + interval '21 days',
    'Sebring International Raceway, Sebring, FL',
    20,
    true,
    true
  ),
  (
    'Members Mixer & Car Show',
    'Monthly members mixer featuring a casual car show in The Paddock facility. Bring your car or just come to enjoy. Catered by a local restaurant.',
    now() + interval '14 days',
    'The Paddock, Vero Beach, FL',
    50,
    true,
    false
  )
on conflict do nothing;

-- Update ticket prices
update events set ticket_price = 150.00 where title = 'Track Day — Sebring International Raceway';
