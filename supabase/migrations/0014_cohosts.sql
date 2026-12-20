-- 0014 — cohosts: people the host lets look at one party.
--
-- A cohost is a name and a link. The link (`/cohost/<token>`) opens a
-- read-only page for that one party and nothing else, the same way the
-- TV and the bar each open with their own link: a cohost never holds
-- the host passcode, can change nothing, and can't see another party.
-- Each cohost has their own link, so one can be taken away without
-- touching the others.
--
-- A cohost is not a guest. This table never copies or stands in for
-- `people` or `participants`; the name is only a label for the host.
--
-- Additive.

create table if not exists event_cohosts (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references events(id) on delete cascade,
  name       text not null,
  token      text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);

create index if not exists event_cohosts_event_idx on event_cohosts (event_id, created_at);

alter table event_cohosts enable row level security;
